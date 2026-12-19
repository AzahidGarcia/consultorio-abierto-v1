import hashlib
import hmac
import logging

from fastapi import HTTPException, Request

from config import settings

logger = logging.getLogger(__name__)


async def verify_webhook_signature(request: Request) -> bytes:
    """Verify Evolution API webhook HMAC-SHA256 signature."""
    body = await request.body()
    signature = request.headers.get("X-Evolution-Signature", "")

    expected = hmac.new(
        settings.webhook_secret.encode(),
        body,
        hashlib.sha256,
    ).hexdigest()

    # compare_digest evita ataques de timing; se comparan bytes para no fallar
    # con caracteres no ASCII en la cabecera.
    if not hmac.compare_digest(signature.encode(), expected.encode()):
        # Never log the real phone — only that the signature was invalid
        logger.warning("Invalid webhook signature")
        raise HTTPException(status_code=403, detail="Invalid signature")

    return body
