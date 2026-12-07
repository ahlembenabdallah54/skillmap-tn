
"""
SKILLMAP TN - Agent Integration Layer

Exposes validated functions to the LangGraph workflow.

Currently uses mock implementations.
Real implementations from Members 1, 2, 3 and 4
will be integrated when available.
"""

from src.agents.mock_tools import (
    get_job_data as mock_get_job_data,
    extract_job_skills as mock_extract_job_skills,
    classify_jobs as mock_classify_jobs,
    analyze_market as mock_analyze_market,
    calculate_skill_gap as mock_calculate_skill_gap
)

from src.agents.validation import (
    validate_jobs,
    validate_extracted_skills,
    validate_job_categories,
    validate_market_analysis,
    validate_skill_gap
)


def get_job_data():
    """Member 1: Retrieve and validate job offers."""

    jobs = mock_get_job_data()
    validate_jobs(jobs)

    return jobs


def extract_job_skills(jobs):
    """Member 2: Extract and validate skill frequencies."""

    validate_jobs(jobs)

    skills = mock_extract_job_skills(jobs)
    validate_extracted_skills(skills)

    return skills


def classify_jobs(jobs):
    """Member 3: Classify and validate job categories."""

    validate_jobs(jobs)

    categories = mock_classify_jobs(jobs)
    validate_job_categories(categories)

    return categories


def analyze_market(skills):
    """Member 4: Analyze and validate market demand."""

    validate_extracted_skills(skills)

    analysis = mock_analyze_market(skills)
    validate_market_analysis(analysis)

    return analysis


def calculate_skill_gap(student_skills, demanded_skills):
    """Member 4: Calculate and validate the student's skill gap."""

    gap = mock_calculate_skill_gap(
        student_skills,
        demanded_skills
    )

    # The current mock returns missing_skills only.
    # matched_skills will be added when the contract is confirmed.
    if "matched_skills" not in gap:
        gap["matched_skills"] = [
            skill for skill in student_skills
            if skill in demanded_skills
        ]

    validate_skill_gap(gap)

    return gap
