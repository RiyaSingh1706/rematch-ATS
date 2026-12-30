from fastapi import Depends, FastAPI

from app.core.config import settings
from app.core.errors import add_error_handlers
from app.core.security import require_internal_key
from app.routers import embed, emails, extract, proof

app = FastAPI(
    title="Rematch AI",
    dependencies=[Depends(require_internal_key)],
    # These pages would list every route without asking for the key.
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)
add_error_handlers(app)
app.include_router(extract.router)
app.include_router(embed.router)
app.include_router(proof.router)
app.include_router(emails.router)


@app.get("/health")
async def health():
    has_key = bool(settings.gemini_api_key.get_secret_value())
    return {"status": "up", "gemini": "ready" if has_key else "no key"}
