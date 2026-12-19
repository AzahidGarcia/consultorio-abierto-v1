import logging
from datetime import datetime
from typing import Tuple

from services.approval_service import create_approval_request
from services.calendar_client import get_calendar_client
from services.whatsapp_client import whatsapp_client

logger = logging.getLogger(__name__)


async def handle_reschedule_permanent(phone: str, message, session: dict) -> Tuple[str, str, dict, dict]:
    context = session.get("context", {}) or {}
    step = context.get("reschedule_step", "show_options")
    text = (message.text or "").strip()
    patient_id = session.get("patient_id") or context.get("patient_id")
    therapist_id = session.get("assigned_therapist_id") or context.get("therapist_id")

    if step == "show_options":
        calendar = get_calendar_client()
        slots = calendar.get_available_slots(therapist_id)
        context["perm_options"] = slots
        context["reschedule_step"] = "await_choice"

        options = "\n".join(f"{i+1}. {s['display']}" for i, s in enumerate(slots))
        return (
            f"Opciones para cambio permanente de horario:\n\n{options}\n\n"
            "Este cambio afectará todas tus citas futuras. Elige un número.",
            "RESCHEDULE_PERMANENT",
            context,
            {},
        )

    elif step == "await_choice":
        slots = context.get("perm_options", [])
        try:
            idx = int(text) - 1
            if not (0 <= idx < len(slots)):
                raise ValueError
        except ValueError:
            return (
                f"Por favor escribe un número del 1 al {len(slots)}.",
                "RESCHEDULE_PERMANENT",
                context,
                {},
            )

        chosen = slots[idx]
        chosen_dt_str = chosen.get("datetime", "")

        try:
            dt = datetime.fromisoformat(chosen_dt_str)
            new_day = dt.weekday()
            new_time = dt.strftime("%H:%M")
        except Exception:
            new_day = 0
            new_time = "10:00"

        create_approval_request(
            approval_type="reschedule_permanent",
            patient_id=patient_id,
            requested_by_user_id=None,
            payload_before={},
            payload_requested={
                "patient_id": patient_id,
                "new_day": new_day,
                "new_time": new_time,
            },
            requester_notes=f"Paciente solicita cambio permanente a: {chosen['display']}",
        )

        await whatsapp_client.send_to_coordinator(
            f"📅 Solicitud de cambio permanente de horario.\n"
            f"Nuevo horario: {chosen['display']}\n"
            "Pendiente de aprobación."
        )

        return (
            f"✅ Solicitud de cambio permanente a *{chosen['display']}* enviada.\n\n"
            "Este cambio afectará todas tus citas futuras. "
            "Se confirmará una vez que la coordinación lo apruebe.",
            "RECURRENT_MENU",
            context,
            {},
        )

    return "Algo salió mal. Escribe 'cambiar' para intentar de nuevo.", "RECURRENT_MENU", context, {}
