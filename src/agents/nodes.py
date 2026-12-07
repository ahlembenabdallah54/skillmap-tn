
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



def career_advisor_node(state: SkillMapState) -> dict:
    """
    Generate personalized career recommendations
    based on market demand and the student's skill gap.
    """

    target_role = state["target_role"]
    missing_skills = state["skill_gap"]["missing_skills"]
    market_analysis = state["market_analysis"]

    demanded_skills = market_analysis["most_demanded_skills"]

    recommendations = []

    # Practical learning actions for identified skills
    learning_actions = {
        "SQL": "Practice writing SQL queries, joins, aggregations, and subqueries.",
        "Python": "Build Python projects using data manipulation and analysis.",
        "Machine Learning": "Study supervised learning algorithms and build prediction projects.",
        "Power BI": "Create interactive dashboards using real datasets."
    }

    for skill in missing_skills:

        # Determine priority from the market demand ranking
        skill_rank = demanded_skills.index(skill) + 1

        priority = "High" if skill_rank <= 3 else "Medium"

        action = learning_actions.get(
            skill,
            f"Study {skill} and apply it in a practical project."
        )

        recommendation = (
            f"{skill} | Priority: {priority}\n"
            f"Reason: {skill} is among the demanded skills in the analyzed job offers.\n"
            f"Action: {action}"
        )

        recommendations.append(recommendation)

    if not missing_skills:
        recommendations.append(
            "Your current skills cover the identified "
            "market requirements. Continue improving them "
            "through practical projects."
        )

    # Build a readable final report
    market_skills = ", ".join(demanded_skills)

    final_response = (
        f"Career Analysis for: {target_role}\n\n"
        f"Analyzed job offers: {market_analysis['total_jobs']}\n"
        f"Most demanded skills: {market_skills}\n\n"
        f"Missing skills: {', '.join(missing_skills) or 'None'}\n\n"
        "Career Recommendations:\n\n"
        + "\n\n".join(recommendations)
    )

    return {
        "recommendations": recommendations,
        "final_response": final_response
    }

def route_after_analyze_request(state: SkillMapState) -> str:
    """
    Decide whether the requested career role is supported.
    """

    if state["target_role"] == "Not identified":
        return "unsupported_role"

    return "continue_analysis"


def unsupported_role_node(state: SkillMapState) -> dict:
    """
    Return a helpful message when the requested role is unsupported.
    """

    message = (
        "Career role not recognized.\n\n"
        "SKILLMAP TN currently supports the following roles:\n"
        "- Data Scientist\n"
        "- Data Analyst\n"
        "- Machine Learning Engineer\n\n"
        "Please select one of these roles to receive "
        "a personalized career analysis."
    )

    return {
        "recommendations": [],
        "final_response": message
    }
