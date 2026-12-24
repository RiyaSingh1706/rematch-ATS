import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr

from app.core.config import settings
from app.main import app

client = TestClient(app)
KEY = {"x-internal-key": settings.internal_api_key.get_secret_value()}


def test_health_with_the_key():
    response = client.get("/health", headers=KEY)
    assert response.status_code == 200
    assert response.json() == {"status": "up", "gemini": "ready"}


def test_health_says_when_the_gemini_key_is_missing(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", SecretStr(""))
    assert client.get("/health", headers=KEY).json()["gemini"] == "no key"


@pytest.mark.parametrize("headers", [{}, {"x-internal-key": "wrong"}, {"x-internal-key": "clé".encode()}])
def test_a_missing_or_wrong_key_is_rejected(headers):
    response = client.get("/health", headers=headers)
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "INVALID_INTERNAL_KEY"


def test_unknown_routes_use_the_standard_error_shape():
    response = client.get("/nothing-here", headers=KEY)
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "NOT_FOUND"


@pytest.mark.parametrize("path", ["/docs", "/redoc", "/openapi.json"])
def test_the_route_list_is_not_public(path):
    assert client.get(path).status_code == 404
