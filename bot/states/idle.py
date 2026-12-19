import logging
from typing import Tuple

from config import settings
from terminos import T, mayuscula
from services.supabase_client import get_supabase

logger = logging.getLogger(__name__)


async def handle_idle(phone: str, message, session: dict) -> Tuple[str, str, dict, dict]:
    """
    IDLE: Check if patient exists or has pre-authorization.
    Returns: (response_text, new_state, new_context, extra_db_updates)
    """
    supabase = get_supabase()
    context = session.get("context", {}) or {}

    # Check if patient exists
    patient_result = (
        supabase.table("patients")
        .select("id, preferred_name, status")
        .eq("phone", phone)
        .execute()
    )
    if patient_result.data:
        patient = patient_result.data[0]
        if patient["status"] == "active":
            context["patient_id"] = patient["id"]
            context["patient_name"] = patient["preferred_name"]
            return (
                f"¡Hola {patient['preferred_name']}! 😊 ¿En qué te puedo ayudar?\n\n"
                "1️⃣ Enviar comprobante de pago\n"
                "2️⃣ Solicitar cambio de horario\n"
                "3️⃣ Cancelar una cita\n\n"
                "Escribe el número de la opción que necesitas.",
                "RECURRENT_MENU",
                context,
                {"patient_id": patient["id"]},
            )

    # Check for pre-authorization in bot_sessions
    if session.get("assigned_therapist_id"):
        return (
            f"¡{T.bienvenida} a {settings.bot_name}! 😊 Vamos a registrar tus datos para comenzar tu {T.proceso}.\n\n"
            "¿Cuál es tu nombre completo?",
            "ONBOARDING_PERSONAL",
            {"step": "full_name"},
            {},
        )

    # No authorization
    coordinator_contact = settings.coordinator_phone or f"al equipo de coordinación de {T.organizacion}"
    return (
        f"Hola, soy el asistente virtual de {T.organizacion}. 🌈\n\n"
        f"Para iniciar tu proceso de atención necesitas contactar directamente a nuestra coordinación: {coordinator_contact}\n\n"
        "Ahí te darán acceso a este servicio. ¡Gracias por comunicarte!",
        "IDLE",
        context,
        {},
    )
