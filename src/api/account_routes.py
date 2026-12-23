"""SKILLMAP TN - Routes of the student space, of the faculty and of the administration."""

import json
import secrets
import time
from collections import defaultdict, deque
from threading import Lock
from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, HTTPException, Response
from pydantic import BaseModel, Field, StringConstraints

from src.agents import agent_tools
from src.api import accounts
from src.machine_learning.classifier import ModelNotFoundError, load_model
from src.machine_learning.config import REPORT_DIR
from src.nlp.skill_normalizer import normalize_skill

COOKIE = "skillmap_session"
MAX_FAILURES = 5
FAILURE_WINDOW = 300                                 # seconds

router = APIRouter(prefix="/api")

Username = Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^[A-Za-z0-9._-]{3,30}$")]
Password = Annotated[str, StringConstraints(min_length=8, max_length=128)]
AnyPassword = Annotated[str, StringConstraints(max_length=128)]


class NewAccount(BaseModel):
    username: Username
    password: Password


class Credentials(BaseModel):
    username: Annotated[str, StringConstraints(strip_whitespace=True, max_length=30)]
    password: AnyPassword
    remember: bool = True


class PasswordChange(BaseModel):
    current: AnyPassword
    new: Password


class PasswordConfirmation(BaseModel):
    password: AnyPassword


class Learned(BaseModel):
    skills: list[Annotated[str, StringConstraints(max_length=60)]] = Field(max_length=200)


class NewFaculty(BaseModel):
    username: Username


class ActiveState(BaseModel):
    active: bool


# ------------------------------------------------------------------ who is asking
SessionCookie = Annotated[str | None, Cookie(alias=COOKIE)]


def optional_user(session: SessionCookie = None):
    return accounts.user_of_session(session) if session else None


def signed_in(user: Annotated[dict | None, Depends(optional_user)]):
    """Any signed-in user, even one who must still choose a new password."""
    if user is None:
        # The header tells the pages that no session is open: a wrong password is also a 401
        raise HTTPException(401, "Log in to continue.", headers={"X-Session": "none"})
    return user


def current_user(user: Annotated[dict, Depends(signed_in)]):
    if user["must_change"]:
        raise HTTPException(403, "Choose a new password first.")
    return user


def only(*roles, message):
    """Guard of a route: 401 without a session, 403 when the role of the user is not in `roles`."""
    def check(user: Annotated[dict, Depends(current_user)]):
        if user["role"] not in roles:
            raise HTTPException(403, message)
        return user
    return check


SignedIn = Annotated[dict, Depends(signed_in)]
User = Annotated[dict, Depends(current_user)]
Student = Annotated[dict, Depends(only("student", message="Routes are saved in student accounts."))]
# The administrators can try the agents, as before. The faculty has its own page.
Scanning = Annotated[dict, Depends(only("student", "admin", message="Skill Scanner is for students."))]
Faculty = Annotated[dict, Depends(only("faculty", message="This page is for faculty members."))]
Admin = Annotated[dict, Depends(only("admin", message="This page is for administrators."))]


# ------------------------------------------------------------------ repeated wrong passwords
_failures: dict = defaultdict(deque)
_lock = Lock()


def _check_attempts(username):
    with _lock:
        recent = _failures[username.lower()]
        while recent and recent[0] < time.monotonic() - FAILURE_WINDOW:
            recent.popleft()
        if len(recent) >= MAX_FAILURES:
            raise HTTPException(429, "Too many wrong passwords. Wait five minutes, then try again.")


def _verify(username, password, message):
    _check_attempts(username)
    user_id = accounts.verify(username, password)
    with _lock:
        if user_id is None:
            _failures[username.lower()].append(time.monotonic())
        else:
            _failures.pop(username.lower(), None)
    if user_id is None:
        raise HTTPException(401, message)
    return user_id


def _start_session(response, user_id, remember=True):
    # Not readable by scripts, and never sent by another website.
    # Add secure=True if the application is ever served over https.
    response.set_cookie(COOKIE, accounts.open_session(user_id, remember),
                        max_age=accounts.SESSION_SECONDS if remember else None,
                        httponly=True, samesite="strict")


def _describe(user):
    """Profile: the skills declared for the last route and those marked as learned."""
    skills = []
    if not user["must_change"]:
        routes = accounts.routes_of(user["id"])
        skills = [*(routes[0]["declared"] if routes else []), *(s for r in routes for s in r["learned"])]
    return {"username": user["username"], "role": user["role"], "must_change": bool(user["must_change"]),
            "skills": list(dict.fromkeys(skills))}


# ------------------------------------------------------------------ account
@router.post("/account", status_code=201)
def create_account(account: NewAccount, response: Response):
    if account.username.lower() in account.password.lower():
        raise HTTPException(422, "The password must not contain your username.")
    try:
        user_id = accounts.create_user(account.username, account.password)
    except accounts.AccountError as error:
        raise HTTPException(409, str(error)) from None
    _start_session(response, user_id)
    return {"username": account.username, "role": "student", "must_change": False, "skills": []}


@router.post("/session")
def log_in(credentials: Credentials, response: Response):
    user_id = _verify(credentials.username, credentials.password, "Wrong username or password.")
    _start_session(response, user_id, credentials.remember)
    return _describe(next(user for user in accounts.list_users() if user["id"] == user_id))


@router.delete("/session", status_code=204)
def log_out(response: Response, session: SessionCookie = None):
    if session:
        accounts.close_session(session)
    response.delete_cookie(COOKIE, httponly=True, samesite="strict")


@router.get("/me")
def me(user: Annotated[dict | None, Depends(optional_user)]):
    return _describe(user) if user else None


@router.put("/me/password")
def change_password(change: PasswordChange, user: SignedIn, response: Response, session: SessionCookie = None):
    _verify(user["username"], change.current, "The current password is wrong.")
    if change.new == change.current or user["username"].lower() in change.new.lower():
        raise HTTPException(422, "Choose a different password that does not contain your username.")
    remember = accounts.is_remembered(session)
    accounts.set_password(user["id"], change.new)
    _start_session(response, user["id"], remember)
    return _describe({**user, "must_change": 0})


@router.post("/me/delete", status_code=204)
def delete_account(confirmation: PasswordConfirmation, user: User, response: Response):
    if user["role"] == "admin":
        raise HTTPException(403, "An administrator account cannot be deleted here.")
    _verify(user["username"], confirmation.password, "The password is wrong.")
    accounts.delete_user(user["id"])
    response.delete_cookie(COOKIE, httponly=True, samesite="strict")


# ------------------------------------------------------------------ saved routes
@router.get("/me/routes")
def my_routes(user: Student):
    return accounts.routes_of(user["id"])


@router.put("/me/routes/{route_id}/learned")
def mark_learned(route_id: int, learned: Learned, user: Student):
    route = accounts.set_learned(user["id"], route_id, learned.skills)
    if route is None:
        raise HTTPException(404, "This route does not exist.")
    return route


@router.delete("/me/routes/{route_id}", status_code=204)
def remove_route(route_id: int, user: Student):
    if not accounts.delete_route(user["id"], route_id):
        raise HTTPException(404, "This route does not exist.")


# ------------------------------------------------------------------ faculty
@router.get("/faculty")
def faculty(member: Faculty):
    """Skills taught by this member and totals of the students. No student data."""
    return {"taught": accounts.courses_of(member["id"]), "group": accounts.group_figures()}


@router.put("/faculty/taught")
def set_taught(taught: Learned, member: Faculty):
    known = [normalize_skill(skill) for skill in taught.skills]
    accounts.set_courses(member["id"], list(dict.fromkeys(skill for skill in known if skill)))
    return {"taught": accounts.courses_of(member["id"])}


# ------------------------------------------------------------------ administration
def _journal(limit=10):
    if not agent_tools.JOURNAL.exists():
        return []
    with open(agent_tools.JOURNAL, encoding="utf-8") as file:
        lines = deque(file, maxlen=limit)
    entries = []
    for line in reversed(lines):
        try:
            entry = json.loads(line)
            entries.append({key: entry[key] for key in ("at", "agent", "tool", "status", "ms")})
        except (ValueError, KeyError, TypeError):
            continue                                  # incomplete line
    return entries


@router.get("/admin/overview")
def overview(admin: Admin):
    """Group figures, state of the model and last tool calls. No student data."""
    try:
        meta = load_model()[1]
        model = {"name": meta.get("model"), "offers": meta.get("n_samples"), "trained_at": meta.get("trained_at")}
    except ModelNotFoundError:
        model = None
    report = REPORT_DIR / "holdout_summary.json"
    evaluation = None
    if report.exists():
        summary = json.loads(report.read_text(encoding="utf-8"))
        evaluation = {"accuracy": summary["test_accuracy"], "macro_f1": summary["test_macro_f1"],
                      "offers": summary["n_test"], "model": summary["chosen_model"]}
    return {"group": accounts.group_figures(), "model": model, "evaluation": evaluation, "journal": _journal()}


@router.get("/admin/users")
def users(admin: Admin):
    return accounts.list_users()


@router.post("/admin/faculty", status_code=201)
def add_faculty(member: NewFaculty, admin: Admin):
    """Faculty account with a temporary password, shown once. Nobody can register as faculty."""
    temporary = secrets.token_urlsafe(9)
    try:
        accounts.create_user(member.username, temporary, role="faculty", temporary=True)
    except accounts.AccountError as error:
        raise HTTPException(409, str(error)) from None
    return {"temporary_password": temporary}


def _other_account(user_id, admin):
    if user_id == admin["id"]:
        raise HTTPException(422, "You cannot do this to your own account.")


@router.put("/admin/users/{user_id}/active")
def change_state(user_id: int, state: ActiveState, admin: Admin):
    _other_account(user_id, admin)
    if not accounts.set_active(user_id, state.active):
        raise HTTPException(404, "This account does not exist.")
    return accounts.list_users()


@router.post("/admin/users/{user_id}/password")
def reset_password(user_id: int, admin: Admin):
    """Temporary password, shown once. The user must replace it at the next login."""
    _other_account(user_id, admin)
    if all(user["id"] != user_id for user in accounts.list_users()):
        raise HTTPException(404, "This account does not exist.")
    temporary = secrets.token_urlsafe(9)
    accounts.set_password(user_id, temporary, temporary=True)
    return {"temporary_password": temporary}
