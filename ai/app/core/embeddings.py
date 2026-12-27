import asyncio
import math
from typing import Literal

from google import genai

from app.core.agent import explain_failure, require_gemini_key
from app.core.config import settings
from app.core.errors import AIServiceError

TASK_TYPES = {"document": "RETRIEVAL_DOCUMENT", "query": "RETRIEVAL_QUERY"}


async def embed_texts(texts: list[str], mode: Literal["document", "query"]) -> list[list[float]]:
    """Turn each text into a list of numbers. Texts that mean similar things get similar numbers.

    This calls Gemini directly. Agno's embedder tries every text again on its own when a batch
    fails, which would use up the free limit even faster just when we have reached it.
    """
    client = genai.Client(api_key=require_gemini_key())
    try:
        result = await asyncio.wait_for(
            client.aio.models.embed_content(
                model=settings.embed_model,
                contents=texts,
                config={"task_type": TASK_TYPES[mode], "output_dimensionality": settings.embed_dim},
            ),
            settings.llm_timeout_seconds,
        )
    except TimeoutError:
        raise AIServiceError("AI_TIMEOUT", "The AI took too long to answer. Try again.", 504) from None
    except Exception as err:
        raise explain_failure("embeddings", str(err)) from err

    vectors = [item.values or [] for item in result.embeddings or []]
    if len(vectors) != len(texts) or any(len(vector) != settings.embed_dim for vector in vectors):
        raise AIServiceError("AI_BAD_ANSWER", "The AI answer was not in the expected form. Try again.")
    return [_to_length_one(vector) for vector in vectors]


def _to_length_one(vector: list[float]) -> list[float]:
    """Gemini only does this for its full size of 3072 numbers, and we use 1536."""
    length = math.sqrt(sum(value * value for value in vector)) or 1.0
    return [value / length for value in vector]
