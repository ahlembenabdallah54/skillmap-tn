"""
SKILLMAP TN - Agent Integration Layer

Exposes the validated functions of Members 1, 2, 3 and 4 to the LangGraph workflow.

Real implementations are used by default. Set SKILLMAP_MOCK=1 to use the mock
tools instead (independent tests of the workflow only).
"""

import csv
import logging
import os
from collections import Counter

from src.analysis import (
    analyze_market as real_analyze_market,
    calculate_skill_gap as real_calculate_skill_gap,
)
from src.data_engineering.collector import (
    PROCESSED_FILE,
    get_job_data as real_get_job_data,
)
from src.machine_learning.classifier import (
    ModelNotFoundError,
    classify_jobs as ml_classify_jobs,
)
from src.machine_learning.config import ANNOTATED_DIR
from src.nlp.skill_extractor import extract_job_skills as nlp_extract_job_skills
from src.nlp.skill_normalizer import normalize_skill, normalize_skills, skill_category

from src.agents.mock_tools import (
    get_job_data as mock_get_job_data,
    extract_job_skills as mock_extract_job_skills,
    classify_jobs as mock_classify_jobs,
    analyze_market as mock_analyze_market,
    calculate_skill_gap as mock_calculate_skill_gap
)

from src.agents.validation import (
    validate_jobs,
    validate_extracted_skills,
    validate_job_categories,
    validate_market_analysis,
    validate_skill_gap
)


logger = logging.getLogger(__name__)

# Where the analyzed offers come from. Always shown to the user.
DATA_SOURCES = {
    "database": "Job offers collected by the Data Engineering module (SQLite database).",
    "csv": "Job offers exported by the Data Engineering module (cleaned CSV file).",
    "combined": "Real offers merged from the labelled sample and two exports of the team. Part of the sample "
                "was selected on purpose to train the classifier, so the percentages do not represent the "
                "whole market.",
    "sample": "Labelled sample of real offers stored in Git. Part of it was selected on purpose to "
              "train the classifier, so the percentages do not represent the whole market.",
    "mock": "MOCK DATA for development only. These are not real job offers.",
}

COMBINED_FILE = PROCESSED_FILE.with_name("combined_jobs.csv")
CSV_FILES = (PROCESSED_FILE, PROCESSED_FILE.with_name("classified_jobs.csv"), COMBINED_FILE)
SAMPLE_FILES = (ANNOTATED_DIR / "labels.csv", ANNOTATED_DIR / "test_labels.csv")

# Too broad to be a learning goal ("Intelligence artificielle", "Data Science"...)
GENERIC_SKILL_CATEGORY = "Concept général"
TOP_SKILLS = 12


class NoJobDataError(RuntimeError):
    """No job offers are available on this machine."""


def use_mock():
    return os.getenv("SKILLMAP_MOCK") == "1"


def _read_csv(path):
    if not path.exists():
        return []
    with open(path, newline="", encoding="utf-8-sig") as file:
        return [{field: row.get(field) or "" for field in ("job_id", "title", "description")}
                for row in csv.DictReader(file)]


def _load_real_jobs():
    """First non-empty source: database, exported CSV files, merged file, labelled sample."""
    try:
        jobs, source = real_get_job_data(), "database"
    except FileNotFoundError:
        jobs, source = [], ""
    for path in CSV_FILES:
        if not jobs:
            jobs, source = _read_csv(path), "combined" if path.name == COMBINED_FILE.name else "csv"
    if not jobs:
        jobs, source = [job for path in SAMPLE_FILES for job in _read_csv(path)], "sample"

    complete = {job["job_id"]: {**job, "origin": source} for job in jobs
                if all(job[field].strip() for field in ("job_id", "title", "description"))}
    if len(complete) < len(jobs):
        logger.warning("%d duplicate or incomplete offers ignored.", len(jobs) - len(complete))
    if not complete:
        raise NoJobDataError(
            "No job offers found. Run: python -m src.data_engineering.monitor collect")
    return list(complete.values())


def get_job_data():
    """Member 1: Retrieve and validate job offers."""

    jobs = mock_get_job_data() if use_mock() else _load_real_jobs()
    validate_jobs(jobs)

    return jobs


def get_data_source(jobs):
    """Key of DATA_SOURCES describing where `jobs` come from."""
    return jobs[0].get("origin", "mock") if jobs else "mock"


def extract_job_skills(jobs):
    """Member 2: Number of offers mentioning each skill (counted once per offer)."""

    validate_jobs(jobs)

    if use_mock():
        skills = mock_extract_job_skills(jobs)
    else:
        counter = Counter()
        for job in jobs:
            counter.update(set(nlp_extract_job_skills(job["title"], job["description"])["skills"]))
        skills = {skill: count for skill, count in counter.items()
                  if skill_category(skill) != GENERIC_SKILL_CATEGORY}
    validate_extracted_skills(skills)

    return skills


def classify_jobs(jobs):
    """Member 3: Classify and validate job categories.

    The model file is not versioned in Git. If it is missing, the mock classifier
    is used only in mock mode; real offers never get invented categories.
    """

    validate_jobs(jobs)

    try:
        categories = ml_classify_jobs(jobs)
    except ModelNotFoundError:
        if not use_mock() or os.getenv("SKILLMAP_STRICT_ML") == "1":
            raise
        logger.warning(
            "ML model not found: using the MOCK classifier. "
            "Run: python -m src.machine_learning.train --model linear_svm --with-test"
        )
        categories = mock_classify_jobs(jobs)

    validate_job_categories(categories)

    return categories


def analyze_market(skills, total_jobs=None):
    """Member 4: Analyze and validate market demand.

    total_jobs: number of analyzed offers (denominator of the demand).
    """

    validate_extracted_skills(skills)

    if use_mock():
        analysis = mock_analyze_market(skills)
    else:
        analysis = real_analyze_market(skills, total_jobs=total_jobs, top_n=TOP_SKILLS)

    total = analysis["total_jobs"]
    analysis["skill_demand"] = [
        {"skill": skill, "offers": skills.get(skill, 0), "total": total,
         "share": round(skills.get(skill, 0) / total, 4) if total else 0.0}
        for skill in analysis["most_demanded_skills"]
    ]
    # Skills requested by the same number of offers share the same rank
    for row in analysis["skill_demand"]:
        row["rank"] = 1 + sum(other["offers"] > row["offers"] for other in analysis["skill_demand"])
    validate_market_analysis(analysis)

    return analysis


def calculate_skill_gap(student_skills, demanded_skills):
    """Member 4: Calculate and validate the student's skill gap.

    Skills are compared with the taxonomy of Member 2, the one used to extract them.
    """

    if use_mock():
        gap = mock_calculate_skill_gap(student_skills, demanded_skills)
        gap["matched_skills"] = [skill for skill in student_skills if skill in demanded_skills]
    else:
        gap = real_calculate_skill_gap(
            normalize_skills(student_skills, keep_unknown=True),
            demanded_skills,
            canonique=lambda name: normalize_skill(name) or name,
        )

    validate_skill_gap(gap)

    return gap
