"""
SKILLMAP TN - Tools called by the agents (one per member), with their journal

Each call is recorded with its duration and its status in logs/agent_calls.jsonl and in
the workflow state. The content of the student's profile is never recorded.
"""

import json
import logging
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path

from langchain_core.tools import tool

from src.agents import tools

logger = logging.getLogger(__name__)
JOURNAL = Path(__file__).resolve().parents[2] / "logs" / "agent_calls.jsonl"


@tool
def get_job_data() -> list[dict]:
    """Member 1 - Return the job offers of the local corpus."""
    return tools.get_job_data()


@tool
def extract_job_skills(jobs: list[dict]) -> dict[str, int]:
    """Member 2 - Return the number of offers mentioning each skill."""
    return tools.extract_job_skills(jobs)


@tool
def classify_jobs(jobs: list[dict]) -> list[dict]:
    """Member 3 - Return the predicted category of each offer."""
    return tools.classify_jobs(jobs)


@tool
def analyze_market(skills: dict[str, int], total_jobs: int) -> dict:
    """Member 4 - Return the most demanded skills with their number of offers."""
    return tools.analyze_market(skills, total_jobs=total_jobs)


@tool
def calculate_skill_gap(student_skills: list[str], demanded_skills: list[str]) -> dict:
    """Member 4 - Compare the declared skills with the demanded skills."""
    return tools.calculate_skill_gap(student_skills, demanded_skills)


TOOLS = {t.name: t for t in (get_job_data, extract_job_skills, classify_jobs,
                             analyze_market, calculate_skill_gap)}


def _write(entry):
    try:
        JOURNAL.parent.mkdir(exist_ok=True)
        with open(JOURNAL, "a", encoding="utf-8") as file:
            file.write(json.dumps(entry) + "\n")
    except OSError as error:                       # the journal must never stop the analysis
        logger.warning("Journal not written: %s", error)


def call_tool(agent, name, **arguments):
    """Call a tool for `agent`. Returns (result, journal entry)."""
    entry = {"id": uuid.uuid4().hex, "at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
             "agent": agent, "tool": name, "status": "ok"}
    start = time.perf_counter()
    try:
        return TOOLS[name].invoke(arguments), entry
    except Exception as error:
        entry["status"] = type(error).__name__
        raise
    finally:
        entry["ms"] = round((time.perf_counter() - start) * 1000)
        _write(entry)
