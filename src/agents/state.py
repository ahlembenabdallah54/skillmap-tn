
from typing import Annotated, Any, TypedDict


def merge_trace(old, new):
    """Add the new journal entries (an agent returns the entries it received as well)."""
    known = {entry["id"] for entry in old or []}
    return [*(old or []), *(entry for entry in new or [] if entry["id"] not in known)]


class SkillMapState(TypedDict, total=False):
    # Student input
    user_query: str
    target_role: str
    student_skills: list[str]
    hours_per_week: int

    # Job offers
    jobs: list[dict[str, Any]]
    data_source: str
    job_categories: list[dict[str, Any]]
    target_jobs: list[dict[str, Any]]
    scope: dict[str, Any]
    extracted_skills: dict[str, int]

    # Analysis
    market_analysis: dict[str, Any]
    skill_gap: dict[str, Any]

    # Results
    recommendations: list[str]
    roadmap: list[dict[str, Any]]
    explanation: str
    explanation_source: str
    final_response: str

    # Journal of the tool calls
    trace: Annotated[list[dict[str, Any]], merge_trace]
