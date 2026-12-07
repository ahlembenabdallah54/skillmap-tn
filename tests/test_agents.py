
from unittest.mock import patch

from src.agents.graph import skillmap_graph


def test_skillmap_workflow():

    initial_state = {
        "user_query": "I want to become a Data Scientist",
        "target_role": "",
        "student_skills": ["Python"],
        "jobs": [],
        "extracted_skills": {},
        "job_categories": [],
        "market_analysis": {},
        "skill_gap": {},
        "recommendations": [],
        "final_response": ""
    }

    result = skillmap_graph.invoke(initial_state)

    # Test target role identification
    assert result["target_role"] == "Data Scientist"

    # Test market analysis
    assert result["market_analysis"]["total_jobs"] == 2

    # Test skill gap calculation
    assert result["skill_gap"]["missing_skills"] == ["SQL"]

    # Test career advisor
    assert len(result["recommendations"]) > 0
    assert "SQL" in result["recommendations"][0]
    assert "Priority: High" in result["recommendations"][0]
    assert "Practice writing SQL queries" in result["recommendations"][0]

    # Test final response
    assert "Data Scientist" in result["final_response"]
    assert "SQL" in result["final_response"]


def test_career_advisor_when_no_skills_are_missing():

    initial_state = {
        "user_query": "I want to become a Data Scientist",
        "target_role": "",
        "student_skills": ["Python", "SQL"],
        "jobs": [],
        "extracted_skills": {},
        "job_categories": [],
        "market_analysis": {},
        "skill_gap": {},
        "recommendations": [],
        "final_response": ""
    }

    result = skillmap_graph.invoke(initial_state)

    # The student already has all demanded skills
    assert result["skill_gap"]["missing_skills"] == []

    # The advisor should still provide a recommendation
    assert len(result["recommendations"]) > 0
    assert "current skills cover" in result["recommendations"][0].lower()


def test_unsupported_target_role():

    initial_state = {
        "user_query": "I want to become a doctor",
        "target_role": "",
        "student_skills": ["Python", "SQL"],
        "jobs": [],
        "extracted_skills": {},
        "job_categories": [],
        "market_analysis": {},
        "skill_gap": {},
        "recommendations": [],
        "final_response": ""
    }

    result = skillmap_graph.invoke(initial_state)

    # The system should not identify an unsupported role
    assert result["target_role"] == "Not identified"

    # No career recommendations should be generated
    assert result["recommendations"] == []

    # The system should explain which roles are supported
    assert "Data Scientist" in result["final_response"]
    assert "Data Analyst" in result["final_response"]
    assert "Machine Learning Engineer" in result["final_response"]


def test_unsupported_role_skips_job_retrieval():

    initial_state = {
        "user_query": "I want to become a doctor",
        "target_role": "",
        "student_skills": ["Python", "SQL"],
        "jobs": [],
        "extracted_skills": {},
        "job_categories": [],
        "market_analysis": {},
        "skill_gap": {},
        "recommendations": [],
        "final_response": ""
    }

    with patch("src.agents.nodes.get_job_data") as mock_get_jobs:

        result = skillmap_graph.invoke(initial_state)

        # Job retrieval must not happen
        mock_get_jobs.assert_not_called()

        # Unsupported role message must be returned
        assert result["target_role"] == "Not identified"
        assert result["recommendations"] == []
        assert "Career role not recognized" in result["final_response"]
