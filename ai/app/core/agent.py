import asyncio
import logging

from agno.agent import Agent
from agno.exceptions import AgnoError
from agno.models.google import Gemini
from agno.run import RunStatus
from pydantic import BaseModel

from app.core.config import settings
from app.core.errors import AIServiceError

logger = logging.getLogger("uvicorn.error")


def build_agent(
    *,
    name: str,
    instructions: list[str],
    output_schema: type[BaseModel],
    model: str | None = None,
    thinking_level: str | None = None,
) -> Agent:
    return Agent(
        name=name,
        model=Gemini(
            id=model or settings.llm_model,
            api_key=settings.gemini_api_key.get_secret_value(),
            thinking_level=thinking_level,
        ),
        instructions=instructions,
        output_schema=output_schema,
        telemetry=False,
    )


async def run_agent[T: BaseModel](
    agent: Agent, prompt: str, output_schema: type[T], timeout: float | None = None
) -> T:
    """Run an agent and return its answer, or raise AIServiceError.

    Agno does not raise when a model call fails. It returns a run marked as failed, with the
    error text where the answer should be. Every agent goes through here so that text can
    never be mistaken for an answer.
    """
    require_gemini_key()
    timeout = timeout or settings.llm_timeout_seconds

    try:
        result = await asyncio.wait_for(agent.arun(prompt), timeout)
    except TimeoutError:
        logger.warning("%s: no answer after %s seconds", agent.name, timeout)
        raise AIServiceError("AI_TIMEOUT", "The AI took too long to answer. Try again.", 504) from None
    except AgnoError as err:
        raise explain_failure(agent.name, str(err)) from err

    if result.status == RunStatus.error:
        raise explain_failure(agent.name, str(result.content))

    if not isinstance(result.content, output_schema):
        logger.warning("%s: the answer did not match %s", agent.name, output_schema.__name__)
        raise AIServiceError("AI_BAD_ANSWER", "The AI answer was not in the expected form. Try again.")

    return result.content


def require_gemini_key() -> str:
    key = settings.gemini_api_key.get_secret_value()
    if not key:
        raise AIServiceError("AI_NOT_SET_UP", "Add GEMINI_API_KEY to ai/.env.", 503)
    return key


def explain_failure(name: str, detail: str) -> AIServiceError:
    """Write the full reason in the terminal, and return an error that is safe to show to people."""
    logger.warning("%s: %s", name, detail[:500])
    if "API_KEY_INVALID" in detail or "API key not valid" in detail:
        return AIServiceError("AI_NOT_SET_UP", "Gemini did not accept GEMINI_API_KEY in ai/.env.", 503)
    if "RESOURCE_EXHAUSTED" in detail or "429" in detail:
        return AIServiceError("AI_BUSY", "The AI limit is reached for now.", 429)
    # Too many people use the model at this moment. It has nothing to do with our own limit.
    if "UNAVAILABLE" in detail or "high demand" in detail or "overloaded" in detail:
        return AIServiceError("AI_BUSY", "Gemini is very busy right now. Try again in a few minutes.", 503)
    return AIServiceError("AI_FAILED", "The AI could not answer. Try again.")
