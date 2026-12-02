
"""
SKILLMAP TN - Agent Tools

Temporary tools for testing the LangGraph workflow.
These will later call the real functions developed
by Members 1, 2, 3 and 4.
"""


def get_job_data():
    """Temporary tool representing Member 1."""
    return [
        {
            "job_id": "001",
            "title": "Data Scientist",
            "description": "Python, SQL, Machine Learning"
        },
        {
            "job_id": "002",
            "title": "Data Analyst",
            "description": "Python, Power BI, SQL"
        }
    ]


def extract_job_skills(jobs):
    """Temporary tool representing Member 2."""
    return {
        "Python": 2,
        "SQL": 2,
        "Machine Learning": 1,
        "Power BI": 1
    }


def classify_jobs(jobs):
    """Temporary tool representing Member 3."""
    return [
        {"job_id": "001", "category": "Data & BI"},
        {"job_id": "002", "category": "Data & BI"}
    ]


def analyze_market(skills):
    """Temporary tool representing Member 4."""
    return {
        "most_demanded_skills": ["Python", "SQL"],
        "total_jobs": 2
    }


def calculate_skill_gap(student_skills, demanded_skills):
    """Temporary tool representing Member 4."""
    missing_skills = [
        skill for skill in demanded_skills
        if skill not in student_skills
    ]

    return {
        "missing_skills": missing_skills
    }
