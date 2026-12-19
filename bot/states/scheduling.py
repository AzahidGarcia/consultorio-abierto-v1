import logging
from typing import Tuple

from config import settings
from terminos import T, mayuscula
from services.calendar_client import get_calendar_client
from services.supabase_client import get_supabase
from services.whatsapp_client import whatsapp_client

logger = logging.getLogger(__name__)


async def handle_scheduling(phone: str, message, session: dict) -> Tuple[str, str, dict, dict]:
    context = session.get("context", {}) or {}
    step = context.get("scheduling_step", "show_options")
    text = (message.text or "").strip()

    if step == "show_options" or not context.get("scheduling_options"):
        therapist_id = session.get("assigned_therapist_id") or context.get("therapist_id")

        calendar = get_calendar_client()
        slots = calendar.get_available_slots(therapist_id)

        if not slots:
            return (
                "Por el momento no hay horarios disponibles. "
                "La coordinación se pondrá en contacto contigo pronto.",
                "SCHEDULING",
                context,
                {},
            )

        options_text = "\n".join(
            f"{i+1}. {slot['display']}" for i, slot in enumerate(slots)
        )

        context["scheduling_options"] = slots
        context["scheduling_step"] = "await_choice"

        return (
            f"Aquí están los horarios disponibles:\n\n{options_text}\n\n"
            "Escribe el número del horario que prefieres.",
            "SCHEDULING",
            context,
            {},
        )

    elif step == "await_choice":
        slots = context.get("scheduling_options", [])
        try:
            idx = int(text) - 1
            if not (0 <= idx < len(slots)):
                raise ValueError
        except ValueError:
            return (
                f"Por favor escribe solo el número (1 al {len(slots)}).",
                "SCHEDULING",
                context,
                {},
            )

        chosen = slots[idx]
        context["chosen_slot"] = chosen
        context["scheduling_step"] = "confirm"

        return (
            f"Elegiste: *{chosen['display']}*\n\n"
            "¿Confirmas este horario? Responde *sí* o *no*.",
            "SCHEDULING",
            context,
            {},
        )

    elif step == "confirm":
        if text.lower() in ["sí", "si", "yes", "confirmo", "1"]:
            chosen = context.get("chosen_slot", {})
            patient_id = session.get("patient_id") or context.get("patient_id")
            therapist_id = session.get("assigned_therapist_id") or context.get("therapist_id")

            supabase = get_supabase()

            try:
                session_result = supabase.table("sessions").insert({
                    "patient_id": patient_id,
                    "therapist_id": therapist_id,
                    "scheduled_at": chosen.get("datetime"),
                    "status": "scheduled",
                }).execute()

                pref_name = context.get("data", {}).get("preferred_name", T.persona)
                await whatsapp_client.send_to_coordinator(
                    f"📅 Nueva cita agendada: *{pref_name}*\n"
                    f"Horario: {chosen.get('display')}"
                )

                context["scheduling_step"] = "done"
                context["session_id"] = session_result.data[0]["id"]

                # La dirección solo se menciona si está configurada (ORG_ADDRESS)
                address_line = (
                    f"{T.organizacion} se encuentra en {settings.org_address}. "
                    if settings.org_address
                    else ""
                )
                return (
                    f"✅ ¡Cita confirmada! 🎉\n\n"
                    f"*{chosen.get('display')}*\n\n"
                    f"{address_line}"
                    "Si necesitas cambiar o cancelar, escríbenos con al menos 24 horas de anticipación.",
                    "RECURRENT_MENU",
                    context,
                    {},
                )
            except Exception as e:
                logger.error(f"Failed to create session: {e}")
                return "Hubo un error al agendar. La coordinación te contactará.", "IDLE", {}, {}
        else:
            context["scheduling_step"] = "show_options"
            context.pop("scheduling_options", None)
            return "Sin problema, te muestro otras opciones.", "SCHEDULING", context, {}

    return "No entendí. ¿Deseas ver los horarios disponibles?", "SCHEDULING", context, {}
