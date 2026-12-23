"""
SKILLMAP TN - Personalized career roadmap

Turns the skill gap into an ordered learning plan. Deterministic: the order comes
from market demand and prerequisites, the durations from the learning catalog.
"""

import math

from src.agents.learning_catalog import learning_plan

DEFAULT_HOURS_PER_WEEK = 8


def priority_label(rank):
    """Priority from the 1-based market demand rank."""
    if rank <= 3:
        return "High"
    return "Medium" if rank <= 7 else "Low"


def order_by_prerequisites(skills):
    """Keep the given order, but move the prerequisites that are also in `skills` first."""
    ordered, visiting = [], set()

    def visit(skill):
        if skill in ordered or skill in visiting:
            return
        visiting.add(skill)
        for prerequisite in learning_plan(skill)["prerequisites"]:
            if prerequisite in skills:
                visit(prerequisite)
        ordered.append(skill)

    for skill in skills:
        visit(skill)
    return ordered


def build_roadmap(missing_skills, matched_skills, skill_demand, hours_per_week=DEFAULT_HOURS_PER_WEEK):
    """
    missing_skills : skills to learn, by decreasing demand
    skill_demand   : [{"skill", "offers", "total", "share", "rank"}] by decreasing demand
    Returns a list of steps with their weeks (consecutive, one skill at a time).
    """
    if hours_per_week <= 0:
        raise ValueError("hours_per_week must be positive.")

    demand = {row["skill"]: row for row in skill_demand}
    steps, spent = [], 0
    for number, skill in enumerate(order_by_prerequisites(missing_skills), start=1):
        plan = learning_plan(skill)
        row = demand[skill]
        start = spent // hours_per_week + 1
        spent += plan["hours"]
        steps.append({
            "step": number,
            "skill": skill,
            "priority": priority_label(row["rank"]),
            "offers": row["offers"],
            "total": row["total"],
            "share": row["share"],
            "hours": plan["hours"],
            "start_week": int(start),
            "end_week": math.ceil(spent / hours_per_week),
            # neither declared by the student nor planned in the roadmap
            "check_first": [p for p in plan["prerequisites"]
                            if p not in missing_skills and p not in matched_skills],
            "action": plan["action"],
            "project": plan["project"],
        })
    return steps


def format_roadmap(steps):
    """Readable text version of the roadmap."""
    lines = []
    for step in steps:
        weeks = (f"Week {step['start_week']}" if step["start_week"] == step["end_week"]
                 else f"Weeks {step['start_week']}-{step['end_week']}")
        lines.append(f"{step['step']}. {step['skill']} | {weeks} | about {step['hours']} h")
        if step["check_first"]:
            lines.append(f"   Check first: {', '.join(step['check_first'])}")
        lines.append(f"   Project: {step['project']}")
    return "\n".join(lines)
