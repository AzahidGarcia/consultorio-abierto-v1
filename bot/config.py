from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field


class Settings(BaseSettings):
    supabase_url: str = Field(..., alias="SUPABASE_URL")
    supabase_service_role_key: str = Field(..., alias="SUPABASE_SERVICE_ROLE_KEY")
    evolution_api_url: str = Field(default="http://localhost:8080", alias="EVOLUTION_API_URL")
    evolution_api_key: str = Field(default="", alias="EVOLUTION_API_KEY")
    evolution_instance_name: str = Field(default="consultorio", alias="EVOLUTION_INSTANCE_NAME")
    # Secreto compartido con Evolution API para firmar los webhooks.
    # OBLIGATORIO y sin valor por defecto: el bot no arranca si falta.
    # Genera uno con: python -c "import secrets; print(secrets.token_hex(32))"
    webhook_secret: str = Field(..., min_length=16, alias="WEBHOOK_SECRET")
    google_client_id: str = Field(default="", alias="GOOGLE_CLIENT_ID")
    google_client_secret: str = Field(default="", alias="GOOGLE_CLIENT_SECRET")
    google_refresh_token: str = Field(default="", alias="GOOGLE_REFRESH_TOKEN")
    calendar_mock: bool = Field(default=True, alias="CALENDAR_MOCK")
    coordinator_phone: str = Field(default="", alias="COORDINATOR_PHONE")
    # Marca: nombre de la organización y del asistente (se muestran en los mensajes)
    org_name: str = Field(default="Consultorio Abierto", alias="ORG_NAME")
    org_address: str = Field(default="", alias="ORG_ADDRESS")
    bot_name: str = Field(default="Asistente virtual", alias="BOT_NAME")
    # Nicho y términos de los mensajes (ver terminos.py). NICHO debe coincidir
    # con NEXT_PUBLIC_NICHO del panel web.
    nicho: str = Field(default="generico", alias="NICHO")
    termino_profesional: str = Field(default="", alias="TERMINO_PROFESIONAL")
    termino_sesion: str = Field(default="", alias="TERMINO_SESION")
    # Si se define, reemplaza a ORG_NAME en los mensajes.
    nombre_organizacion: str = Field(default="", alias="NOMBRE_ORGANIZACION")
    session_cleanup_hours: int = Field(default=24, alias="SESSION_CLEANUP_HOURS")
    # Token que usa el simulador del panel admin para llamar a /demo/simulate.
    # OBLIGATORIO y sin valor por defecto (mínimo 16 caracteres).
    demo_token: str = Field(..., min_length=16, alias="DEMO_TOKEN")
    # Las rutas /demo/* solo existen si DEMO_MODE=true (desactivadas en producción).
    demo_mode: bool = Field(default=False, alias="DEMO_MODE")

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        populate_by_name=True,
        extra="ignore",
    )


settings = Settings()
