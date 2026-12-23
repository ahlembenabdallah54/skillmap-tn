
# SKILLMAP TN - Integration Contracts

## Purpose

This document defines the expected interfaces between
the LangGraph workflow (Member 5) and the Python
implementations developed by Members 1, 2, 3 and 4.

`tools.py` connects the real implementations and validates every
input and output. Set `SKILLMAP_MOCK=1` to use the mock tools (tests only).

## Member 1 - Data Engineering

Function:
get_job_data()

Input:
No arguments.

Expected output:
A list of job dictionaries.

Required job fields:
- job_id: str
- title: str
- description: str

Example:
[
    {
        "job_id": "001",
        "title": "Data Scientist",
        "description": "Python, SQL, Machine Learning"
    }
]

## Member 2 - NLP & Skill Extraction

Function:
extract_job_skills(jobs)

Input:
A list of job dictionaries.

Expected output:
A dictionary mapping skill names to frequencies.

Example:
{
    "Python": 25,
    "SQL": 20,
    "Machine Learning": 15
}

Validation:
- Skill names must be strings.
- Frequencies must be non-negative integers.

## Member 3 - Machine Learning

Function:
classify_jobs(jobs)

Input:
A list of job dictionaries.

Expected output:
A list of classification dictionaries.

Required fields:
- job_id: str
- category: str

Allowed categories:
- Data & BI
- Software Development
- Systems & Networks
- Cloud / DevOps / Cybersecurity
- Embedded & IoT
- Non-IT

## Member 4 - Market Analysis

Function:
analyze_market(skills)

Input:
A skill-frequency dictionary.

Expected output:
A dictionary containing:
- most_demanded_skills: list[str]
- total_jobs: int, the number of analyzed offers (denominator of the demand)

The agent passes `total_jobs=len(target_jobs)` and adds `skill_demand`:
`[{"skill", "offers", "total", "share", "rank"}]`.

## Member 4 - Skill Gap Analysis

Function:
calculate_skill_gap(student_skills, demanded_skills)

Input:
- student_skills: list[str]
- demanded_skills: list[str]
- canonique (optional): function that normalizes skill names. The agent passes the
  taxonomy of Member 2 (`skill_normalizer`), the one used to extract the skills.

Expected output:
A dictionary containing:
- missing_skills: list[str]
- matched_skills: list[str]

## Integration Rules

1. Validate inputs and outputs before connecting functions.
2. Do not silently modify teammate implementations.
3. Keep mock implementations available for independent testing.
4. Do not replace mock tools until real implementations pass validation.
5. Preserve the existing LangGraph workflow during integration.
6. Never present mock data as real market statistics.
