import logging
from typing import Tuple
from terminos import T, mayuscula

import httpx

from services.storage_client import upload_document
from services.supabase_client import get_supabase
from services.whatsapp_client import whatsapp_client

logger = logging.getLogger(__name__)

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}
ALLOWED_DOC_TYPES = {"image/jpeg", "image/png", "image/webp", "application/pdf"}


async def download_media(url: str) -> bytes:
    if not url:
        return b""
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(url)
            return response.content
    except Exception as e:
        logger.error(f"Failed to download media: {e}")
        return b""


async def handle_onboarding_documents(phone: str, message, session: dict) -> Tuple[str, str, dict, dict]:
    context = session.get("context", {}) or {}
    data = context.get("data", {}) or {}
    step = context.get("step", "ine")

    if message.message_type not in ["image", "document"] and step in ["ine", "agreement", "receipt"]:
        prompts = {
            "ine": "Por favor envía una foto de tu INE.",
            "agreement": "Por favor envía tu acuerdo firmado (imagen o PDF).",
            "receipt": f"Por favor envía el comprobante de pago de tu primera {T.sesion}.",
        }
        return prompts.get(step, "Envía el documento."), "ONBOARDING_DOCUMENTS", context, {}

    if step == "ine":
        if message.media_mime_type not in ALLOWED_IMAGE_TYPES:
            return (
                "Por favor envía una imagen (JPG, PNG o WebP) de tu INE.",
                "ONBOARDING_DOCUMENTS",
                context,
                {},
            )

        temp_patient_id = phone.replace("+", "").replace(" ", "")
        media_bytes = await download_media(message.media_url) if message.media_url else b""
        path = upload_document(
            media_bytes, message.media_mime_type, "patient-documents", temp_patient_id, "ine"
        )

        if path:
            data["ine_url"] = path

        return (
            "✅ INE recibida. Ahora envía el acuerdo de confidencialidad firmado.",
            "ONBOARDING_DOCUMENTS",
            {"step": "agreement", "data": data},
            {},
        )

    elif step == "agreement":
        if message.media_mime_type not in ALLOWED_DOC_TYPES:
            return (
                "Por favor envía tu acuerdo firmado como imagen o PDF.",
                "ONBOARDING_DOCUMENTS",
                context,
                {},
            )

        temp_patient_id = phone.replace("+", "").replace(" ", "")
        media_bytes = await download_media(message.media_url) if message.media_url else b""
        path = upload_document(
            media_bytes, message.media_mime_type, "patient-documents", temp_patient_id, "agreement"
        )

        if path:
            data["agreement_url"] = path

        # Check if fee > 0
        fee = session.get("assigned_fee", 0) or 0
        if fee > 0:
            return (
                f"✅ Acuerdo recibido. Para completar tu registro necesitamos el comprobante "
                f"de pago de tu primera {T.sesion} (${fee:.0f} MXN).",
                "ONBOARDING_DOCUMENTS",
                {"step": "receipt", "data": data},
                {},
            )
        else:
            # Free tier — create patient directly
            return await _finalize_onboarding(phone, session, data, receipt_path=None)

    elif step == "receipt":
        if message.media_mime_type not in ALLOWED_DOC_TYPES:
            return (
                "Por favor envía el comprobante como imagen o PDF.",
                "ONBOARDING_DOCUMENTS",
                context,
                {},
            )

        temp_patient_id = phone.replace("+", "").replace(" ", "")
        media_bytes = await download_media(message.media_url) if message.media_url else b""
        path = upload_document(
            media_bytes, message.media_mime_type, "payment-receipts", temp_patient_id, "receipt_first"
        )
        data["first_receipt_url"] = path

        return await _finalize_onboarding(phone, session, data, receipt_path=path)

    return "No entendí. Por favor sigue las instrucciones.", "ONBOARDING_DOCUMENTS", context, {}


async def _finalize_onboarding(phone: str, session: dict, data: dict, receipt_path) -> Tuple[str, str, dict, dict]:
    supabase = get_supabase()
    therapist_id = session.get("assigned_therapist_id")
    fee = session.get("assigned_fee", 0) or 0

    try:
        result = supabase.table("patients").insert({
            "full_name": data.get("full_name", ""),
            "preferred_name": data.get("preferred_name", ""),
            "age_range": data.get("age_range"),
            "phone": phone,
            "email": data.get("email"),
            "emergency_contact_name": data.get("emergency_contact_name", ""),
            "emergency_contact_phone": data.get("emergency_contact_phone", ""),
            "reason_for_consultation": data.get("reason_for_consultation"),
            "therapist_id": therapist_id,
            "session_fee": fee,
            "ine_url": data.get("ine_url"),
            "agreement_url": data.get("agreement_url"),
            "intake_source": "whatsapp_bot",
            "onboarding_completed": True,
        }).execute()

        patient_id = result.data[0]["id"]

        # Notify coordinator
        preferred_name = data.get("preferred_name", T.persona)
        await whatsapp_client.send_to_coordinator(
            f"✅ Nuevo registro de {T.persona}: *{preferred_name}*\n"
            f"Teléfono: {phone}\n"
            f"Cuota: ${fee:.0f} MXN\n"
            f"Ya puede agendar su primera {T.sesion}."
        )

        return (
            f"✅ ¡Tu registro está completo, {preferred_name}! 🎉\n\n"
            f"Ahora vamos a agendar tu primera {T.sesion}. "
            "En breve te mostraré las opciones disponibles.",
            "SCHEDULING",
            {"patient_id": patient_id, "data": data},
            {"patient_id": patient_id},
        )
    except Exception as e:
        logger.error(f"Failed to create patient: {e}")
        return (
            "Hubo un problema al guardar tu registro. "
            "Por favor contacta a la coordinación directamente.",
            "IDLE",
            {},
            {},
        )
