from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from google.genai.models import AsyncModels

from app.core.config import settings
from app.main import app

client = TestClient(app, headers={"x-internal-key": settings.internal_api_key.get_secret_value()})


@pytest.fixture
def gemini(monkeypatch):
    """Answers with simple vectors and remembers what was asked."""
    seen = {"calls": [], "error": None, "size": settings.embed_dim}

    async def embed_content(self, *, model, contents, config):
        seen["calls"].append({"model": model, "contents": contents, "config": config})
        if seen["error"]:
            raise RuntimeError(seen["error"])
        return SimpleNamespace(embeddings=[SimpleNamespace(values=[3.0] * seen["size"]) for _ in contents])

    monkeypatch.setattr(AsyncModels, "embed_content", embed_content)
    return seen


def embed(texts=("one", "two"), mode="document"):
    return client.post("/embed", json={"texts": list(texts), "mode": mode})


def test_every_text_gets_a_vector_of_length_one(gemini):
    vectors = embed().json()["embeddings"]
    assert [len(vector) for vector in vectors] == [1536, 1536]
    assert sum(value * value for value in vectors[0]) == pytest.approx(1)


@pytest.mark.parametrize(("mode", "task"), [("document", "RETRIEVAL_DOCUMENT"), ("query", "RETRIEVAL_QUERY")])
def test_people_and_searches_are_embedded_differently(gemini, mode, task):
    embed(mode=mode)
    assert gemini["calls"][0]["config"]["task_type"] == task


def test_a_reached_limit_uses_one_call_only(gemini):
    gemini["error"] = "429 RESOURCE_EXHAUSTED"
    response = embed()
    assert response.status_code == 429
    assert response.json()["error"]["code"] == "AI_BUSY"
    assert len(gemini["calls"]) == 1


def test_a_vector_of_the_wrong_size_is_refused(gemini):
    gemini["size"] = 768
    assert embed().json()["error"]["code"] == "AI_BAD_ANSWER"


@pytest.mark.parametrize("texts", [[], [""], ["x" * 8_001], ["a"] * 51])
def test_bad_requests_are_refused(gemini, texts):
    assert embed(texts).status_code == 400
    assert gemini["calls"] == []
