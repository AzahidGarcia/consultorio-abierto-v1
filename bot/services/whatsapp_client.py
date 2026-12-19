import logging

import httpx

from config import settings

logger = logging.getLogger(__name__)


class WhatsAppClient:
    def __init__(self):
        self.base_url = settings.evolution_api_url
        self.api_key = settings.evolution_api_key
        self.instance = settings.evolution_instance_name

    async def send_text(self, phone: str, text: str) -> bool:
        """Send a text message. Returns True on success."""
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.post(
                    f"{self.base_url}/message/sendText/{self.instance}",
                    headers={"apikey": self.api_key},
                    json={
                        "number": phone,
                        "text": text,
                        "delay": 1200,
                    },
                )
                response.raise_for_status()
                return True
        except Exception as e:
            logger.error(f"Failed to send WhatsApp message: {e}")
            return False

    async def send_to_coordinator(self, text: str) -> bool:
        """Send notification to coordinator."""
        if not settings.coordinator_phone:
            return False
        return await self.send_text(settings.coordinator_phone, text)


whatsapp_client = WhatsAppClient()
