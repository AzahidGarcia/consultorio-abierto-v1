import logging
from typing import Tuple

logger = logging.getLogger(__name__)


async def handle_reschedule_inquiry(phone: str, message, session: dict) -> Tuple[str, str, dict, dict]:
    context = session.get("context", {}) or {}
    text = (message.text or "").strip().lower()

    if text in ["1", "una vez", "solo esta", "esta vez", "solo por esta vez"]:
        return (
            "Entendido, cambio por única ocasión. Buscando disponibilidad...",
            "RESCHEDULE_ONCE",
            {**context, "reschedule_step": "show_options"},
            {},
        )
    elif text in ["2", "permanente", "siempre", "definitivo", "cambio permanente"]:
        return (
            "Perfecto, cambio permanente de horario. Te mostraré opciones disponibles.",
            "RESCHEDULE_PERMANENT",
            {**context, "reschedule_step": "show_options"},
            {},
        )
    else:
        return (
            "¿Necesitas cambiar tu cita solo por esta ocasión o de forma permanente?\n\n"
            "1. Solo por esta vez\n"
            "2. Cambio permanente de horario",
            "RESCHEDULE_INQUIRY",
            context,
            {},
        )
