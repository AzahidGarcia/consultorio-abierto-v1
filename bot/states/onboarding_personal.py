import logging
import re
from typing import Tuple
from terminos import T, mayuscula

logger = logging.getLogger(__name__)

AGE_RANGES = ["18-25", "26-35", "36-45", "46-55", "56-65", "66+"]

STEPS = [
    "full_name",
    "preferred_name",
    "age_range",
    "emergency_contact_name",
    "emergency_contact_phone",
    "reason",
]


async def handle_onboarding_personal(phone: str, message, session: dict) -> Tuple[str, str, dict, dict]:
    context = session.get("context", {}) or {}
    data = context.get("data", {}) or {}
    step = context.get("step", "full_name")
    text = (message.text or "").strip()

    if step == "full_name":
        if len(text) < 3:
            return "Por favor escribe tu nombre completo.", "ONBOARDING_PERSONAL", context, {}
        data["full_name"] = text[:200]
        return (
            f"Perfecto, {text.split()[0]}. ¿Cómo prefieres que te llamemos? (nombre preferido o apodo)",
            "ONBOARDING_PERSONAL",
            {"step": "preferred_name", "data": data},
            {},
        )

    elif step == "preferred_name":
        if len(text) < 2:
            return "Por favor escribe al menos 2 caracteres.", "ONBOARDING_PERSONAL", context, {}
        data["preferred_name"] = text[:100]
        age_list = "\n".join(f"{i+1}. {r}" for i, r in enumerate(AGE_RANGES))
        return (
            f"¿En qué rango de edad te encuentras?\n\n{age_list}",
            "ONBOARDING_PERSONAL",
            {"step": "age_range", "data": data},
            {},
        )

    elif step == "age_range":
        try:
            idx = int(text) - 1
            if 0 <= idx < len(AGE_RANGES):
                data["age_range"] = AGE_RANGES[idx]
            else:
                raise ValueError
        except ValueError:
            if text in AGE_RANGES:
                data["age_range"] = text
            else:
                return (
                    f"Por favor elige un número del 1 al {len(AGE_RANGES)}.",
                    "ONBOARDING_PERSONAL",
                    context,
                    {},
                )

        return (
            "¿Cuál es el nombre de tu contacto de emergencia?",
            "ONBOARDING_PERSONAL",
            {"step": "emergency_contact_name", "data": data},
            {},
        )

    elif step == "emergency_contact_name":
        if len(text) < 2:
            return "Por favor escribe el nombre del contacto.", "ONBOARDING_PERSONAL", context, {}
        data["emergency_contact_name"] = text[:200]
        return (
            "¿Cuál es el teléfono de tu contacto de emergencia?",
            "ONBOARDING_PERSONAL",
            {"step": "emergency_contact_phone", "data": data},
            {},
        )

    elif step == "emergency_contact_phone":
        cleaned = re.sub(r"\D", "", text)
        if len(cleaned) < 10:
            return (
                "Por favor escribe un número de teléfono válido (10 dígitos).",
                "ONBOARDING_PERSONAL",
                context,
                {},
            )
        data["emergency_contact_phone"] = cleaned
        return (
            f"¿Cuál es el motivo principal por el que buscas {T.servicio}? "
            "(Puedes escribir 'omitir' si prefieres no compartirlo ahora)",
            "ONBOARDING_PERSONAL",
            {"step": "reason", "data": data},
            {},
        )

    elif step == "reason":
        if text.lower() not in ["omitir", "omitir.", "no", "ninguno"]:
            reason = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", text)[:500]
            data["reason_for_consultation"] = reason

        return (
            "¡Gracias! Ahora necesitamos algunos documentos para continuar.\n\n"
            "Por favor envía una foto de tu identificación oficial (INE por ambos lados).",
            "ONBOARDING_DOCUMENTS",
            {"step": "ine", "data": data},
            {},
        )

    return "No entendí. Por favor responde la pregunta anterior.", "ONBOARDING_PERSONAL", context, {}
