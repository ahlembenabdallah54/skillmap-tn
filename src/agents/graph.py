"""
SKILLMAP TN - Supervised multi-agent workflow

The orchestrator (main graph) reads the request, calls three agents in a fixed order
and assembles the answer. There is no autonomous loop.
"""

from langgraph.graph import StateGraph, START, END

from src.agents.state import SkillMapState

from src.agents.nodes import (
    analyze_request,
    retrieve_jobs,
    classify_jobs_node,
    select_target_jobs_node,
    extract_skills_node,
    analyze_market_node,
    calculate_gap_node,
    career_advisor_node,
    build_roadmap_node,
    assemble_response_node,
    route_after_analyze_request,
    route_after_market_analysis,
    unsupported_role_node,
    insufficient_data_node
)


def build_agent(*steps):
    """Agent made of consecutive steps sharing the workflow state."""
    agent = StateGraph(SkillMapState)
    agent.add_sequence(list(steps))
    agent.add_edge(START, steps[0][0])
    agent.add_edge(steps[-1][0], END)
    return agent.compile()


# Queries the corpus, filters it for the target role and provides the statistics
job_intelligence = build_agent(
    ("retrieve_jobs", retrieve_jobs),
    ("classify_jobs", classify_jobs_node),
    ("select_target_jobs", select_target_jobs_node),
    ("extract_skills", extract_skills_node),
    ("analyze_market", analyze_market_node),
)

# Compares the declared skills with the market
career_diagnosis = build_agent(
    ("calculate_gap", calculate_gap_node),
    ("career_advisor", career_advisor_node),
)

# Turns the gaps into a progressive plan
career_planning = build_agent(
    ("build_roadmap", build_roadmap_node),
)


# Orchestrator
builder = StateGraph(SkillMapState)

builder.add_node("analyze_request", analyze_request)
builder.add_node("job_intelligence", job_intelligence)
builder.add_node("career_diagnosis", career_diagnosis)
builder.add_node("career_planning", career_planning)
builder.add_node("assemble_response", assemble_response_node)
builder.add_node("unsupported_role", unsupported_role_node)
builder.add_node("insufficient_data", insufficient_data_node)

builder.add_edge(START, "analyze_request")
builder.add_conditional_edges(
    "analyze_request",
    route_after_analyze_request,
    {
        "continue_analysis": "job_intelligence",
        "unsupported_role": "unsupported_role"
    }
)
builder.add_conditional_edges(
    "job_intelligence",
    route_after_market_analysis,
    {
        "enough_data": "career_diagnosis",
        "insufficient_data": "insufficient_data"
    }
)
builder.add_edge("career_diagnosis", "career_planning")
builder.add_edge("career_planning", "assemble_response")

builder.add_edge("assemble_response", END)
builder.add_edge("unsupported_role", END)
builder.add_edge("insufficient_data", END)

skillmap_graph = builder.compile()


def run_analysis(student_skills, user_query="", target_role="", hours_per_week=8):
    """Entry point for the application: run the whole workflow and return the final state."""
    return skillmap_graph.invoke({
        "user_query": user_query,
        "target_role": target_role,
        "student_skills": list(student_skills),
        "hours_per_week": hours_per_week,
    })
