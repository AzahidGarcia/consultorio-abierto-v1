import logging
from typing import Tuple

from services.approval_service import create_approval_request
from services.calendar_client import get_calendar_client
from services.supabase_client import get_supabase
from services.whatsapp_client import whatsapp_client

logger = logging.getLogger(__name__)


async def handle_reschedule_once(phone: str, message, session: dict) -> Tuple[str, str, dict, dict]:
    context = session.get("context", {}) or {}
    step = context.get("reschedule_step", "show_options")
    text = (message.text or "").strip()
    patient_id = session.get("patient_id") or context.get("patient_id")
    therapist_id = session.get("assigned_therapist_id") or context.get("therapist_id")

    if step == "show_options":
        calendar = get_calendar_client()
        slots = calendar.get_available_slots(therapist_id)
        context["reschedule_options"] = slots
        context["reschedule_step"] = "await_choice"

        options_text = "\n".join(f"{i+1}. {s['display']}" for i, s in enumerate(slots))
        return (
            f"Horarios disponibles para este cambio:\n\n{options_text}\n\nElige un número.",
            "RESCHEDULE_ONCE",
            context,
            {},
        )

    elif step == "await_choice":
        slots = context.get("reschedule_options", [])
        try:
            idx = int(text) - 1
            if not (0 <= idx < len(slots)):
                raise ValueError
        except ValueError:
            return (
                f"Por favor escribe un número del 1 al {len(slots)}.",
                "RESCHEDULE_ONCE",
                context,
                {},
            )

        chosen = slots[idx]

        supabase = get_supabase()
        sessions_result = (
            supabase.table("sessions")
            .select("id, scheduled_at")
            .eq("patient_id", patient_id)
            .in_("status", ["scheduled", "confirmed"])
            .order("scheduled_at")
            .limit(1)
            .execute()
        )

        if not sessions_result.data:
            return (
                "No encontré una cita próxima para reagendar. Contacta a la coordinación.",
                "RECURRENT_MENU",
                {},
                {},
            )

        current_session = sessions_result.data[0]

        create_approval_request(
            approval_type="reschedule_once",
            patient_id=patient_id,
            requested_by_user_id=None,
            payload_before={"scheduled_at": current_session["scheduled_at"]},
            payload_requested={
                "session_id": current_session["id"],
                "new_datetime": chosen["datetime"],
            },
            requester_notes=f"Paciente solicita cambio a: {chosen['display']} vía WhatsApp.",
            session_id=current_session["id"],
        )

        await whatsapp_client.send_to_coordinator(
            f"📅 Solicitud de cambio de cita recibida.\n"
            f"Nuevo horario propuesto: {chosen['display']}\n"
            "Pendiente de aprobación en el panel."
        )

        return (
            f"✅ Tu solicitud de cambio a *{chosen['display']}* fue enviada.\n\n"
            "Recibirás confirmación cuando sea aprobada. "
            "Mientras tanto, tu cita original se mantiene.",
            "RECURRENT_MENU",
            context,
            {},
        )

    return "Algo salió mal. Por favor escribe 'cambiar' para intentar de nuevo.", "RECURRENT_MENU", context, {}
