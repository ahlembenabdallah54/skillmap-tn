"""Web API: contract with the front end and error cases (mock tools, no network)."""
from datetime import date

import pytest
from fastapi.testclient import TestClient

from src.agents import tools
from src.api import app as api
from src.api import account_routes, accounts, overview
from src.machine_learning.classifier import ModelNotFoundError

client = TestClient(api.app)


@pytest.fixture(autouse=True)
def _student(monkeypatch, tmp_path):
    """The agents only work for a signed-in student."""
    monkeypatch.setattr(accounts, "DB_FILE", tmp_path / "accounts.db")
    account_routes._failures.clear()
    client.cookies.clear()
    assert client.post("/api/account", json={"username": "sami", "password": "correct horse 9"}).status_code == 201


@pytest.fixture(autouse=True)
def _fresh():
    api._analyses.clear()
    api._classified_offers.cache_clear()
    api._market.cache_clear()
    api._network.cache_clear()
    yield
    api._classified_offers.cache_clear()
    api._market.cache_clear()
    api._network.cache_clear()


def _analyze(**changes):
    return client.post("/api/analyses", json={"role": "Data Analyst", "skills": ["Python"], **changes})


def test_options():
    data = client.get("/api/options").json()
    assert "Data Analyst" in data["roles"] and "Python" in data["skills"] and data["llm"] is False
    assert set(data["skill_types"]) == set(data["skills"]) and data["skill_types"]["PyTorch"] == "ML & IA"
    assert "SQL" in data["skill_notes"]["SQL"]


def test_understand():
    found = client.post("/api/understand", json={"text": "I know Python and want to be a data analyst"}).json()
    assert found == {"role": "Data Analyst", "skills": ["Python"]}
    assert client.post("/api/understand", json={"text": "I want to become a doctor"}).json()["role"] is None


def test_analysis_then_approved_plan():
    result = _analyze().json()
    assert result["matched"] == ["Python"] and result["missing"] == ["SQL"]
    assert len(result["trace"]) == 5 and "proposal, to be approved" in result["report"]

    url = f"/api/analyses/{result['id']}/plan"
    assert "proposal, to be approved" in client.post(url, json={"kept": ["SQL"]}).json()["report"]
    approved = client.post(url, json={"kept": ["SQL"], "approved": True}).json()
    assert approved["roadmap"][0]["skill"] == "SQL" and "approved by the student" in approved["report"]
    assert client.post(url, json={"kept": []}).json()["roadmap"] == []


@pytest.mark.parametrize("changes", [
    {"role": "Astronaut"}, {"hours_per_week": 0}, {"hours_per_week": 61}, {"skills": ["x" * 61]}, {"skills": [""]}])
def test_invalid_profile_is_rejected(changes):
    assert _analyze(**changes).status_code == 422


def test_unknown_analysis_and_address():
    assert client.post("/api/analyses/absent/plan", json={"kept": []}).status_code == 404
    assert client.get("/api/absent").status_code == 404


def test_only_the_last_analyses_are_kept(monkeypatch):
    monkeypatch.setattr(api, "MAX_ANALYSES", 2)
    first = _analyze().json()["id"]
    _analyze(), _analyze()
    assert len(api._analyses) == 2 and first not in api._analyses


def test_market():
    data = client.get("/api/market", params={"category": "Data & BI"}).json()
    assert data["total_offers"] == 2 and data["demand"][0]["skill"] == "Python"
    assert client.get("/api/market", params={"category": "Astronomy"}).status_code == 422


def test_network():
    data = client.get("/api/network").json()
    assert data["total_offers"] == 2 and data["hub"] == "Python"
    assert {field["name"] for field in data["fields"]} <= set(api.IT_CATEGORIES)
    assert {role["name"] for role in data["roles"]} == set(api.ROLES)
    assert all([row["skill"] for row in role["demand"][:3]] == role["skills"] for role in data["roles"])


@pytest.mark.parametrize("error", [ModelNotFoundError("absent"), tools.NoJobDataError("No job offers found.")])
def test_missing_model_or_data_is_explained(monkeypatch, error):
    def fail():
        raise error
    monkeypatch.setattr(tools, "get_job_data", fail)
    response = _analyze()
    assert response.status_code == 503 and response.json()["detail"]


# ------------------------------------------------------------------ figures of the home page
OFFERS = [{"date": date(2026, 12, 20), "company": "a", "skills": {"SQL", "Python"}},
          {"date": date(2026, 11, 1), "company": "b", "skills": {"SQL"}},
          {"date": None, "company": None, "skills": {"Docker"}}]


def test_overview_counts_only_dated_offers_in_a_period(monkeypatch):
    monkeypatch.setattr(overview, "_offers", lambda: OFFERS)
    today = date(2026, 12, 23)
    everything = overview.overview("all", today)
    assert [everything[key] for key in ("offers", "skills", "companies", "with_date", "without_company")] == [3, 3, 2, 2, 1]
    assert [point["offers"] for point in everything["series"]] == [1, 2]            # running total
    week = overview.overview("7", today)
    assert [week[key] for key in ("offers", "skills", "companies", "total")] == [1, 2, 1, 3]
    assert overview.overview("7", date(2027, 6, 1))["series"] == []


def test_overview_address():
    overview._offers.cache_clear()
    answer = client.get("/api/overview").json()
    assert answer["offers"] == answer["total"] > 0 and answer["skills"] > 0
    assert client.get("/api/overview?period=12").status_code == 422
    overview._offers.cache_clear()


@pytest.mark.parametrize("text, name", [
    ("Le sujet : Le Groupe 3S propose un PFE.", "3s"), ("Le sujet : TELNET Holding, à Tunis, propose", "telnet holding"),
    ("Le sujet : Au sein de son équipe Réseaux, la société propose", None), ("Un stage à Tunis.", None)])
def test_company_name_is_read_or_left_out(text, name):
    assert overview.company_of(text) == name
