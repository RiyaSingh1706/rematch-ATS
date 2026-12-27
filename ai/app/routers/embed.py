from fastapi import APIRouter

from app.core.embeddings import embed_texts
from app.schemas.embedding import EmbedRequest, EmbedResponse

router = APIRouter()


@router.post("/embed")
async def embed(request: EmbedRequest) -> EmbedResponse:
    return EmbedResponse(embeddings=await embed_texts(request.texts, request.mode))
