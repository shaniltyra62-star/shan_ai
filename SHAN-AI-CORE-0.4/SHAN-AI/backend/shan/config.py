from pathlib import Path
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parents[1]

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=PROJECT_ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )
    host: str = "127.0.0.1"
    port: int = 8765
    api_token: str = Field(default="", validation_alias="SHAN_API_TOKEN")
    default_provider: str = "auto"
    openai_api_key: str = ""
    openai_model: str = "gpt-4.1-mini"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    anthropic_api_key: str = ""
    anthropic_model: str = "claude-3-5-haiku-latest"
    local_ai_base_url: str = "http://127.0.0.1:11434/v1"
    local_ai_model: str = "qwen2.5:1.5b"
    compatible_api_base_url: str = ""
    compatible_api_key: str = ""
    compatible_model: str = "local-model"
    request_timeout_seconds: int = 90
    enable_voice: bool = True
    shan_vosk_model: str = 'models/vosk-model-small-en-us-0.15'
    enable_global_hotkey: bool = True

settings = Settings()
