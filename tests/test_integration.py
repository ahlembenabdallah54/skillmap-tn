"""Real integration of Members 1 to 4 in the agent (no mock tools, no network)."""
import csv

import joblib
import pytest

from src.agents import tools
from src.agents.graph import run_analysis
from src.agents.learning_catalog import CATALOG
from src.agents.roadmap import build_roadmap, order_by_prerequisites
from src.agents.roles import MIN_FOCUSED_OFFERS, NOT_IDENTIFIED, ROLES, identify_role, select_offers
from src.agents.validation import ALLOWED_CATEGORIES
from src.machine_learning import classifier
from src.machine_learning.classifier import ModelNotFoundError
from src.machine_learning.config import LABELS_FILE
from src.machine_learning.train import build_pipeline, load_labeled, make_text
from src.nlp.skill_normalizer import load_taxonomy


@pytest.fixture
def real(monkeypatch, tmp_path):
    """Real tools, with the labelled sample as the only data source and a freshly trained model."""
    monkeypatch.delenv("SKILLMAP_MOCK")

    def no_database():
        raise FileNotFoundError

    monkeypatch.setattr(tools, "real_get_job_data", no_database)
    monkeypatch.setattr(tools, "CSV_FILES", ())
    data = load_labeled(LABELS_FILE)
    path = tmp_path / "model.joblib"
    joblib.dump({"pipeline": build_pipeline("linear_svm").fit(make_text(data), data["category"])}, path)
    monkeypatch.setattr(tools, "ml_classify_jobs", lambda jobs: classifier.classify_jobs(jobs, model_path=path))


def _job(job_id="1", title="Data Analyst", description="SQL"):
    return {"job_id": job_id, "title": title, "description": description}


# ------------------------------------------------------------------ complete workflow
@pytest.mark.parametrize("role", sorted(ROLES))
def test_every_role_produces_a_consistent_result(real, role):
    result = run_analysis(["python"], target_role=role)
    demanded = result["market_analysis"]["most_demanded_skills"]
    gap = result["skill_gap"]

    assert result["data_source"] == "sample"
    assert result["scope"]["category"] == ROLES[role][0]
    assert sorted(gap["missing_skills"] + gap["matched_skills"]) == sorted(demanded)
    assert {s["skill"] for s in result["roadmap"]} == set(gap["missing_skills"])
    assert result["market_analysis"]["total_jobs"] == len(result["target_jobs"])


def test_results_depend_on_the_role(real):
    analyst = run_analysis([], target_role="Data Analyst")["market_analysis"]
    scientist = run_analysis([], target_role="Data Scientist")["market_analysis"]
    assert analyst["most_demanded_skills"] != scientist["most_demanded_skills"]


def test_missing_model_is_not_replaced_by_mock(real, monkeypatch):
    def absent(jobs):
        raise ModelNotFoundError("absent")
    monkeypatch.setattr(tools, "ml_classify_jobs", absent)
    with pytest.raises(ModelNotFoundError):
        run_analysis(["Python"], target_role="Data Analyst")


def test_no_matching_offer_is_reported(real, monkeypatch):
    monkeypatch.setattr(tools, "real_get_job_data", lambda: [_job()])
    monkeypatch.setattr(tools, "ml_classify_jobs", lambda jobs: [{"job_id": "1", "category": "Non-IT"}])
    result = run_analysis([], target_role="Data Analyst")
    assert "Not enough data" in result["final_response"] and result["roadmap"] == []


# ------------------------------------------------------------------ data sources
def test_database_is_used_first(real, monkeypatch):
    monkeypatch.setattr(tools, "real_get_job_data", lambda: [_job(), _job("2", description=" ")])
    jobs = tools.get_job_data()
    assert [j["job_id"] for j in jobs] == ["1"]            # incomplete offer ignored
    assert tools.get_data_source(jobs) == "database"


@pytest.mark.parametrize("name, source", [("cleaned_jobs.csv", "csv"), ("combined_jobs.csv", "combined")])
def test_empty_database_falls_back_to_csv(real, monkeypatch, tmp_path, name, source):
    path = tmp_path / name
    with open(path, "w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, ["job_id", "title", "description"])
        writer.writeheader()
        writer.writerow(_job())
    monkeypatch.setattr(tools, "real_get_job_data", lambda: [])
    monkeypatch.setattr(tools, "CSV_FILES", (path,))
    assert tools.get_data_source(tools.get_job_data()) == source


def test_no_data_raises(real, monkeypatch):
    monkeypatch.setattr(tools, "SAMPLE_FILES", ())
    with pytest.raises(tools.NoJobDataError):
        tools.get_job_data()


# ------------------------------------------------------------------ skills
def test_related_skills_are_not_confused(real):
    gap = tools.calculate_skill_gap(["Symfony", "powerbi"], ["Laravel", "Power BI"])
    assert gap == {"missing_skills": ["Laravel"], "matched_skills": ["Power BI"]}


def test_skill_counts_once_per_offer_and_ignores_generic_terms(real):
    jobs = [_job(description="SQL, SQL et intelligence artificielle"), _job("2", description="SQL")]
    assert tools.extract_job_skills(jobs) == {"SQL": 2}


def test_equal_demand_gives_equal_rank(real):
    rows = tools.analyze_market({"Python": 5, "SQL": 3, "Docker": 3, "Git": 1}, total_jobs=10)["skill_demand"]
    assert [(r["skill"], r["rank"]) for r in rows] == [("Python", 1), ("Docker", 2), ("SQL", 2), ("Git", 4)]
    assert rows[0]["share"] == 0.5


# ------------------------------------------------------------------ roles
@pytest.mark.parametrize("text, role", [
    ("I want to become a Data Scientist", "Data Scientist"),
    ("je veux devenir développeur mobile", "Mobile Developer"),
    ("Je veux être développeur", "Software Developer"),
    ("DevOps", "DevOps / Cloud Engineer"),
    ("I want to become a doctor", NOT_IDENTIFIED),
    ("riot police", NOT_IDENTIFIED),
])
def test_identify_role(text, role):
    assert identify_role(text) == role


def test_roles_use_known_categories():
    assert {category for category, _, _ in ROLES.values()} <= ALLOWED_CATEGORIES


def test_too_few_focused_offers_is_explained():
    jobs = [_job(str(i), "Reporting" if i < MIN_FOCUSED_OFFERS - 1 else "Autre") for i in range(40)]
    categories = [{"job_id": j["job_id"], "category": "Data & BI"} for j in jobs]
    offers, scope = select_offers("Data Analyst", jobs, categories)
    assert len(offers) == 40 and not scope["focused"] and "too few" in scope["note"]


# ------------------------------------------------------------------ roadmap
def test_catalog_uses_taxonomy_names():
    names = {s["name"] for s in load_taxonomy()["skills"]}
    assert set(CATALOG) <= names
    assert {p for _, prerequisites, _, _ in CATALOG.values() for p in prerequisites} <= set(CATALOG)


def test_catalog_prerequisites_have_no_cycle():
    order = order_by_prerequisites(list(CATALOG))
    assert all(order.index(p) < order.index(s) for s, entry in CATALOG.items() for p in entry[1])


def test_roadmap_order_and_weeks():
    demand = [{"skill": s, "offers": n, "total": 10, "share": n / 10, "rank": i}
              for i, (s, n) in enumerate([("Docker", 5), ("SQL", 3), ("Linux", 2)], start=1)]
    steps = build_roadmap(["Docker", "SQL", "Linux"], [], demand, hours_per_week=10)
    assert [s["skill"] for s in steps] == ["Linux", "Docker", "SQL"]        # prerequisite first
    assert [(s["start_week"], s["end_week"]) for s in steps] == [(1, 3), (4, 5), (6, 8)]


def test_roadmap_reports_undeclared_prerequisite():
    demand = [{"skill": "Docker", "offers": 5, "total": 10, "share": 0.5, "rank": 1}]
    assert build_roadmap(["Docker"], [], demand)[0]["check_first"] == ["Linux"]
    assert build_roadmap(["Docker"], ["Linux"], demand)[0]["check_first"] == []
