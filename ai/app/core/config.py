import sys
from pathlib import Path

from pydantic import Field, SecretStr, ValidationError
from pydantic_settings import BaseSettings, SettingsConfigDict

ENV_FILE = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ENV_FILE, extra="ignore", hide_input_in_errors=True)

    internal_api_key: SecretStr = Field(min_length=32)
    # Can stay empty until the first AI feature. Calls to Gemini fail clearly without it.
    gemini_api_key: SecretStr = SecretStr("")

    llm_model: str = "gemini-3.5-flash-lite"
    draft_model: str = "gemini-3.8-flash"
    embed_model: str = "gemini-embedding-001"
    embed_dim: int = 1536  # the search index in MongoDB uses the same number
    llm_timeout_seconds: float = Field(default=60, gt=0)


def load_settings() -> Settings:
    try:
        return Settings()
    except ValidationError as err:
        hints = {"internal_api_key": "must be the same long text as in server/.env, at least 32 characters"}
        problems = [f"  {str(e['loc'][0]).upper()}: {hints.get(e['loc'][0], e['msg'])}" for e in err.errors()]
        sys.exit("\n".join(["Check your ai/.env file:", *problems]))


settings = load_settings()
