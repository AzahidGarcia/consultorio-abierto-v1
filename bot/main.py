import hmac
import json
import logging
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import FastAPI, Header, HTTPException, Request
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from config import settings
from terminos import T, mayuscula
from models import IncomingMessage, SimulateRequest
from scheduler import start_scheduler
from security import verify_webhook_signature
from services.supabase_client import get_supabase
from services.whatsapp_client import whatsapp_client
from state_machine import handle_message

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
logger = logging.getLogger(__name__)

limiter = Limiter(key_func=get_remote_address)


@asynccontextmanager
async def lifespan(app: FastAPI):
    start_scheduler()
    yield


# La documentación automática (/docs, /redoc, /openapi.json) describe todas
# las rutas del bot; en producción no se publica, solo en modo demo.
app = FastAPI(
    title=f"{T.organizacion} Bot",
    lifespan=lifespan,
    docs_url="/docs" if settings.demo_mode else None,
    redoc_url="/redoc" if settings.demo_mode else None,
    openapi_url="/openapi.json" if settings.demo_mode else None,
)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


@app.get("/health")
async def health():
    return {"status": "ok", "timestamp": datetime.now(timezone.utc).isoformat()}


@app.post("/webhook")
@limiter.limit("100/minute")
async def webhook(request: Request):
    """Evolution API webhook. Verifies HMAC signature before processing."""
    body = await verify_webhook_signature(request)

    try:
        payload = json.loads(body)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid JSON")

    event = payload.get("event", "")
    if event not in ["messages.upsert", "messages.update"]:
        return {"status": "ignored", "event": event}

    messages_data = payload.get("data", {}).get("messages", [])
    if not messages_data:
        return {"status": "no_messages"}

    for msg_data in messages_data:
        if msg_data.get("key", {}).get("fromMe", False):
            continue

        phone = msg_data.get("key", {}).get("remoteJid", "").replace("@s.whatsapp.net", "")
        message_type = "text"
        text = None
        media_url = None
        media_mime_type = None

        msg_inner = msg_data.get("message", {}) or {}
        if msg_inner.get("conversation"):
            text = msg_inner["conversation"]
        elif msg_inner.get("extendedTextMessage"):
            text = msg_inner["extendedTextMessage"].get("text")
            message_type = "text"
        elif msg_inner.get("imageMessage"):
            message_type = "image"
            img = msg_inner["imageMessage"]
            media_url = img.get("url")
            media_mime_type = img.get("mimetype", "image/jpeg")
        elif msg_inner.get("documentMessage"):
            message_type = "document"
            doc = msg_inner["documentMessage"]
            media_url = doc.get("url")
            media_mime_type = doc.get("mimetype", "application/pdf")

        if not phone:
            continue

        incoming = IncomingMessage(
            phone=phone,
            message_type=message_type,
            text=text,
            media_url=media_url,
            media_mime_type=media_mime_type,
            timestamp=datetime.now(timezone.utc),
        )

        # Coordinator commands
        coord_normalized = settings.coordinator_phone.replace("+", "") if settings.coordinator_phone else ""
        if phone == coord_normalized and text and text.startswith("/"):
            response = await handle_coordinator_command(phone, text)
        else:
            response = await handle_message(phone, incoming)

        if response:
            await whatsapp_client.send_text(phone, response)

    return {"status": "processed"}


async def handle_coordinator_command(phone: str, command: str) -> str:
    """Handle /commands from the coordinator phone."""
    supabase = get_supabase()
    parts = command.strip().split()
    cmd = parts[0].lower()

    if cmd == "/estado" and len(parts) >= 2:
        target_phone = parts[1]
        result = (
            supabase.table("bot_sessions")
            .select("state, context")
            .eq("phone", target_phone)
            .execute()
        )
        if result.data:
            s = result.data[0]
            return (
                f"Estado de {target_phone}: {s['state']}\n"
                f"Contexto: {json.dumps(s['context'], ensure_ascii=False)[:200]}"
            )
        return f"No hay sesión activa para {target_phone}"

    elif cmd == "/nuevo" and len(parts) >= 5:
        target_phone, name, therapist_id, fee_str = parts[1], parts[2], parts[3], parts[4]
        try:
            fee = float(fee_str)
        except ValueError:
            return "Cuota inválida. Uso: /nuevo [telefono] [nombre] [therapist_id] [cuota]"

        supabase.table("bot_sessions").upsert({
            "phone": target_phone,
            "state": "ONBOARDING_PERSONAL",
            "context": {"step": "full_name"},
            "assigned_therapist_id": therapist_id,
            "assigned_fee": fee,
        }).execute()
        return f"✅ {mayuscula(T.persona)} con preautorización: {name} ({target_phone}), cuota ${fee:.0f}"

    elif cmd == "/pago_efectivo" and len(parts) >= 3:
        target_phone, amount_str = parts[1], parts[2]
        try:
            amount = float(amount_str)
        except ValueError:
            return "Monto inválido."

        patient_result = (
            supabase.table("patients")
            .select("id, preferred_name, therapist_id")
            .eq("phone", target_phone)
            .execute()
        )
        if not patient_result.data:
            return f"No encontré registro de {T.persona} con teléfono {target_phone}"

        patient = patient_result.data[0]
        sessions_result = (
            supabase.table("sessions")
            .select("id")
            .eq("patient_id", patient["id"])
            .in_("status", ["scheduled", "confirmed"])
            .order("scheduled_at")
            .limit(1)
            .execute()
        )

        if not sessions_result.data:
            return f"No hay {T.sesion} próxima para registrar el pago."

        now = datetime.now(timezone.utc)
        week_label = f"{now.year}-W{now.isocalendar()[1]:02d}"

        supabase.table("payments").insert({
            "session_id": sessions_result.data[0]["id"],
            "patient_id": patient["id"],
            "therapist_id": patient["therapist_id"],
            "amount": amount,
            "payment_method": "cash",
            "week_label": week_label,
        }).execute()

        return f"✅ Pago en efectivo registrado: ${amount:.0f} para {patient['preferred_name']}"

    elif cmd == "/cancelar_solicitud" and len(parts) >= 2:
        approval_id = parts[1]
        supabase.table("pending_approvals").update({"status": "cancelled"}).eq(
            "id", approval_id
        ).eq("status", "pending").execute()
        return f"✅ Solicitud {approval_id[:8]}... cancelada."

    return "Comando no reconocido. Comandos disponibles: /nuevo, /estado, /pago_efectivo, /cancelar_solicitud"


# Las rutas de demostración solo se registran con DEMO_MODE=true.
# En producción no existen (responden 404).
if settings.demo_mode:

    @app.post("/demo/simulate")
    @limiter.limit("30/minute")
    async def demo_simulate(
        request: Request,
        body: SimulateRequest,
        x_demo_token: str = Header(alias="X-Demo-Token"),
    ):
        """Demo endpoint for the bot simulator in the admin panel."""
        # Comparación en tiempo constante para no filtrar el token por timing
        if not hmac.compare_digest(x_demo_token.encode(), settings.demo_token.encode()):
            raise HTTPException(status_code=401, detail="Invalid demo token")

        supabase = get_supabase()

        incoming = IncomingMessage(
            phone=body.phone,
            message_type=body.message_type,
            text=body.message,
            timestamp=datetime.now(timezone.utc),
        )

        response = await handle_message(body.phone, incoming)

        session_result = (
            supabase.table("bot_sessions")
            .select("state, context")
            .eq("phone", body.phone)
            .execute()
        )
        state = session_result.data[0] if session_result.data else {"state": "IDLE", "context": {}}

        return {
            "response": response or "(sin respuesta)",
            "state": state.get("state"),
            "context": state.get("context"),
        }
