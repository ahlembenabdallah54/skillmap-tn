
from langgraph.graph import StateGraph, START, END

from src.agents.state import SkillMapState

from src.agents.nodes import (
    analyze_request,
    retrieve_jobs,
    extract_skills_node,
    classify_jobs_node,
    analyze_market_node,
    calculate_gap_node,
    career_advisor_node,
    route_after_analyze_request,
    unsupported_role_node
)


# Create the graph
builder = StateGraph(SkillMapState)


# Register workflow nodes
builder.add_node("analyze_request", analyze_request)
builder.add_node("retrieve_jobs", retrieve_jobs)
builder.add_node("extract_skills", extract_skills_node)
builder.add_node("classify_jobs", classify_jobs_node)
builder.add_node("analyze_market", analyze_market_node)
builder.add_node("calculate_gap", calculate_gap_node)
builder.add_node("career_advisor", career_advisor_node)
builder.add_node("unsupported_role", unsupported_role_node)


# Connect workflow nodes
builder.add_edge(START, "analyze_request")


# Conditional routing after request analysis
builder.add_conditional_edges(
    "analyze_request",
    route_after_analyze_request,
    {
        "continue_analysis": "retrieve_jobs",
        "unsupported_role": "unsupported_role"
    }
)


# Normal analysis workflow
builder.add_edge("retrieve_jobs", "extract_skills")
builder.add_edge("extract_skills", "classify_jobs")
builder.add_edge("classify_jobs", "analyze_market")
builder.add_edge("analyze_market", "calculate_gap")
builder.add_edge("calculate_gap", "career_advisor")


# End paths
builder.add_edge("career_advisor", END)
builder.add_edge("unsupported_role", END)


# Compile the graph
skillmap_graph = builder.compile()
