
from src.agents.state import SkillMapState

from src.agents.tools import (
    get_job_data,
    extract_job_skills,
    classify_jobs,
    analyze_market,
    calculate_skill_gap
)


def analyze_request(state: SkillMapState) -> dict:
    query = state["user_query"].lower()

    if "data scientist" in query:
        role = "Data Scientist"
    elif "data analyst" in query:
        role = "Data Analyst"
    elif "machine learning engineer" in query:
        role = "Machine Learning Engineer"
    else:
        role = "Not identified"

    return {"target_role": role}


def retrieve_jobs(state: SkillMapState) -> dict:
    jobs = get_job_data()
    return {"jobs": jobs}


def extract_skills_node(state: SkillMapState) -> dict:
    skills = extract_job_skills(state["jobs"])
    return {"extracted_skills": skills}


def classify_jobs_node(state: SkillMapState) -> dict:
    categories = classify_jobs(state["jobs"])
    return {"job_categories": categories}


def analyze_market_node(state: SkillMapState) -> dict:
    analysis = analyze_market(state["extracted_skills"])
    return {"market_analysis": analysis}


def calculate_gap_node(state: SkillMapState) -> dict:
    demanded = state["market_analysis"]["most_demanded_skills"]

    gap = calculate_skill_gap(
        state["student_skills"],
        demanded
    )

    return {"skill_gap": gap}
