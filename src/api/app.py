"""
SKILLMAP TN - Web API

Thin layer between the React front end (web/) and the existing Python modules.
It contains no calculation: every route calls a function of src/agents or src/nlp.
"""

import json
import logging
import time
import uuid
from collections import Counter, OrderedDict, defaultdict, deque
from functools import lru_cache
from pathlib import Path
from threading import Lock
from typing import Annotated, Literal

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from pydantic import BaseModel, Field, StringConstraints

from src.agents import conversation, llm, tools
from src.agents.graph import run_analysis, skillmap_graph
from src.agents.learning_catalog import CATALOG
from src.agents.nodes import LIMITS, plan_for
from src.agents.roles import ROLES, select_offers, supported_roles
from src.api import accounts
from src.api.account_routes import Scanning, Student, router as account_router
from src.api.overview import PERIODS, overview
from src.machine_learning.classifier import ModelNotFoundError
from src.machine_learning.config import IT_CATEGORIES
from src.nlp.skill_normalizer import load_taxonomy, normalize_skill

logger = logging.getLogger(__name__)
STATIC = Path(__file__).with_name("static")          # front end built by `npm run build`
MAX_ANALYSES = 50
MAX_MESSAGES = 20                                    # messages to Mappy, per student and per minute

app = FastAPI(title="SKILLMAP TN")
# Refuse requests that reach the server under another name
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "testserver"])
app.include_router(account_router)


@app.middleware("http")
async def keep_answers_private(request: Request, call_next):
    """The browser must not show a private answer again after the logout."""
    response = await call_next(request)
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


# Last analyses, in memory only. A route is written to disk only when a signed-in student approves it
_analyses: OrderedDict = OrderedDict()
_lock = Lock()

SkillName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]


class UserRequest(BaseModel):
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]


class Profile(BaseModel):
    role: str
    skills: list[SkillName] = Field(default=[], max_length=80)
    hours_per_week: int = Field(default=8, ge=1, le=60)


class Draft(BaseModel):
    """Profile being built in the conversation."""
    role: str | None = Field(default=None, max_length=60)
    known: list[SkillName] = Field(default=[], max_length=80)
    learn: list[SkillName] = Field(default=[], max_length=80)
    hours: int | None = Field(default=None, ge=1, le=60)
    beginner: bool = False


class Message(BaseModel):
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
    profile: Draft = Draft()
    asked: Literal["role", "skills", "hours"] | None = None


class PlanChoice(BaseModel):
    kept: list[SkillName] = Field(max_length=80)
    approved: bool = False


# ------------------------------------------------------------------ errors
@app.exception_handler(ModelNotFoundError)
def model_missing(request: Request, error: ModelNotFoundError):
    return JSONResponse(status_code=503, content={"detail": (
        "The job classifier is not trained on this computer yet. Stop the server, run "
        "\"python -m src.machine_learning.train --model linear_svm --with-test\", then start it again.")})


@app.exception_handler(tools.NoJobDataError)
def data_missing(request: Request, error: tools.NoJobDataError):
    return JSONResponse(status_code=503, content={"detail": str(error)})


# ------------------------------------------------------------------ routes
@app.get("/api/options")
def options():
    """Values of the form."""
    return {
        "roles": supported_roles(),
        "skills": sorted((s["name"] for s in load_taxonomy()["skills"]), key=str.casefold),
        "categories": IT_CATEGORIES,
        "skill_types": {s["name"]: s["category"] for s in load_taxonomy()["skills"]},   # choice of the island
        "skill_notes": {name: entry[2] for name, entry in CATALOG.items()},             # what a skill consists of
        "llm": llm.is_configured(),
    }


@app.post("/api/understand")
def understand(request: UserRequest, user: Scanning):
    """Role and skills found in a sentence. The student confirms them in the form. May call the LLM."""
    found = llm.understand_request(request.text)
    return {"role": found["target_role"] if found["target_role"] in ROLES else None, "skills": found["skills"]}


# ------------------------------------------------------------------ conversation with Mappy
_messages: dict = defaultdict(deque)


@app.get("/api/coach")
def coach(user: Scanning):
    """Which service reads the messages. The key is never sent."""
    return {"llm": llm.is_configured(), "service": llm.service()}


@app.post("/api/coach")
def talk(message: Message, user: Scanning):
    """One message to Mappy: what he understood, the updated profile and the next question. Nothing is stored."""
    with _lock:
        recent = _messages[user["id"]]
        while recent and recent[0] < time.monotonic() - 60:
            recent.popleft()
        if len(recent) >= MAX_MESSAGES:
            raise HTTPException(429, "That is a lot of messages. Wait a minute, then send it again.")
        recent.append(time.monotonic())
    return conversation.turn(message.text, message.profile.model_dump(), message.asked, _network()["roles"])


# ------------------------------------------------------------------ analyses
def _store(result, owner):
    key = uuid.uuid4().hex
    with _lock:
        _analyses[key] = (owner, result)
        while len(_analyses) > MAX_ANALYSES:
            _analyses.popitem(last=False)
    return key


def _analysis_of(key, user):
    """Analysis of this user. The one of somebody else is answered as if it did not exist."""
    with _lock:
        owner, result = _analyses.get(key, (None, None))
    if result is None or owner != user["id"]:
        raise HTTPException(404, "This analysis is no longer available. Build your route again.")
    return result


@app.post("/api/analyses")
def analyze(profile: Profile, user: Scanning):
    """Run the agents for a profile."""
    if profile.role not in ROLES:
        raise HTTPException(422, "Choose one of the supported roles.")
    return _answer(run_analysis(profile.skills, target_role=profile.role, hours_per_week=profile.hours_per_week), profile, user)


# Steps of the workflow (src/agents/graph.py) that are worth showing, in their order
STEPS = ["retrieve_jobs", "classify_jobs", "analyze_market", "calculate_gap", "build_roadmap", "assemble_response"]


@app.post("/api/analyses/stream")
def analyze_with_steps(profile: Profile, user: Scanning):
    """Same analysis, one JSON line for each finished step, then the result: nothing is slowed down or estimated."""
    if profile.role not in ROLES:
        raise HTTPException(422, "Choose one of the supported roles.")

    def lines():
        state = {"user_query": "", "target_role": profile.role, "student_skills": list(profile.skills), "hours_per_week": profile.hours_per_week}
        try:
            for path, mode, data in skillmap_graph.stream(state, stream_mode=["updates", "values"], subgraphs=True):
                if mode == "values" and not path:
                    state = data
                elif mode == "updates":
                    for step in data:
                        if step in STEPS:
                            yield json.dumps({"step": step}) + "\n"
            yield json.dumps({"result": _answer(state, profile, user)}, ensure_ascii=False) + "\n"
        except HTTPException as error:
            yield json.dumps({"error": error.detail}) + "\n"
        except (ModelNotFoundError, tools.NoJobDataError) as error:
            handler = model_missing if isinstance(error, ModelNotFoundError) else data_missing
            yield json.dumps({"error": json.loads(handler(None, error).body)["detail"]}) + "\n"
        except Exception:                                # the answer has begun: the page must still learn about it
            logger.exception("Analysis stopped")
            yield json.dumps({"error": "The analysis stopped before the end. Try again."}) + "\n"

    return StreamingResponse(lines(), media_type="application/x-ndjson")


def _answer(result, profile, user):
    """What the pages show of an analysis."""
    if "skill_gap" not in result:
        raise HTTPException(404, result["final_response"])
    return {
        "id": _store(result, user["id"]),
        "role": result["target_role"],
        "hours_per_week": profile.hours_per_week,
        "source": tools.DATA_SOURCES[result["data_source"]],
        "scope": result["scope"],
        "total_offers": result["market_analysis"]["total_jobs"],
        "demand": result["market_analysis"]["skill_demand"],
        "matched": result["skill_gap"]["matched_skills"],
        "missing": result["skill_gap"]["missing_skills"],
        "unknown": [skill for skill in profile.skills if normalize_skill(skill) is None],
        "explanation": result["explanation"],
        "explanation_source": result["explanation_source"],
        "roadmap": result["roadmap"],
        "report": result["final_response"],
        "trace": [{key: entry[key] for key in ("agent", "tool", "status", "ms")} for entry in result["trace"]],
        "limits": LIMITS,
    }


@app.post("/api/analyses/{key}/plan")
def plan(key: str, choice: PlanChoice, user: Scanning):
    """Plan limited to the skills kept by the student, as a proposal or approved."""
    result = _analysis_of(key, user)
    updated = plan_for(result, choice.kept, approved=choice.approved)
    return {"roadmap": updated["roadmap"], "report": updated["final_response"], "approved": choice.approved}


@app.post("/api/analyses/{key}/save", status_code=201)
def save(key: str, choice: PlanChoice, user: Student):
    """Keep an approved route in the space of the student."""
    result = _analysis_of(key, user)
    roadmap = plan_for(result, choice.kept, approved=True)["roadmap"]
    if not choice.approved or not roadmap:
        raise HTTPException(422, "Approve a route with at least one skill before saving it.")
    try:
        route_id = accounts.save_route(
            user["id"], result["target_role"], result["scope"]["category"], result["hours_per_week"],
            result["market_analysis"]["total_jobs"], result["student_skills"], roadmap)
    except accounts.AccountError as error:
        raise HTTPException(409, str(error)) from None
    return {"id": route_id}


@lru_cache(maxsize=1)
def _classified_offers():
    jobs = tools.get_job_data()
    return jobs, [item["category"] for item in tools.classify_jobs(jobs)]


@lru_cache(maxsize=16)
def _market(category):
    jobs, categories = _classified_offers()
    kept = [category] if category else IT_CATEGORIES
    selected = [job for job, name in zip(jobs, categories) if name in kept]
    demand = []
    if selected:
        demand = tools.analyze_market(tools.extract_job_skills(selected), total_jobs=len(selected))["skill_demand"]
    return {
        "source": tools.DATA_SOURCES[tools.get_data_source(jobs)],
        "total_offers": len(jobs),
        "categories": [{"name": name, "offers": count} for name, count in Counter(categories).most_common()],
        "selected_offers": len(selected),
        "demand": demand,
    }


@app.get("/api/market")
def market(category: str = ""):
    """Aggregated indicators only. Kept in memory until the server restarts."""
    if category and category not in IT_CATEGORIES:
        raise HTTPException(422, "Unknown category.")
    return _market(category)


@lru_cache(maxsize=1)
def _network():
    jobs, categories = _classified_offers()
    labelled = [{"job_id": job["job_id"], "category": name} for job, name in zip(jobs, categories)]
    fields = [{"name": name, "offers": data["selected_offers"], "demand": data["demand"]}
              for name in IT_CATEGORIES for data in [_market(name)] if data["demand"]]

    # The hub is the skill found among the main skills of the most fields
    presence, offers = Counter(), Counter()
    for field in fields:
        for row in field["demand"]:
            presence[row["skill"]] += 1
            offers[row["skill"]] += row["offers"]
    hub = max(presence, key=lambda skill: (presence[skill], offers[skill]), default=None)

    roles = []
    for role in supported_roles():
        selected, scope = select_offers(role, jobs, labelled)
        demand = []
        if selected:
            demand = tools.analyze_market(tools.extract_job_skills(selected), total_jobs=len(selected))["skill_demand"]
        roles.append({"name": role, "field": scope["category"], "offers": len(selected),
                      "specific": not scope["note"], "skills": [row["skill"] for row in demand[:3]], "demand": demand})
    return {"total_offers": len(jobs), "hub": hub, "hub_fields": presence[hub] if hub else 0,
            "fields": fields, "roles": roles}


@app.get("/api/network")
def network():
    """Skill map: one line per job field, and the roles they lead to."""
    return _network()


@app.get("/api/overview")
def market_overview(period: str = "all"):
    """Offers, skills and companies over a period."""
    if period not in PERIODS:
        raise HTTPException(422, "Unknown period.")
    return overview(period)


@app.api_route("/api/{path:path}", methods=["GET", "POST"], include_in_schema=False)
def unknown_route(path: str):
    raise HTTPException(404, "Unknown address.")


if STATIC.is_dir():
    app.mount("/", StaticFiles(directory=STATIC, html=True), name="web")
