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

    assert result["target_role"] == "Data Scientist"
    assert result["market_analysis"]["total_jobs"] == 2
    assert result["skill_gap"]["missing_skills"] == ["SQL"]