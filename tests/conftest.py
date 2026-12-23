"""The workflow tests use the mock tools; tests of the real integration remove SKILLMAP_MOCK."""
import os

import pytest
from dotenv import dotenv_values

from src.agents import agent_tools
from src.machine_learning.config import ROOT

# Only this setting is read from .env: tests never use a real LLM
os.environ.setdefault("SKILLMAP_USE_SPACY", dotenv_values(ROOT / ".env").get("SKILLMAP_USE_SPACY") or "")


@pytest.fixture(autouse=True)
def _isolated_agent(monkeypatch, tmp_path):
    monkeypatch.setenv("SKILLMAP_MOCK", "1")
    for name in ("LLM_BASE_URL", "LLM_MODEL", "LLM_API_KEY"):
        monkeypatch.setenv(name, "")
    monkeypatch.setattr(agent_tools, "JOURNAL", tmp_path / "logs" / "agent_calls.jsonl")
