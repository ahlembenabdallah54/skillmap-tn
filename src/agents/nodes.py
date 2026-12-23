
from src.agents import llm
from src.agents.agent_tools import call_tool
from src.agents.learning_catalog import learning_plan
from src.agents.roadmap import (
    DEFAULT_HOURS_PER_WEEK,
    build_roadmap,
    format_roadmap,
    priority_label
)
from src.agents.roles import (
    NOT_IDENTIFIED,
    ROLES,
    identify_role,
    select_offers,
    supported_roles
)
from src.agents.state import SkillMapState
from src.agents.tools import DATA_SOURCES, get_data_source

JOB_INTELLIGENCE = "Job Intelligence"
CAREER_DIAGNOSIS = "Career Diagnosis"

LIMITS = (
    "This plan is a proposal based on trends observed in the analyzed offers. They do not "
    "represent the whole Tunisian market, and the plan does not guarantee a job."
)


def analyze_request(state: SkillMapState) -> dict:
    """Use the role chosen by the student, or find it in the request."""
    role = state.get("target_role")
    if role not in ROLES:
        query = state.get("user_query", "")
        role = llm.understand_request(query)["target_role"] if llm.is_configured() else identify_role(query)

    return {"target_role": role}


def retrieve_jobs(state: SkillMapState) -> dict:
    jobs, entry = call_tool(JOB_INTELLIGENCE, "get_job_data")
    return {"jobs": jobs, "data_source": get_data_source(jobs), "trace": [entry]}


def classify_jobs_node(state: SkillMapState) -> dict:
    categories, entry = call_tool(JOB_INTELLIGENCE, "classify_jobs", jobs=state["jobs"])
    return {"job_categories": categories, "trace": [entry]}


def select_target_jobs_node(state: SkillMapState) -> dict:
    """Keep only the offers that match the target role."""
    offers, scope = select_offers(state["target_role"], state["jobs"], state["job_categories"])
    return {"target_jobs": offers, "scope": scope}


def extract_skills_node(state: SkillMapState) -> dict:
    skills, entry = call_tool(JOB_INTELLIGENCE, "extract_job_skills", jobs=state["target_jobs"])
    return {"extracted_skills": skills, "trace": [entry]}


def analyze_market_node(state: SkillMapState) -> dict:
    analysis, entry = call_tool(JOB_INTELLIGENCE, "analyze_market",
                                skills=state["extracted_skills"], total_jobs=len(state["target_jobs"]))
    return {"market_analysis": analysis, "trace": [entry]}


def calculate_gap_node(state: SkillMapState) -> dict:
    demanded = state["market_analysis"]["most_demanded_skills"]

    gap, entry = call_tool(CAREER_DIAGNOSIS, "calculate_skill_gap",
                           student_skills=state["student_skills"], demanded_skills=demanded)

    return {"skill_gap": gap, "trace": [entry]}


def career_advisor_node(state: SkillMapState) -> dict:
    """
    Generate personalized career recommendations
    based on market demand and the student's skill gap.
    """

    missing_skills = state["skill_gap"]["missing_skills"]
    demand = state["market_analysis"]["skill_demand"]
    rows = {row["skill"]: row for row in demand}

    recommendations = []

    for skill in missing_skills:
        row = rows[skill]
        recommendations.append(
            f"{skill} | Priority: {priority_label(row['rank'])}\n"
            f"Reason: requested in {row['offers']} of the {row['total']} analyzed offers "
            f"({row['share']:.0%}).\n"
            f"Action: {learning_plan(skill)['action']}"
        )

    if not missing_skills:
        recommendations.append(
            "Your current skills cover the identified "
            "market requirements. Continue improving them "
            "through practical projects."
        )

    return {"recommendations": recommendations}


def build_roadmap_node(state: SkillMapState) -> dict:
    """Career Planning: turn the gaps into a proposed plan."""

    return {"roadmap": build_roadmap(
        state["skill_gap"]["missing_skills"],
        state["skill_gap"]["matched_skills"],
        state["market_analysis"]["skill_demand"],
        state.get("hours_per_week") or DEFAULT_HOURS_PER_WEEK
    )}


def build_report(state: SkillMapState, roadmap: list, approved: bool) -> str:
    """Readable report. The plan stays a proposal until the student approves it."""

    gap = state["skill_gap"]
    market = state["market_analysis"]
    scope = state["scope"]
    hours_per_week = state.get("hours_per_week") or DEFAULT_HOURS_PER_WEEK

    report = (
        f"Career Analysis for: {state['target_role']}\n\n"
        f"Data source: {DATA_SOURCES[state['data_source']]}\n"
        f"Job category: {scope['category']}\n"
        f"Analyzed job offers: {market['total_jobs']}\n"
        + (f"Note: {scope['note']}\n" if scope["note"] else "") +
        f"Most demanded skills: {', '.join(market['most_demanded_skills'])}\n\n"
        f"Skills you already have: {', '.join(gap['matched_skills']) or 'None'}\n"
        f"Missing skills: {', '.join(gap['missing_skills']) or 'None'}\n\n"
        f"{state['explanation']}\n\n"
        "Career Recommendations:\n\n"
        + "\n\n".join(state["recommendations"])
    )
    if roadmap:
        status = "approved by the student" if approved else "proposal, to be approved by the student"
        report += (
            f"\n\nCareer Roadmap ({status})\n"
            f"{hours_per_week} h per week, {roadmap[-1]['end_week']} weeks, indicative durations\n\n"
            + format_roadmap(roadmap)
        )
    return f"{report}\n\n{LIMITS}"


def assemble_response_node(state: SkillMapState) -> dict:
    """Orchestrator: explain the results and assemble the final answer."""

    explanation, source = llm.explain(
        state["target_role"], state["market_analysis"], state["skill_gap"], state["roadmap"])
    result = {"explanation": explanation, "explanation_source": source}
    return {**result, "final_response": build_report({**state, **result}, state["roadmap"], approved=False)}


def plan_for(result: SkillMapState, kept_skills: list, approved: bool) -> dict:
    """Plan limited to the skills kept by the student."""

    skills = [s for s in result["skill_gap"]["missing_skills"] if s in kept_skills]
    roadmap = build_roadmap(
        skills,
        result["skill_gap"]["matched_skills"],
        result["market_analysis"]["skill_demand"],
        result.get("hours_per_week") or DEFAULT_HOURS_PER_WEEK
    )
    return {"roadmap": roadmap, "final_response": build_report(result, roadmap, approved=approved)}


def approve_plan(result: SkillMapState, kept_skills: list) -> dict:
    """Plan validated by the student."""
    return plan_for(result, kept_skills, approved=True)


def route_after_analyze_request(state: SkillMapState) -> str:
    """
    Decide whether the requested career role is supported.
    """

    if state["target_role"] == NOT_IDENTIFIED:
        return "unsupported_role"

    return "continue_analysis"


def route_after_market_analysis(state: SkillMapState) -> str:
    """Stop when the offers do not allow any conclusion."""

    if state["target_jobs"] and state["market_analysis"]["most_demanded_skills"]:
        return "enough_data"

    return "insufficient_data"


def unsupported_role_node(state: SkillMapState) -> dict:
    """
    Return a helpful message when the requested role is unsupported.
    """

    message = (
        "Career role not recognized.\n\n"
        "SKILLMAP TN currently supports the following roles:\n"
        + "\n".join(f"- {role}" for role in supported_roles())
        + "\n\nPlease select one of these roles to receive "
        "a personalized career analysis."
    )

    return {
        "recommendations": [],
        "roadmap": [],
        "final_response": message
    }


def insufficient_data_node(state: SkillMapState) -> dict:
    """Say so instead of inventing a result."""

    return {
        "recommendations": [],
        "roadmap": [],
        "final_response": (
            f"Not enough data to analyze the role {state['target_role']}: "
            f"{len(state['target_jobs'])} matching offers "
            f"among the {len(state['jobs'])} available."
        )
    }
