import logging
from typing import Tuple

logger = logging.getLogger(__name__)

PAYMENT_KEYWORDS = ["pago", "pagué", "pague", "comprobante", "transferencia", "transferí"]
CANCEL_KEYWORDS = ["cancelar", "cancelo", "no puedo", "no voy", "no asistiré"]
RESCHEDULE_KEYWORDS = ["cambiar", "reagendar", "cambio", "otro horario", "mover cita"]


async def handle_recurrent_menu(phone: str, message, session: dict) -> Tuple[str, str, dict, dict]:
    context = session.get("context", {}) or {}
    text = (message.text or "").lower().strip()

    # Numeric option shortcuts
    if text == "1":
        return (
            "Por favor envía la imagen o PDF de tu comprobante de pago.",
            "PAYMENT_UPLOAD",
            context,
            {},
        )
    if text == "2":
        return (
            "¿Necesitas cambiar tu cita solo por esta ocasión o de forma permanente?\n\n"
            "1. Solo por esta vez\n"
            "2. Cambio permanente de horario",
            "RESCHEDULE_INQUIRY",
            {**context, "inquiry_step": "await_choice"},
            {},
        )
    if text == "3":
        return (
            "Entendido. ¿Quieres cancelar tu próxima cita?",
            "CANCEL_FLOW",
            {**context, "cancel_step": "confirm"},
            {},
        )

    if any(kw in text for kw in PAYMENT_KEYWORDS):
        return (
            "Por favor envía la imagen o PDF de tu comprobante de pago.",
            "PAYMENT_UPLOAD",
            context,
            {},
        )

    if any(kw in text for kw in CANCEL_KEYWORDS):
        return (
            "Entendido. ¿Quieres cancelar tu próxima cita?",
            "CANCEL_FLOW",
            {**context, "cancel_step": "confirm"},
            {},
        )

    if any(kw in text for kw in RESCHEDULE_KEYWORDS):
        return (
            "¿Necesitas cambiar tu cita solo por esta ocasión o de forma permanente?\n\n"
            "1. Solo por esta vez\n"
            "2. Cambio permanente de horario",
            "RESCHEDULE_INQUIRY",
            {**context, "inquiry_step": "await_choice"},
            {},
        )

    pref_name = context.get("patient_name", "")
    greeting = f"Hola {pref_name}! " if pref_name else ""

    return (
        f"{greeting}¿En qué te puedo ayudar? 😊\n\n"
        "1️⃣ Enviar comprobante de pago\n"
        "2️⃣ Cambiar horario de cita\n"
        "3️⃣ Cancelar una cita\n\n"
        "Escribe el número o dime qué necesitas.",
        "RECURRENT_MENU",
        context,
        {},
    )
