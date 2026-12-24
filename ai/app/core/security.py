import secrets
from typing import Annotated

from fastapi import Header

from app.core.config import settings
from app.core.errors import AIServiceError


async def require_internal_key(x_internal_key: Annotated[str, Header()] = "") -> None:
    """Only our own server knows this key, so nobody else can use this service."""
    expected = settings.internal_api_key.get_secret_value()
    if not secrets.compare_digest(x_internal_key.encode(), expected.encode()):
        raise AIServiceError("INVALID_INTERNAL_KEY", "The internal key is missing or wrong.", 401)
