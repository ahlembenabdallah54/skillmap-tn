
import pytest

from src.agents.validation import (
    validate_jobs,
    validate_extracted_skills,
    validate_job_categories,
    validate_market_analysis,
    validate_skill_gap
)


def test_validate_jobs():

    jobs = [
        {
            "job_id": "001",
            "title": "Data Scientist",
            "description": "Python, SQL, Machine Learning"
        }
    ]

    assert validate_jobs(jobs) is True


def test_validate_jobs_rejects_missing_field():

    jobs = [
        {
            "job_id": "001",
            "title": "Data Scientist"
        }
    ]

    with pytest.raises(ValueError):
        validate_jobs(jobs)


def test_validate_extracted_skills():

    skills = {
        "Python": 10,
        "SQL": 8,
        "Machine Learning": 5
    }

    assert validate_extracted_skills(skills) is True


def test_validate_extracted_skills_rejects_negative_frequency():

    skills = {"Python": -2}

    with pytest.raises(ValueError):
        validate_extracted_skills(skills)


def test_validate_job_categories():

    categories = [
        {"job_id": "001", "category": "Data & BI"},
        {"job_id": "002", "category": "Software Development"}
    ]

    assert validate_job_categories(categories) is True


def test_validate_job_categories_rejects_unknown_category():

    categories = [
        {"job_id": "001", "category": "Healthcare"}
    ]

    with pytest.raises(ValueError):
        validate_job_categories(categories)


def test_validate_market_analysis():

    analysis = {
        "most_demanded_skills": ["Python", "SQL"],
        "total_jobs": 10
    }

    assert validate_market_analysis(analysis) is True


def test_validate_skill_gap():

    gap = {
        "missing_skills": ["SQL"],
        "matched_skills": ["Python"]
    }

    assert validate_skill_gap(gap) is True


def test_validate_skill_gap_rejects_missing_field():

    gap = {
        "missing_skills": ["SQL"]
    }

    with pytest.raises(ValueError):
        validate_skill_gap(gap)
