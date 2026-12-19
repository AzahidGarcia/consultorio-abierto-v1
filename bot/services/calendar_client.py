import logging
import uuid
from datetime import datetime, timedelta

from config import settings

logger = logging.getLogger(__name__)


class MockCalendarClient:
    """Returns fictional availability for demo purposes."""

    def get_available_slots(self, therapist_id: str, week_offset: int = 0) -> list[dict]:
        """Return 3 mock available slots."""
        base = datetime.now().replace(hour=10, minute=0, second=0, microsecond=0)
        days_ahead = (7 - base.weekday()) + (week_offset * 7)

        slots = []
        for i in range(3):
            slot_day = base + timedelta(days=days_ahead + (i * 2))
            slots.append({
                "datetime": slot_day.isoformat(),
                "display": slot_day.strftime("%A %d de %B a las %H:%M"),
            })
        return slots

    def create_event(
        self,
        therapist_calendar_id: str,
        summary: str,
        start_dt: datetime,
        duration_minutes: int = 60,
    ) -> str:
        """Simulate creating a calendar event, return mock event ID."""
        logger.info(f"[MOCK] Creating calendar event: {summary} at {start_dt}")
        return f"mock_event_{uuid.uuid4().hex[:8]}"

    def cancel_event(self, calendar_id: str, event_id: str) -> bool:
        logger.info(f"[MOCK] Cancelling event {event_id}")
        return True

    def update_event(self, calendar_id: str, event_id: str, new_start: datetime) -> bool:
        logger.info(f"[MOCK] Updating event {event_id} to {new_start}")
        return True


def get_calendar_client():
    if settings.calendar_mock:
        return MockCalendarClient()
    # Real Google Calendar client would go here when configured
    return MockCalendarClient()  # Fallback to mock until real client is configured
