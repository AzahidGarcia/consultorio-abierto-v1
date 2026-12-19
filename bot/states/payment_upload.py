import logging
from datetime import datetime, timezone
from typing import Tuple
from terminos import T, mayuscula

import httpx

from services.storage_client import upload_document
from services.supabase_client import get_supabase
from services.whatsapp_client import whatsapp_client

logger = logging.getLogger(__name__)
ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp", "application/pdf"}


async def handle_payment_upload(phone: str, message, session: dict) -> Tuple[str, str, dict, dict]:
    context = session.get("context", {}) or {}

    if message.message_type not in ["image", "document"]:
        return (
            "Por favor envía la imagen o PDF de tu comprobante de pago.",
            "PAYMENT_UPLOAD",
            context,
            {},
        )

    if message.media_mime_type not in ALLOWED_TYPES:
        return "Solo acepto imágenes (JPG, PNG, WebP) o PDF.", "PAYMENT_UPLOAD", context, {}

    patient_id = session.get("patient_id") or context.get("patient_id")
    if not patient_id:
        return "Hubo un problema. Por favor contacta a la coordinación.", "IDLE", {}, {}

    # Download and upload
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.get(message.media_url)
            media_bytes = resp.content
    except Exception:
        media_bytes = b""

    path = upload_document(
        media_bytes, message.media_mime_type, "payment-receipts", patient_id, "receipt"
    )

    supabase = get_supabase()

    # Get next session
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
        return (
            f"✅ Comprobante recibido. Sin embargo, no encontré una {T.sesion} próxima asociada. "
            "La coordinación revisará tu pago.",
            "RECURRENT_MENU",
            context,
            {},
        )

    session_data = sessions_result.data[0]

    patient_result = (
        supabase.table("patients")
        .select("session_fee, preferred_name")
        .eq("id", patient_id)
        .execute()
    )
    fee = patient_result.data[0]["session_fee"] if patient_result.data else 0
    pref_name = patient_result.data[0]["preferred_name"] if patient_result.data else T.persona

    if fee <= 0:
        return (
            f"Tu {T.sesion} es de cuota cero: no necesitas enviar comprobante. "
            "¡Nos vemos en tu próxima cita! 😊",
            "RECURRENT_MENU",
            context,
            {},
        )

    now = datetime.now(timezone.utc)
    week_num = now.isocalendar()[1]
    week_label = f"{now.year}-W{week_num:02d}"

    try:
        supabase.table("payments").insert({
            "session_id": session_data["id"],
            "patient_id": patient_id,
            "therapist_id": session_data["therapist_id"],
            "amount": fee,
            "payment_method": "transfer",
            "receipt_url": path,
            "week_label": week_label,
        }).execute()

        await whatsapp_client.send_to_coordinator(
            f"💰 Comprobante recibido de *{pref_name}*\n"
            f"Monto: ${fee:.0f} MXN\n"
            "Pendiente de verificación."
        )

        return (
            "✅ ¡Comprobante recibido con éxito! 🎉\n"
            "Será verificado por la coordinación en breve.\n"
            "¡Muchas gracias!",
            "RECURRENT_MENU",
            context,
            {},
        )
    except Exception as e:
        logger.error(f"Failed to create payment: {e}")
        return (
            "Comprobante recibido pero hubo un error al registrarlo. La coordinación lo revisará.",
            "RECURRENT_MENU",
            context,
            {},
        )
