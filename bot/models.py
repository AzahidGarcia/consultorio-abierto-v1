import re
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, field_validator


class IncomingMessage(BaseModel):
    phone: str
    message_type: str  # 'text' | 'image' | 'document' | 'audio'
    text: Optional[str] = None
    media_url: Optional[str] = None
    media_mime_type: Optional[str] = None
    timestamp: datetime


class BotSession(BaseModel):
    id: str
    phone: str
    state: str
    context: dict
    patient_id: Optional[str] = None
    assigned_therapist_id: Optional[str] = None
    assigned_fee: Optional[float] = None


class PatientCreate(BaseModel):
    full_name: str
    preferred_name: str
    age_range: Optional[str] = None
    phone: str
    email: Optional[str] = None
    emergency_contact_name: str
    emergency_contact_phone: str
    reason_for_consultation: Optional[str] = None
    therapist_id: str
    session_fee: float
    intake_source: str = "whatsapp_bot"

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v):
        cleaned = re.sub(r"\D", "", v)
        if len(cleaned) < 10:
            raise ValueError("Phone must have at least 10 digits")
        return cleaned

    @field_validator("full_name", "preferred_name", "emergency_contact_name")
    @classmethod
    def sanitize_text(cls, v):
        v = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", v)
        return v[:200].strip()

    @field_validator("reason_for_consultation")
    @classmethod
    def limit_reason(cls, v):
        if v:
            v = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", v)
            return v[:500].strip()
        return v


class SimulateRequest(BaseModel):
    phone: str
    message: str
    message_type: str = "text"
