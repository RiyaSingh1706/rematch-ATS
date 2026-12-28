import asyncio

import pytest
from agno.exceptions import ModelProviderError
from agno.models.google import Gemini
from agno.models.response import ModelResponse
from pydantic import BaseModel, SecretStr

from app.core.agent import build_agent, run_agent
from app.core.config import settings
from app.core.errors import AIServiceError


class Answer(BaseModel):
    city: str


def make_agent():
    return build_agent(name="test", instructions=["Name the city."], output_schema=Answer)


def gemini_does(monkeypatch, action):
    """Replace only the network call. Everything in Agno around it stays real."""

    async def ainvoke(self, *args, **kwargs):
        result = action()
        return await result if asyncio.iscoroutine(result) else result

    monkeypatch.setattr(Gemini, "ainvoke", ainvoke)


def fail_with(message, status):
    def action():
        raise ModelProviderError(message=message, status_code=status)

    return action


async def error_code():
    with pytest.raises(AIServiceError) as caught:
        await run_agent(make_agent(), "I live in Pune.", Answer)
    return caught.value.code


async def test_returns_the_answer_as_the_schema(monkeypatch):
    gemini_does(monkeypatch, lambda: ModelResponse(role="assistant", content='{"city": "Pune"}'))
    assert await run_agent(make_agent(), "I live in Pune.", Answer) == Answer(city="Pune")


async def test_a_failed_call_raises_instead_of_looking_like_an_answer(monkeypatch):
    gemini_does(monkeypatch, fail_with("500 INTERNAL", 500))
    assert await error_code() == "AI_FAILED"


async def test_a_busy_model_is_worth_trying_again(monkeypatch):
    gemini_does(monkeypatch, fail_with("This model is currently experiencing high demand.", 503))
    assert await error_code() == "AI_BUSY"


async def test_a_reached_limit_has_its_own_code(monkeypatch):
    gemini_does(monkeypatch, fail_with("429 RESOURCE_EXHAUSTED", 429))
    assert await error_code() == "AI_BUSY"


async def test_a_refused_gemini_key_is_explained(monkeypatch):
    gemini_does(monkeypatch, fail_with("API key not valid. Please pass a valid API key.", 400))
    assert await error_code() == "AI_NOT_SET_UP"


async def test_text_that_is_not_the_schema_is_refused(monkeypatch):
    gemini_does(monkeypatch, lambda: ModelResponse(role="assistant", content="Sorry, I cannot help."))
    assert await error_code() == "AI_BAD_ANSWER"


async def test_a_slow_call_is_stopped(monkeypatch):
    monkeypatch.setattr(settings, "llm_timeout_seconds", 0.1)
    gemini_does(monkeypatch, lambda: asyncio.sleep(5))
    assert await error_code() == "AI_TIMEOUT"


async def test_a_missing_gemini_key_is_explained(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", SecretStr(""))
    assert await error_code() == "AI_NOT_SET_UP"
