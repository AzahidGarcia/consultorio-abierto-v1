import logging
from typing import Optional

from services.supabase_client import get_supabase

logger = logging.getLogger(__name__)


def create_approval_request(
    approval_type: str,
    patient_id: str,
    requested_by_user_id: Optional[str],
    payload_before: dict,
    payload_requested: dict,
    requester_notes: str,
    session_id: Optional[str] = None,
) -> Optional[str]:
    """Create a pending_approval record. Returns approval ID."""
    supabase = get_supabase()

    if len(requester_notes) < 10:
        requester_notes = requester_notes + " (solicitud del paciente via WhatsApp)"

    try:
        result = supabase.table("pending_approvals").insert({
            "type": approval_type,
            "status": "pending",
            "requested_by_user_id": requested_by_user_id,
            "requested_by_role": "admin",
            "patient_id": patient_id,
            "session_id": session_id,
            "payload_before": payload_before,
            "payload_requested": payload_requested,
            "requester_notes": requester_notes,
        }).execute()

        return result.data[0]["id"] if result.data else None
    except Exception as e:
        logger.error(f"Failed to create approval request: {e}")
        return None
