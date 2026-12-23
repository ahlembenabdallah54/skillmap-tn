"""Accounts, saved routes and administration: rights, privacy and errors."""
import pytest
from fastapi.testclient import TestClient

from src.api import account_routes, accounts
from src.api.app import app

GOOD = "correct horse 9"


@pytest.fixture(autouse=True)
def _database(monkeypatch, tmp_path):
    monkeypatch.setattr(accounts, "DB_FILE", tmp_path / "accounts.db")
    account_routes._failures.clear()


def _client(username=None, password=GOOD):
    client = TestClient(app)
    if username:
        assert client.post("/api/account", json={"username": username, "password": password}).status_code == 201
    return client


def _admin():
    accounts.create_user("chief", GOOD, role="admin")
    client = TestClient(app)
    assert client.post("/api/session", json={"username": "chief", "password": GOOD}).json()["role"] == "admin"
    return client


def _save_route(client, skills=("Python",)):
    analysis = client.post("/api/analyses", json={"role": "Data Analyst", "skills": list(skills)}).json()
    return client.post(f"/api/analyses/{analysis['id']}/save", json={"kept": ["SQL"], "approved": True})


# ------------------------------------------------------------------ account
def test_password_is_never_stored_in_clear():
    _client("sami")
    content = accounts.DB_FILE.read_bytes()
    assert b"sami" in content and GOOD.encode() not in content
    first, second = accounts.hash_password(GOOD), accounts.hash_password(GOOD)
    assert first != second and accounts.check_password(GOOD, first) and not accounts.check_password("wrong", first)


@pytest.mark.parametrize("username, password", [
    ("ab", GOOD), ("a b c", GOOD), ("<script>", GOOD), ("sami", "short"), ("sami", "x" * 129), ("sami", "my-SAMI-pass")])
def test_invalid_account_is_refused(username, password):
    assert _client().post("/api/account", json={"username": username, "password": password}).status_code == 422


def test_username_is_unique_whatever_the_case():
    _client("Sami")
    assert _client().post("/api/account", json={"username": "sAMI", "password": GOOD}).status_code == 409


def test_log_in_and_out():
    _client("sami")
    client = _client()
    assert client.get("/api/me").json() is None
    response = client.post("/api/session", json={"username": "SAMI", "password": GOOD})
    cookie = response.headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=strict" in cookie and "password" not in response.json()
    assert client.get("/api/me").json()["username"] == "sami"

    token = client.cookies[account_routes.COOKIE]
    assert token.encode() not in accounts.DB_FILE.read_bytes()
    client.delete("/api/session")
    client.cookies.set(account_routes.COOKIE, token)               # an old cookie is useless
    assert client.get("/api/me").json() is None


def test_same_message_for_unknown_user_and_wrong_password():
    _client("sami")
    answers = [_client().post("/api/session", json={"username": name, "password": "not the one"}) for name in ("sami", "nobody")]
    assert [a.status_code for a in answers] == [401, 401] and answers[0].json() == answers[1].json()


def test_repeated_wrong_passwords_are_blocked():
    _client("sami")
    client = _client()
    for _ in range(account_routes.MAX_FAILURES):
        client.post("/api/session", json={"username": "sami", "password": "not the one"})
    assert client.post("/api/session", json={"username": "sami", "password": GOOD}).status_code == 429


def test_expired_session(monkeypatch):
    monkeypatch.setattr(accounts, "SESSION_SECONDS", -1)
    assert accounts.user_of_session(accounts.open_session(accounts.create_user("sami", GOOD))) is None


def test_change_password_closes_other_sessions():
    client, other = _client("sami"), _client()
    other.post("/api/session", json={"username": "sami", "password": GOOD})
    assert client.put("/api/me/password", json={"current": "wrong", "new": "another one 7"}).status_code == 401
    assert client.put("/api/me/password", json={"current": GOOD, "new": "another one 7"}).status_code == 200
    assert client.get("/api/me").json() and other.get("/api/me").json() is None


def test_delete_account_removes_everything():
    client = _client("sami")
    _save_route(client)
    assert client.post("/api/me/delete", json={"password": "wrong"}).status_code == 401
    assert client.post("/api/me/delete", json={"password": GOOD}).status_code == 204
    with accounts._db() as db:
        assert [db.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0] for t in ("users", "sessions", "routes")] == [0, 0, 0]


# ------------------------------------------------------------------ routes of a student
def test_save_a_route_and_follow_progress():
    client = _client("sami")
    assert _save_route(client).status_code == 201
    route = client.get("/api/me/routes").json()[0]
    assert route["role"] == "Data Analyst" and route["learned"] == []

    url = f"/api/me/routes/{route['id']}/learned"
    assert client.put(url, json={"skills": ["SQL", "Not in the route"]}).json()["learned"] == ["SQL"]
    assert client.get("/api/me").json()["skills"] == ["Python", "SQL"]


def test_only_an_approved_route_of_a_signed_in_student_is_saved():
    assert _save_route(_client()).status_code == 401
    client = _client("sami")
    analysis = client.post("/api/analyses", json={"role": "Data Analyst"}).json()["id"]
    for choice in ({"kept": ["SQL"]}, {"kept": [], "approved": True}):
        assert client.post(f"/api/analyses/{analysis}/save", json=choice).status_code == 422


def test_number_of_routes_is_limited(monkeypatch):
    monkeypatch.setattr(accounts, "MAX_ROUTES", 1)
    client = _client("sami")
    assert [_save_route(client).status_code for _ in range(2)] == [201, 409]


def test_a_student_cannot_reach_the_routes_of_another():
    owner, other = _client("sami"), _client("lina")
    _save_route(owner)
    route = owner.get("/api/me/routes").json()[0]["id"]
    assert other.get("/api/me/routes").json() == []
    assert other.put(f"/api/me/routes/{route}/learned", json={"skills": ["SQL"]}).status_code == 404
    assert other.delete(f"/api/me/routes/{route}").status_code == 404
    assert owner.delete(f"/api/me/routes/{route}").status_code == 204


# ------------------------------------------------------------------ administration
ADMIN_CALLS = [("GET", "/api/admin/overview", None), ("GET", "/api/admin/users", None),
               ("PUT", "/api/admin/users/1/active", {"active": False}), ("POST", "/api/admin/users/1/password", None)]


@pytest.mark.parametrize("method, url, body", ADMIN_CALLS)
def test_administration_is_closed_to_others(method, url, body):
    assert _client().request(method, url, json=body).status_code == 401
    assert _client("sami").request(method, url, json=body).status_code == 403


def test_nobody_can_register_as_administrator():
    client = _client()
    client.post("/api/account", json={"username": "sami", "password": GOOD, "role": "admin"})
    assert client.get("/api/me").json()["role"] == "student"


def test_administrator_never_sees_routes_or_passwords():
    _save_route(_client("sami"))
    admin = _admin()
    assert all(set(user) == {"id", "username", "role", "active", "must_change", "created_at"}
               for user in admin.get("/api/admin/users").json())
    overview = admin.get("/api/admin/overview")
    assert "sami" not in overview.text and overview.json()["group"]["roles"] == []      # group too small


def test_group_figures_count_each_student_once():
    for name in ("sami", "lina", "omar"):
        client = _client(name)
        _save_route(client)
    _save_route(client)
    group = _admin().get("/api/admin/overview").json()["group"]
    assert group["students"] == 3 and group["roles"] == [{"name": "Data Analyst", "students": 3}]
    assert group["to_learn"] == [{"name": "SQL", "students": 3}] and group["progress"] == 0


def test_block_and_unblock_an_account():
    student, admin = _client("sami"), _admin()
    user = next(u for u in admin.get("/api/admin/users").json() if u["username"] == "sami")
    admin.put(f"/api/admin/users/{user['id']}/active", json={"active": False})
    assert student.get("/api/me").json() is None
    assert student.post("/api/session", json={"username": "sami", "password": GOOD}).status_code == 401
    admin.put(f"/api/admin/users/{user['id']}/active", json={"active": True})
    assert student.post("/api/session", json={"username": "sami", "password": GOOD}).status_code == 200


def test_temporary_password_must_be_replaced():
    student, admin = _client("sami"), _admin()
    user = next(u for u in admin.get("/api/admin/users").json() if u["username"] == "sami")
    temporary = admin.post(f"/api/admin/users/{user['id']}/password").json()["temporary_password"]
    assert student.post("/api/session", json={"username": "sami", "password": GOOD}).status_code == 401
    assert student.post("/api/session", json={"username": "sami", "password": temporary}).json()["must_change"]
    assert student.get("/api/me/routes").status_code == 403
    student.put("/api/me/password", json={"current": temporary, "new": "another one 7"})
    assert student.get("/api/me/routes").status_code == 200


def test_administrator_cannot_block_themselves():
    admin = _admin()
    assert admin.put("/api/admin/users/1/active", json={"active": False}).status_code == 422


def test_other_host_names_are_refused():
    assert TestClient(app, base_url="http://evil.example").get("/api/me").status_code == 400
