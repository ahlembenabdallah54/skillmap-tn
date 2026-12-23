"""
SKILLMAP TN - Accounts, sessions and saved routes (SQLite)

Only what the application needs is stored: a username, a protected password and the
routes the student chose to save. No name, no email address.
Passwords are hashed with scrypt; sessions are stored as hashes too, so a copy of the
database gives access to no account.
"""

import hashlib
import hmac
import json
import os
import secrets
import sqlite3
import time
from collections import Counter
from contextlib import contextmanager
from datetime import datetime, timezone

from src.machine_learning.config import ROOT

DB_FILE = ROOT / "data" / "accounts.db"             # *.db files are ignored by Git
SESSION_SECONDS = 7 * 24 * 3600                     # "Remember me"
SHORT_SESSION_SECONDS = 12 * 3600                   # without it, and the cookie goes when the browser closes
MAX_ROUTES = 10
MIN_GROUP = 3                                       # no group figure below this number of students

USERS = """(
  id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE COLLATE NOCASE, password TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('student', 'faculty', 'admin')), active INTEGER NOT NULL DEFAULT 1,
  must_change INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)"""
SCHEMA = f"""
CREATE TABLE IF NOT EXISTS users{USERS};
CREATE TABLE IF NOT EXISTS sessions(
  token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires REAL NOT NULL);
CREATE TABLE IF NOT EXISTS routes(
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL, category TEXT NOT NULL, hours_per_week INTEGER NOT NULL, offers INTEGER NOT NULL,
  declared TEXT NOT NULL, roadmap TEXT NOT NULL, learned TEXT NOT NULL DEFAULT '[]', approved_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS courses(
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, skills TEXT NOT NULL);
"""


class AccountError(ValueError):
    """The request cannot be done; the message can be shown to the user."""


def _accept_faculty(connection):
    """Databases created before the faculty accounts refuse this role: copy their users to a new table."""
    def outdated():
        row = connection.execute("SELECT sql FROM sqlite_master WHERE name = 'users'").fetchone()
        return row is not None and "'faculty'" not in row[0]

    if outdated():
        with connection:                            # everything or nothing
            connection.execute("BEGIN IMMEDIATE")
            if outdated():                          # another request may have done it meanwhile
                connection.execute(f"CREATE TABLE users_new{USERS}")
                connection.execute(
                    "INSERT INTO users_new(id, username, password, role, active, must_change, created_at) "
                    "SELECT id, username, password, role, active, must_change, created_at FROM users")
                connection.execute("DROP TABLE users")
                connection.execute("ALTER TABLE users_new RENAME TO users")


@contextmanager
def _db():
    DB_FILE.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DB_FILE, timeout=10)
    connection.row_factory = sqlite3.Row
    try:
        _accept_faculty(connection)                 # before the foreign keys, to keep sessions and routes
        connection.execute("PRAGMA foreign_keys = ON")
        connection.executescript(SCHEMA)
        with connection:
            yield connection
    finally:
        connection.close()


def _now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


# ------------------------------------------------------------------ passwords
def _scrypt(password, salt):
    return hashlib.scrypt(password.encode(), salt=salt, n=2**15, r=8, p=3, maxmem=2**26, dklen=32)


def hash_password(password):
    salt = os.urandom(16)
    return f"{salt.hex()}${_scrypt(password, salt).hex()}"


def check_password(password, stored):
    salt, expected = stored.split("$")
    return hmac.compare_digest(_scrypt(password, bytes.fromhex(salt)).hex(), expected)


# Checked when the username is unknown, so that both cases take the same time
_NO_USER = hash_password(secrets.token_hex(16))


# ------------------------------------------------------------------ users
def create_user(username, password, role="student", temporary=False):
    try:
        with _db() as db:
            return db.execute("INSERT INTO users(username, password, role, must_change, created_at) VALUES(?, ?, ?, ?, ?)",
                              (username, hash_password(password), role, int(temporary), _now())).lastrowid
    except sqlite3.IntegrityError:
        raise AccountError("This username is already taken.") from None


def verify(username, password):
    """User id when the username and the password are right and the account is active, else None."""
    with _db() as db:
        user = db.execute("SELECT * FROM users WHERE username = ?", (username,)).fetchone()
    valid = check_password(password, user["password"] if user else _NO_USER)
    return user["id"] if user and valid and user["active"] else None


def set_password(user_id, password, temporary=False):
    """Change a password and close every session of the account."""
    with _db() as db:
        db.execute("UPDATE users SET password = ?, must_change = ? WHERE id = ?",
                   (hash_password(password), int(temporary), user_id))
        db.execute("DELETE FROM sessions WHERE user_id = ?", (user_id,))


def delete_user(user_id):
    with _db() as db:
        db.execute("DELETE FROM users WHERE id = ?", (user_id,))


def list_users():
    """For the administrators: accounts only, never the routes of a student."""
    with _db() as db:
        return [dict(row) for row in db.execute(
            "SELECT id, username, role, active, must_change, created_at FROM users ORDER BY role, username")]


def set_active(user_id, active):
    with _db() as db:
        found = db.execute("UPDATE users SET active = ? WHERE id = ?", (int(active), user_id)).rowcount
        if not active:
            db.execute("DELETE FROM sessions WHERE user_id = ?", (user_id,))
    return bool(found)


# ------------------------------------------------------------------ sessions
def _digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


def open_session(user_id, remember=True):
    token = secrets.token_urlsafe(32)
    with _db() as db:
        db.execute("DELETE FROM sessions WHERE expires < ?", (time.time(),))
        db.execute("INSERT INTO sessions VALUES(?, ?, ?)",
                   (_digest(token), user_id, time.time() + (SESSION_SECONDS if remember else SHORT_SESSION_SECONDS)))
    return token


def user_of_session(token):
    with _db() as db:
        row = db.execute(
            "SELECT users.id, username, role, must_change FROM sessions JOIN users ON users.id = user_id "
            "WHERE token = ? AND expires > ? AND active = 1", (_digest(token), time.time())).fetchone()
    return dict(row) if row else None


def is_remembered(token):
    """True for a session that lasts longer than a short one."""
    with _db() as db:
        row = db.execute("SELECT expires FROM sessions WHERE token = ?", (_digest(token),)).fetchone()
    return bool(row) and row["expires"] > time.time() + SHORT_SESSION_SECONDS


def close_session(token):
    with _db() as db:
        db.execute("DELETE FROM sessions WHERE token = ?", (_digest(token),))


# ------------------------------------------------------------------ saved routes
def _route(row):
    route = dict(row)
    route.pop("user_id")
    for column in ("declared", "roadmap", "learned"):
        route[column] = json.loads(route[column])
    return route


def save_route(user_id, role, category, hours_per_week, offers, declared, roadmap):
    with _db() as db:
        count = db.execute("SELECT COUNT(*) FROM routes WHERE user_id = ?", (user_id,)).fetchone()[0]
        if count >= MAX_ROUTES:
            raise AccountError(f"You already have {MAX_ROUTES} saved routes. Delete one in My space first.")
        return db.execute(
            "INSERT INTO routes(user_id, role, category, hours_per_week, offers, declared, roadmap, approved_at) "
            "VALUES(?, ?, ?, ?, ?, ?, ?, ?)",
            (user_id, role, category, hours_per_week, offers, json.dumps(declared), json.dumps(roadmap), _now())
        ).lastrowid


def routes_of(user_id):
    with _db() as db:
        return [_route(row) for row in db.execute("SELECT * FROM routes WHERE user_id = ? ORDER BY id DESC", (user_id,))]


def set_learned(user_id, route_id, skills):
    """Skills of the route that the student marked as learned. None when the route is not theirs."""
    with _db() as db:
        row = db.execute("SELECT * FROM routes WHERE id = ? AND user_id = ?", (route_id, user_id)).fetchone()
        if row is None:
            return None
        learned = [step["skill"] for step in json.loads(row["roadmap"]) if step["skill"] in skills]
        db.execute("UPDATE routes SET learned = ? WHERE id = ?", (json.dumps(learned), route_id))
        return {**_route(row), "learned": learned}


def delete_route(user_id, route_id):
    with _db() as db:
        return bool(db.execute("DELETE FROM routes WHERE id = ? AND user_id = ?", (route_id, user_id)).rowcount)


# ------------------------------------------------------------------ faculty
def courses_of(user_id):
    """Skills that a faculty member marked as taught in their courses."""
    with _db() as db:
        row = db.execute("SELECT skills FROM courses WHERE user_id = ?", (user_id,)).fetchone()
    return json.loads(row["skills"]) if row else []


def set_courses(user_id, skills):
    with _db() as db:
        db.execute("INSERT OR REPLACE INTO courses VALUES(?, ?)", (user_id, json.dumps(skills)))


# ------------------------------------------------------------------ group figures
def group_figures():
    """
    Totals over all the students, without any name. Hidden while the group is too small,
    and a role or a skill chosen by fewer than MIN_GROUP students is left out.
    """
    with _db() as db:
        students = db.execute("SELECT COUNT(*) FROM users WHERE role = 'student'").fetchone()[0]
        rows = [_route(row) | {"owner": row["user_id"]} for row in db.execute(
            "SELECT routes.* FROM routes JOIN users ON users.id = user_id WHERE users.role = 'student'")]
    owners = {row["owner"] for row in rows}
    figures = {"students": students, "students_with_route": len(owners), "minimum": MIN_GROUP,
               "roles": [], "to_learn": [], "progress": None}
    if len(owners) < MIN_GROUP:
        return figures

    # One student counts once per role and once per skill
    roles = Counter(role for role, _ in {(row["role"], row["owner"]) for row in rows})
    skills = Counter(skill for skill, _ in {
        (step["skill"], row["owner"]) for row in rows for step in row["roadmap"] if step["skill"] not in row["learned"]})
    planned = sum(len(row["roadmap"]) for row in rows)
    learned = sum(len(row["learned"]) for row in rows)
    return {**figures,
            "roles": [{"name": name, "students": n} for name, n in roles.most_common() if n >= MIN_GROUP],
            "to_learn": [{"name": name, "students": n} for name, n in skills.most_common(10) if n >= MIN_GROUP],
            "progress": round(learned / planned, 3) if planned else 0}
