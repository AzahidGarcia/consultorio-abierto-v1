import hashlib
import logging
from datetime import datetime, timezone
from typing import Optional

from models import IncomingMessage
from services.supabase_client import get_supabase

# Import all state handlers
from states.cancel_flow import handle_cancel_flow
from states.idle import handle_idle
from states.onboarding_documents import handle_onboarding_documents
from states.onboarding_personal import handle_onboarding_personal
from states.payment_upload import handle_payment_upload
from states.recurrent_menu import handle_recurrent_menu
from states.reschedule_inquiry import handle_reschedule_inquiry
from states.reschedule_once import handle_reschedule_once
from states.reschedule_permanent import handle_reschedule_permanent
from states.scheduling import handle_scheduling

logger = logging.getLogger(__name__)

STATE_HANDLERS = {
    "IDLE": handle_idle,
    "ONBOARDING_PERSONAL": handle_onboarding_personal,
    "ONBOARDING_DOCUMENTS": handle_onboarding_documents,
    "SCHEDULING": handle_scheduling,
    "RECURRENT_MENU": handle_recurrent_menu,
    "PAYMENT_UPLOAD": handle_payment_upload,
    "RESCHEDULE_INQUIRY": handle_reschedule_inquiry,
    "RESCHEDULE_ONCE": handle_reschedule_once,
    "RESCHEDULE_PERMANENT": handle_reschedule_permanent,
    "CANCEL_FLOW": handle_cancel_flow,
}


def phone_hash(phone: str) -> str:
    return hashlib.sha256(phone.encode()).hexdigest()[:12]


def get_or_create_session(phone: str) -> dict:
    supabase = get_supabase()
    result = supabase.table("bot_sessions").select("*").eq("phone", phone).execute()

    if result.data:
        # Update last_message_at
        supabase.table("bot_sessions").update({
            "last_message_at": datetime.now(timezone.utc).isoformat(),
        }).eq("phone", phone).execute()
        return result.data[0]

    # Create new session
    insert_result = supabase.table("bot_sessions").insert({
        "phone": phone,
        "state": "IDLE",
        "context": {},
    }).execute()
    return insert_result.data[0]


def save_session(phone: str, state: str, context: dict, **kwargs) -> None:
    supabase = get_supabase()
    update_data = {
        "state": state,
        "context": context,
        "last_message_at": datetime.now(timezone.utc).isoformat(),
    }
    update_data.update(kwargs)
    supabase.table("bot_sessions").update(update_data).eq("phone", phone).execute()


async def handle_message(phone: str, message: IncomingMessage) -> Optional[str]:
    """Main entry point. Returns response text or None."""
    log_id = phone_hash(phone)

    try:
        session = get_or_create_session(phone)
        state = session.get("state", "IDLE")

        logger.info(f"[{log_id}] state={state} msg_type={message.message_type}")

        handler = STATE_HANDLERS.get(state, handle_idle)
        response, new_state, new_context, extra_updates = await handler(
            phone=phone,
            message=message,
            session=session,
        )

        save_session(phone, new_state, new_context, **extra_updates)
        return response

    except Exception as e:
        logger.error(f"[{log_id}] Error handling message: {e}")
        return "Lo siento, tuve un problema. Por favor intenta de nuevo en unos minutos."
