import logging
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
from typing import Tuple
from terminos import T, mayuscula

from services.supabase_client import get_supabase
from services.whatsapp_client import whatsapp_client

logger = logging.getLogger(__name__)


async def handle_cancel_flow(phone: str, message, session: dict) -> Tuple[str, str, dict, dict]:
    context = session.get("context", {}) or {}
    step = context.get("cancel_step", "confirm")
    text = (message.text or "").lower().strip()
    patient_id = session.get("patient_id") or context.get("patient_id")

    if step == "confirm":
        supabase = get_supabase()
        sessions_result = (
            supabase.table("sessions")
            .select("id, scheduled_at, therapist_id")
            .eq("patient_id", patient_id)
            .in_("status", ["scheduled", "confirmed"])
            .order("scheduled_at")
            .limit(1)
            .execute()
        )

        if not sessions_result.data:
            return "No encontré una cita próxima para cancelar.", "RECURRENT_MENU", context, {}

        session_data = sessions_result.data[0]
        try:
            dt = datetime.fromisoformat(session_data["scheduled_at"])
            display = dt.astimezone(ZoneInfo("America/Mexico_City")).strftime("%A %d de %B a las %H:%M")
        except Exception:
            display = session_data["scheduled_at"]

        context["cancel_session_id"] = session_data["id"]
        context["cancel_step"] = "await_confirm"

        return (
            f"Tu próxima cita es:\n*{display}*\n\n"
            "¿Confirmas que deseas cancelarla? Responde *sí* o *no*.",
            "CANCEL_FLOW",
            context,
            {},
        )

    elif step == "await_confirm":
        if text in ["sí", "si", "yes", "confirmo"]:
            session_id = context.get("cancel_session_id")
            if not session_id:
                return f"Error: no encontré la {T.sesion} a cancelar.", "RECURRENT_MENU", context, {}

            supabase = get_supabase()
            supabase.table("sessions").update({
                "status": "cancelled",
                "cancelled_at": datetime.now(timezone.utc).isoformat(),
                "cancelled_reason": "Cancelación solicitada por paciente vía WhatsApp",
            }).eq("id", session_id).execute()

            patient_result = (
                supabase.table("patients")
                .select("preferred_name")
                .eq("id", patient_id)
                .execute()
            )
            pref_name = patient_result.data[0]["preferred_name"] if patient_result.data else T.persona

            await whatsapp_client.send_to_coordinator(
                f"❌ Cita cancelada por {pref_name} vía WhatsApp."
            )

            return (
                "✅ Tu cita fue cancelada.\n\n"
                "¿Deseas reagendar para otro horario? Escribe *sí* o *no*.",
                "RECURRENT_MENU",
                {**context, "offer_reschedule": True},
                {},
            )
        else:
            return "Sin problema, tu cita se mantiene. ¿Necesitas algo más?", "RECURRENT_MENU", context, {}

    return "¿Deseas cancelar tu próxima cita?", "CANCEL_FLOW", {**context, "cancel_step": "confirm"}, {}
