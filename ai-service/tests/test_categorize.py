# No network: the provider call (_ask_llm) is always replaced.
import json

import pytest
from fastapi.testclient import TestClient

from app import categorize
from app.config import settings
from app.main import app

client = TestClient(app)
CATS = [{"id": "c-books", "name": "Books"}, {"id": "c-elec", "name": "Electronics"}]
BODY = {"title": "Casio fx-991 calculator", "description": "Barely used", "categories": CATS}
AUTH = {"X-Internal-Token": "secret-token"}


@pytest.fixture(autouse=True)
def configured(monkeypatch):
    monkeypatch.setattr(settings, "ai_service_token", "secret-token")
    monkeypatch.setattr(settings, "anthropic_api_key", "test-key")


def llm_says(monkeypatch, text):
    monkeypatch.setattr(categorize, "_ask_llm", lambda req: text)


def post(body=BODY, headers=AUTH):
    return client.post("/categorize", json=body, headers=headers)


def test_returns_the_chosen_category(monkeypatch):
    llm_says(monkeypatch, json.dumps({"categoryId": "c-elec"}))
    res = post()
    assert res.status_code == 200
    assert res.json() == {"categoryId": "c-elec"}


def test_missing_or_wrong_token_is_401(monkeypatch):
    llm_says(monkeypatch, json.dumps({"categoryId": "c-elec"}))
    assert post(headers={}).status_code == 401
    assert post(headers={"X-Internal-Token": "nope"}).status_code == 401


@pytest.mark.parametrize("env", ["development", "production"])
def test_a_key_without_a_server_token_is_refused_in_every_env(monkeypatch, env):
    monkeypatch.setattr(settings, "ai_service_token", "")
    monkeypatch.setattr(settings, "env", env)
    llm_says(monkeypatch, json.dumps({"categoryId": "c-books"}))
    assert post(headers={}).status_code == 401


def test_no_key_and_no_token_is_just_null(monkeypatch):
    monkeypatch.setattr(settings, "ai_service_token", "")
    monkeypatch.setattr(settings, "anthropic_api_key", "")
    assert post(headers={}).json() == {"categoryId": None}


@pytest.mark.parametrize(
    "answer",
    ['{"categoryId": "none"}', '{"categoryId": "c-made-up"}', '{"categoryId": 5}', "[]", "", "not json"],
)
def test_answer_outside_the_list_is_null(monkeypatch, answer):
    llm_says(monkeypatch, answer)
    res = post()
    assert res.status_code == 200
    assert res.json() == {"categoryId": None}


def test_llm_error_or_timeout_is_null(monkeypatch):
    def boom(req):
        raise TimeoutError("provider timed out")

    monkeypatch.setattr(categorize, "_ask_llm", boom)
    res = post()
    assert res.status_code == 200
    assert res.json() == {"categoryId": None}


def test_no_api_key_is_null_and_never_calls_the_provider(monkeypatch):
    monkeypatch.setattr(settings, "anthropic_api_key", "")

    def must_not_run(req):
        raise AssertionError("provider called without a key")

    monkeypatch.setattr(categorize, "_ask_llm", must_not_run)
    assert post().json() == {"categoryId": None}


@pytest.mark.parametrize(
    "patch",
    [
        {"title": ""},
        {"title": "x" * 121},
        {"description": "x" * 2001},
        {"categories": []},
        {"categories": [{"id": "", "name": "Books"}]},
    ],
)
def test_bad_input_is_422(monkeypatch, patch):
    llm_says(monkeypatch, json.dumps({"categoryId": "c-elec"}))
    assert post(body={**BODY, **patch}).status_code == 422
