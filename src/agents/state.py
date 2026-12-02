
from typing import TypedDict, Any


class SkillMapState(TypedDict):
    user_query: str
    target_role: str
    student_skills: list[str]

    jobs: list[dict[str, Any]]
    extracted_skills: dict[str, int]
    job_categories: list[dict[str, Any]]

    market_analysis: dict[str, Any]
    skill_gap: dict[str, Any]

    recommendations: list[str]
    final_response: str
