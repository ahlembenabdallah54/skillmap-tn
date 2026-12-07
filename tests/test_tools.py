
import pytest
from unittest.mock import patch

from src.agents.tools import (
    get_job_data,
    extract_job_skills,
    classify_jobs,
    analyze_market,
    calculate_skill_gap
)


def test_get_job_data_returns_valid_jobs():
    jobs = get_job_data()

    assert isinstance(jobs, list)
    assert len(jobs) > 0


def test_get_job_data_rejects_invalid_jobs():

    with patch(
        "src.agents.tools.mock_get_job_data",
        return_value=[{"job_id": "001"}]
    ):
        with pytest.raises(ValueError):
            get_job_data()


def test_extract_job_skills_returns_valid_data():

    jobs = get_job_data()
    skills = extract_job_skills(jobs)

    assert isinstance(skills, dict)
    assert all(isinstance(value, int) for value in skills.values())


def test_classify_jobs_returns_valid_categories():

    jobs = get_job_data()
    categories = classify_jobs(jobs)

    assert isinstance(categories, list)
    assert all("category" in item for item in categories)


def test_analyze_market_returns_valid_data():

    skills = {"Python": 2, "SQL": 2}
    analysis = analyze_market(skills)

    assert "most_demanded_skills" in analysis
    assert "total_jobs" in analysis


def test_calculate_skill_gap_returns_valid_data():

    gap = calculate_skill_gap(
        ["Python"],
        ["Python", "SQL"]
    )

    assert gap["missing_skills"] == ["SQL"]
    assert gap["matched_skills"] == ["Python"]
