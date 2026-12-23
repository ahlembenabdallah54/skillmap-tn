"""Conversation with Mappy: what a message means, the profile it builds, and the control of the LLM. No network."""
import json

import pytest
from fastapi.testclient import TestClient

from src.agents import conversation, llm
from src.agents.reading import read_message
from src.api import account_routes, accounts
from src.api import app as api

ROLES = [{"name": "Data Analyst", "demand": [{"skill": s, "offers": 9 - i, "total": 10} for i, s in enumerate(("Python", "SQL", "Power BI"))]},
         {"name": "Data Engineer", "demand": [{"skill": s, "offers": 9 - i, "total": 10} for i, s in enumerate(("Python", "Docker", "SQL", "Kafka"))]}]


# ------------------------------------------------------------------ meaning of a message
@pytest.mark.parametrize("text, known, unknown, wanted", [
    ("I already know Python.", ["Python"], [], []),
    ("I know Python and Excel but not SQL.", ["Python", "Excel"], ["SQL"], []),
    ("I don't know SQL.", [], ["SQL"], []),
    ("I don\u2019t know SQL.", [], ["SQL"], []),
    ("I dont know SQL", [], ["SQL"], []),
    ("I can't use Docker", [], ["Docker"], []),
    ("I have never used Docker.", [], ["Docker"], []),
    ("I've never worked with React or Angular, but I know Java", ["Java"], ["React", "Angular"], []),
    ("I have no experience with Kubernetes", [], ["Kubernetes"], []),
    ("Docker, never used it", [], ["Docker"], []),
    ("not SQL but Python", ["Python"], ["SQL"], []),
    ("I know not only Python but also SQL", ["Python", "SQL"], [], []),
    ("I'm good at Python, bad at SQL", ["Python"], ["SQL"], []),
    ("I want to learn Python.", [], [], ["Python"]),
    ("I am learning Docker", [], [], ["Docker"]),
    ("I'm interested in Docker", [], [], ["Docker"]),
    ("I need to learn SQL and I know Git", ["Git"], [], ["SQL"]),
    ("Je connais Python mais pas Docker", ["Python"], ["Docker"], []),
    ("Je n'ai jamais utilisé Docker", [], ["Docker"], []),
    ("Je veux apprendre SQL", [], [], ["SQL"]),
])
def test_only_declared_skills_are_known(text, known, unknown, wanted):
    reading = read_message(text)
    assert (reading.known, reading.unknown, reading.wanted) == (known, unknown, wanted)
    assert llm.understand_request(text)["skills"] == known                 # also without a conversation


@pytest.mark.parametrize("text, asked, role", [
    ("I want to become a Data Analyst", None, "Data Analyst"),
    ("I don't want to be a data analyst, I prefer data engineer", None, "Data Engineer"),
    ("I am a web developer and I want to become a data scientist", None, "Data Scientist"),
    ("I'm interested in Cloud and DevOps.", None, "DevOps / Cloud Engineer"),
    ("security", "role", "Cybersecurity Analyst"),
    ("I know Business Intelligence", None, None),
    ("What does a Data Engineer need?", None, None),
])
def test_target_career(text, asked, role):
    assert read_message(text, asked).role == role


@pytest.mark.parametrize("text, asked, hours", [
    ("8 hours a week", None, 8), ("about 10", "hours", 10), ("ten hours", None, 10), ("2 hours a day", None, 14),
    ("I know Python 3", None, None), ("I have 3 years of experience", "hours", None), ("100", "hours", None)])
def test_weekly_hours(text, asked, hours):
    assert read_message(text, asked).hours == hours


# ------------------------------------------------------------------ several messages
def _play(*messages):
    profile, asked, answers = {}, None, []
    for message in messages:
        answers.append(conversation.turn(message, profile, asked, ROLES))
        profile, asked = answers[-1]["profile"], answers[-1]["ask"]
    return answers


def test_conversation_asks_what_is_missing_then_stops():
    first, last = _play("I know Python and Excel but not SQL. I want to become a Data Analyst.", "8")
    assert first["ask"] == "hours" and not first["ready"] and first["profile"]["learn"] == ["SQL"]
    assert last["ready"] and last["ask"] is None
    assert last["profile"] == {"role": "Data Analyst", "known": ["Python", "Excel"], "learn": ["SQL"], "hours": 8, "beginner": False}


def test_previous_information_can_be_corrected():
    profile = _play("I know Python and Excel but not SQL. I want to become a Data Analyst. 8 hours",
                    "Actually I do know SQL", "Remove Excel", "I have never used Python", "Data Engineer, 10 hours")[-1]["profile"]
    assert profile == {"role": "Data Engineer", "known": ["SQL"], "learn": ["Python"], "hours": 10, "beginner": False}


def test_wanting_to_improve_a_known_skill_does_not_remove_it():
    assert _play("I know Python", "I want to learn Python")[-1]["profile"]["known"] == ["Python"]


def test_careers_are_recommended_with_real_counts():
    ask, answer = _play("I don't know which career suits me.", "Python and SQL")
    assert ask["ask"] == "skills"
    assert answer["choices"] == ["Data Analyst", "Data Engineer"] and "Data Analyst (2 of its 3 main skills)" in " ".join(answer["lines"])


def test_question_about_a_career_uses_the_offers_and_does_not_choose_it():
    answer = _play("What does a Data Engineer need?")[0]
    assert "Python (9 of 10 offers)" in answer["lines"][0] and answer["profile"]["role"] is None


def test_beginner_and_message_out_of_subject():
    assert _play("Data Analyst", "none")[-1]["ask"] == "hours"
    assert "I did not find" in _play("tell me a joke")[0]["lines"][0]


# ------------------------------------------------------------------ LLM
@pytest.fixture
def fake_llm(monkeypatch):
    monkeypatch.setenv("LLM_BASE_URL", "http://llm.test/v1")
    monkeypatch.setenv("LLM_MODEL", "test")
    sent = []

    def answer_with(answer):
        def chat(system, user):
            sent.append(json.loads(user))
            if isinstance(answer, Exception):
                raise answer
            return answer if isinstance(answer, str) else json.dumps(answer)
        monkeypatch.setattr(llm, "chat", chat)
        return sent
    return answer_with


def test_llm_understands_what_the_rules_do_not(fake_llm):
    sent = fake_llm({"target_role": "Mobile Developer", "known": ["Java"], "comment": "Building phone apps is a great goal!"})
    answer = conversation.turn("Java is my thing and I dream of phone applications", {}, "role", ROLES)
    assert answer["profile"]["role"] == "Mobile Developer" and answer["source"] == "llm" and answer["comment"]
    assert set(sent[0]) == {"message", "last_question", "profile"}          # no name, no history


def test_llm_cannot_turn_an_unknown_skill_into_a_known_one(fake_llm):
    fake_llm({"known": ["Python", "SQL", "Kafka"]})
    profile = conversation.turn("I know Python but I have never used SQL", {}, None, ROLES)["profile"]
    assert profile["known"] == ["Python"] and profile["learn"] == ["SQL"]    # and Kafka was never written


@pytest.mark.parametrize("comment", ["You will find a job, I promise!", "80% of offers want this.", "You should learn Kafka.", "Ready?", "x" * 200])
def test_comment_that_says_too_much_is_dropped(fake_llm, comment):
    fake_llm({"known": ["Python"], "comment": comment})
    assert conversation.turn("I know Python", {}, None, ROLES)["comment"] == ""


@pytest.mark.parametrize("answer", [llm.LLMError("down"), "sorry, I cannot", {"target_role": "Astronaut"}, {"known": "Python"}, "[1]"])
def test_conversation_goes_on_without_the_llm(fake_llm, answer):
    fake_llm(answer)
    result = conversation.turn("I know Python, not SQL", {}, None, ROLES)
    assert result["degraded"] and result["source"] == "rules" and result["profile"]["known"] == ["Python"]


# ------------------------------------------------------------------ API
@pytest.fixture
def client(monkeypatch, tmp_path):
    monkeypatch.setattr(accounts, "DB_FILE", tmp_path / "accounts.db")
    account_routes._failures.clear()
    api._messages.clear()
    for cache in (api._classified_offers, api._market, api._network):
        cache.cache_clear()
    client = TestClient(api.app)
    client.post("/api/account", json={"username": "sami", "password": "correct horse 9"})
    yield client
    for cache in (api._classified_offers, api._market, api._network):
        cache.cache_clear()


def test_talk(client, fake_llm):
    fake_llm(llm.LLMError("down"))
    assert client.get("/api/coach").json() == {"llm": True, "service": "llm.test"}
    first = client.post("/api/coach", json={"text": "I know Python. Data Analyst"}).json()
    last = client.post("/api/coach", json={"text": "8", "profile": first["profile"], "asked": first["ask"]}).json()
    assert last["ready"] and last["profile"]["hours"] == 8


@pytest.mark.parametrize("body", [{"text": ""}, {"text": "x" * 501}, {"text": "hi", "asked": "password"}, {"text": "hi", "profile": {"hours": 90}}])
def test_invalid_message_is_refused(client, body):
    assert client.post("/api/coach", json=body).status_code == 422


def test_messages_are_limited(client, monkeypatch):
    monkeypatch.setattr(api, "MAX_MESSAGES", 2)
    assert [client.post("/api/coach", json={"text": "hello"}).status_code for _ in range(3)] == [200, 200, 429]


def test_analysis_reports_its_real_steps(client):
    body = {"role": "Data Analyst", "skills": ["Python"]}
    lines = [json.loads(line) for line in client.post("/api/analyses/stream", json=body).text.splitlines()]
    assert [line["step"] for line in lines[:-1]] == api.STEPS
    expected = client.post("/api/analyses", json=body).json()
    result = lines[-1]["result"]
    assert all(result[key] == expected[key] for key in ("role", "matched", "missing", "roadmap", "demand", "explanation"))


def test_analysis_that_stops_says_why(client, monkeypatch):
    def fail():
        raise api.tools.NoJobDataError("No job offers found.")
    monkeypatch.setattr(api.tools, "get_job_data", fail)
    answer = client.post("/api/analyses/stream", json={"role": "Data Analyst"}).text.splitlines()
    assert json.loads(answer[-1]) == {"error": "No job offers found."}
