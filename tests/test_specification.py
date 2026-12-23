"""Rules of the specification: LLM control, journal, three agents, plan approval. No network."""
import json

import pytest
import requests

from src.agents import agent_tools, llm
from src.agents.graph import run_analysis, skillmap_graph
from src.agents.nodes import approve_plan
from src.nlp import skill_extractor


@pytest.fixture
def fake_llm(monkeypatch):
    """Configured LLM whose answer is chosen by the test."""
    monkeypatch.setenv("LLM_BASE_URL", "http://llm.test/v1")
    monkeypatch.setenv("LLM_MODEL", "test")

    def answer_with(answer):
        def chat(system, user):
            if isinstance(answer, Exception):
                raise answer
            return answer
        monkeypatch.setattr(llm, "chat", chat)
    return answer_with


# ------------------------------------------------------------------ LLM: understanding
def test_request_without_llm():
    found = llm.understand_request("I know Python and Excel and I want to become a data analyst")
    assert found == {"target_role": "Data Analyst", "skills": ["Python", "Excel"], "source": "rules"}


def test_llm_cannot_add_a_skill_the_student_did_not_write(fake_llm):
    fake_llm('```json\n{"target_role": "Data Analyst", "skills": ["Python", "NumPy"]}\n```')
    found = llm.understand_request("I know Python, not SQL. Goal: data analyst")
    assert found == {"target_role": "Data Analyst", "skills": ["Python"], "source": "llm"}


@pytest.mark.parametrize("answer", [
    "not json", "{}", '{"target_role": "Astronaut", "skills": []}',
    '{"target_role": ["x"], "skills": []}', llm.LLMError("down")])
def test_invalid_llm_answer_falls_back_to_rules(fake_llm, answer):
    fake_llm(answer)
    assert llm.understand_request("data analyst")["source"] == "rules"


# ------------------------------------------------------------------ LLM: explanation
def test_grounded_explanation_is_used(fake_llm):
    fake_llm("SQL is requested in 2 offers. This plan is a proposal.")
    result = run_analysis(["Python"], target_role="Data Analyst")
    assert result["explanation_source"] == "llm" and "SQL is requested in 2" in result["final_response"]


@pytest.mark.parametrize("answer", ["SQL is requested in 95% of offers.", "Learn Kubernetes.", llm.LLMError("down")])
def test_ungrounded_explanation_is_rejected(fake_llm, answer):
    fake_llm(answer)
    result = run_analysis(["Python"], target_role="Data Analyst")
    assert result["explanation_source"] == "rules"
    assert "95" not in result["final_response"] and "Kubernetes" not in result["final_response"]


@pytest.mark.parametrize("payload", [{}, {"choices": []}, {"choices": [{"message": {"content": None}}]}, []])
def test_unexpected_api_answer_raises_llm_error(monkeypatch, payload):
    monkeypatch.setenv("LLM_BASE_URL", "http://llm.test/v1")
    monkeypatch.setenv("LLM_MODEL", "test")

    class Response:
        def raise_for_status(self): pass
        def json(self): return payload
    monkeypatch.setattr(requests, "post", lambda *a, **k: Response())
    with pytest.raises(llm.LLMError):
        llm.chat("system", "user")


# ------------------------------------------------------------------ agents and journal
def test_orchestrator_has_three_agents():
    assert {"job_intelligence", "career_diagnosis", "career_planning"} <= set(skillmap_graph.get_graph().nodes)


def test_each_tool_is_called_once_and_recorded():
    result = run_analysis(["Python"], target_role="Data Analyst")
    assert [e["tool"] for e in result["trace"]] == [
        "get_job_data", "classify_jobs", "extract_job_skills", "analyze_market", "calculate_skill_gap"]
    lines = [json.loads(line) for line in agent_tools.JOURNAL.read_text(encoding="utf-8").splitlines()]
    assert lines == result["trace"] and "Python" not in str(lines)


def test_errors_are_recorded(monkeypatch):
    def broken():
        raise RuntimeError("broken")
    monkeypatch.setattr(agent_tools.tools, "get_job_data", broken)
    with pytest.raises(RuntimeError):
        run_analysis([], target_role="Data Analyst")
    assert json.loads(agent_tools.JOURNAL.read_text(encoding="utf-8"))["status"] == "RuntimeError"


# ------------------------------------------------------------------ the student decides
def test_plan_is_a_proposal_until_approved():
    result = run_analysis([], target_role="Data Analyst")
    assert "proposal, to be approved" in result["final_response"]
    assert "does not guarantee a job" in result["final_response"]

    approved = approve_plan(result, ["SQL"])
    assert [s["skill"] for s in approved["roadmap"]] == ["SQL"]
    assert "approved by the student" in approved["final_response"]


# ------------------------------------------------------------------ spaCy
def test_extraction_works_when_spacy_cannot_load(monkeypatch):
    def blocked():
        raise ImportError("DLL load failed")
    monkeypatch.setenv("SKILLMAP_USE_SPACY", "")
    monkeypatch.setattr(skill_extractor, "_SpacyEngine", blocked)
    engine = skill_extractor._engine.__wrapped__()
    assert type(engine) is skill_extractor._Engine and engine.find("Python et SQL")
