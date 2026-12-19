import logging
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger

from config import settings
from terminos import T, mayuscula
from services.supabase_client import get_supabase
from services.whatsapp_client import whatsapp_client

logger = logging.getLogger(__name__)

scheduler = AsyncIOScheduler()


async def send_payment_reminders():
    """Every Monday 9am: remind patients with sessions this week and fee > 0."""
    supabase = get_supabase()
    now = datetime.now(timezone.utc)
    week_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    week_end = week_start + timedelta(days=7)

    try:
        sessions = (
            supabase.table("sessions")
            .select("id, patient_id, scheduled_at, patients(phone, preferred_name, session_fee)")
            .gte("scheduled_at", week_start.isoformat())
            .lt("scheduled_at", week_end.isoformat())
            .in_("status", ["scheduled", "confirmed"])
            .execute()
        )

        for s in sessions.data:
            patient = s.get("patients")
            if not patient or patient.get("session_fee", 0) <= 0:
                continue
            fee = patient["session_fee"]
            name = patient.get("preferred_name", "")
            phone = patient.get("phone", "")
            if phone:
                await whatsapp_client.send_text(
                    phone,
                    f"Hola {name} 😊 Recordatorio: tienes una {T.sesion} esta semana.\n"
                    f"Por favor envía tu comprobante de pago (${fee:.0f} MXN) cuando realices la transferencia.",
                )
    except Exception as e:
        logger.error(f"Payment reminders failed: {e}")


async def send_session_reminders():
    """Check sessions in ~48h and send reminders."""
    supabase = get_supabase()
    now = datetime.now(timezone.utc)
    target_start = now + timedelta(hours=47)
    target_end = now + timedelta(hours=49)

    try:
        sessions = (
            supabase.table("sessions")
            .select("id, scheduled_at, patients(phone, preferred_name)")
            .gte("scheduled_at", target_start.isoformat())
            .lt("scheduled_at", target_end.isoformat())
            .in_("status", ["scheduled", "confirmed"])
            .execute()
        )

        for s in sessions.data:
            patient = s.get("patients")
            if not patient:
                continue
            phone = patient.get("phone", "")
            if phone:
                session_dt = datetime.fromisoformat(s["scheduled_at"])
                display = session_dt.astimezone(ZoneInfo("America/Mexico_City")).strftime("%A %d de %B a las %H:%M")
                await whatsapp_client.send_text(
                    phone,
                    f"Recordatorio 🗓️: Tienes cita *pasado mañana*, {display}.\n"
                    "Si necesitas cambiar o cancelar escríbenos.",
                )
    except Exception as e:
        logger.error(f"Session reminders failed: {e}")


async def cleanup_idle_sessions():
    """Every hour: reset bot_sessions inactive > 24h to IDLE."""
    supabase = get_supabase()
    cutoff = (
        datetime.now(timezone.utc) - timedelta(hours=settings.session_cleanup_hours)
    ).isoformat()

    try:
        supabase.table("bot_sessions").update({
            "state": "IDLE",
            "context": {},
        }).lt("last_message_at", cutoff).neq("state", "IDLE").execute()
    except Exception as e:
        logger.error(f"Session cleanup failed: {e}")


async def expire_pending_approvals():
    """Daily midnight: mark expired approvals as cancelled."""
    supabase = get_supabase()
    now = datetime.now(timezone.utc).isoformat()

    try:
        supabase.table("pending_approvals").update({
            "status": "cancelled",
        }).eq("status", "pending").lt("expires_at", now).execute()
    except Exception as e:
        logger.error(f"Approval expiry failed: {e}")


def start_scheduler():
    scheduler.add_job(send_payment_reminders, CronTrigger(day_of_week="mon", hour=9, minute=0))
    scheduler.add_job(send_session_reminders, "interval", hours=1)
    scheduler.add_job(cleanup_idle_sessions, "interval", hours=1)
    scheduler.add_job(expire_pending_approvals, CronTrigger(hour=0, minute=0))
    scheduler.start()
    logger.info("Scheduler started")
