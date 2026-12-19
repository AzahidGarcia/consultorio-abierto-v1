import logging
import uuid
from typing import Optional

from services.supabase_client import get_supabase

logger = logging.getLogger(__name__)

ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp", "application/pdf"}
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB


def upload_document(
    file_data: bytes,
    mime_type: str,
    bucket: str,
    patient_id: str,
    doc_type: str,  # 'ine' | 'agreement' | 'receipt'
) -> Optional[str]:
    """Upload document to Supabase Storage. Returns path or None on error."""
    if mime_type not in ALLOWED_MIME_TYPES:
        logger.warning(f"Rejected file upload with mime type: {mime_type}")
        return None

    if len(file_data) > MAX_FILE_SIZE:
        logger.warning(f"Rejected file upload: too large ({len(file_data)} bytes)")
        return None

    # Use UUID for the filename, never the original name
    ext = "pdf" if mime_type == "application/pdf" else mime_type.split("/")[1]
    path = f"{patient_id}/{doc_type}/{uuid.uuid4().hex}.{ext}"

    try:
        supabase = get_supabase()
        supabase.storage.from_(bucket).upload(
            path,
            file_data,
            {"content-type": mime_type},
        )
        return path
    except Exception as e:
        logger.error(f"Storage upload failed: {e}")
        return None
