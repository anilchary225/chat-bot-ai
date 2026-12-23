from datetime import datetime
from decimal import Decimal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    mongodb_uri: str
    mongodb_database: str = "vac_ai_chat"
    openrouter_base_url: str = "https://openrouter.ai/api/v1"
    openrouter_model: str = "openrouter/free"
    openrouter_api_key: str | None = None
    openrouter_api_key_2: str | None = None
    openrouter_api_key_3: str | None = None
    bedrock_model_id: str = ""
    resume_bedrock_model_id: str = ""
    aws_region: str | None = None
    aws_free_tier_live: bool = False
    aws_free_tier_total_credits_usd: Decimal | None = Field(default=None, gt=0)
    aws_free_tier_snapshot_remaining_usd: float | None = Field(default=None, ge=0)
    aws_free_tier_end_at: datetime | None = None
    api_proxy_secret: str | None = None
    require_signed_api_proxy: bool = False
    allow_direct_uploads: bool = False
    llm_requests_per_minute: int = Field(default=30, ge=1)
    llm_max_input_chars: int = Field(default=160000, ge=1)
    llm_max_output_tokens: int = Field(default=4000, ge=1)
    frontend_origin: str = "http://localhost:5173"
    tavily_api_key: str | None = None
    web_search_max_results: int = 5
    doc_context_chars: int = 24000
    public_frontend_url: str = "https://zenoxi.vercel.app"
    graph_api_version: str = "v23.0"
    meta_verify_token: str | None = None
    meta_app_secret: str | None = None
    whatsapp_access_token: str | None = None
    whatsapp_phone_number_id: str | None = None
    whatsapp_display_number: str | None = None
    instagram_access_token: str | None = None
    instagram_app_secret: str | None = None
    instagram_username: str | None = None
    instagram_account_id: str | None = None
    model_encryption_secret: str | None = None
    auth_secret: str | None = None
    google_client_id: str | None = None
    admin_emails: str | None = None
    agent_daily_messages: int = 100
    agent_daily_messages_own_key: int = 2000
    site_assistant_enabled: bool = True
    agent_daily_emails: int = 50
    public_api_url: str = "https://chat-bot-ai-ouc2.onrender.com"
    cron_secret: str | None = None
    background_jobs: bool = True
    brevo_api_key: str | None = None
    mail_from: str | None = None
    mail_from_name: str = "Zenoxi"
    smtp_host: str | None = None
    smtp_port: int = 587
    smtp_username: str | None = None
    smtp_password: str | None = None

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

settings = Settings()
