"""Tests for changing passwords and resetting forgotten ones."""

from fastapi.testclient import TestClient

from conftest import PASSWORD
from file_drawer import accounts, storage
from file_drawer import admin as admin_cli
from file_drawer.api import app
from file_drawer.database import connect

NEW_PASSWORD = "a brand new passphrase"


def can_log_in(password: str) -> bool:
    login = {"email": "researcher@uw.edu", "password": password}
    return TestClient(app).post("/api/auth/login", json=login).status_code == 200


def reset_link(admin: TestClient) -> str:
    response = admin.post("/api/admin/password-resets", json={"email": "researcher@uw.edu"})
    assert response.status_code == 201
    return response.json()["path"].split("token=")[1]


def test_change_password(researcher):
    wrong = {"current": "not my password", "new": NEW_PASSWORD}
    assert researcher.post("/api/auth/password", json=wrong).status_code == 422
    right = {"current": PASSWORD, "new": NEW_PASSWORD}
    assert researcher.post("/api/auth/password", json=right).status_code == 204
    assert can_log_in(NEW_PASSWORD)
    assert not can_log_in(PASSWORD)


def test_reset_link_sets_new_password_once_and_logs_out_elsewhere(researcher, admin, visitor):
    token = reset_link(admin)
    reset = {"token": token, "password": NEW_PASSWORD}
    response = visitor.post("/api/auth/reset", json=reset)
    assert response.json()["email"] == "researcher@uw.edu"  # and now logged in
    assert visitor.get("/api/auth/me").json()["email"] == "researcher@uw.edu"

    assert researcher.get("/api/auth/me").json() is None  # the old session was ended
    assert can_log_in(NEW_PASSWORD)
    assert visitor.post("/api/auth/reset", json=reset).status_code == 422  # works only once


def test_expired_and_short_resets_are_refused(researcher, admin, visitor):
    token = reset_link(admin)
    short = {"token": token, "password": "short"}
    assert visitor.post("/api/auth/reset", json=short).status_code == 422

    db = connect(storage.database_path())
    db.execute("UPDATE password_resets SET expires_at = datetime('now', '-1 minute')")
    db.commit()
    db.close()
    expired = {"token": token, "password": NEW_PASSWORD}
    assert visitor.post("/api/auth/reset", json=expired).status_code == 422
    assert can_log_in(PASSWORD)


def test_only_admins_create_reset_links(researcher, admin):
    request = {"email": "researcher@uw.edu"}
    assert researcher.post("/api/admin/password-resets", json=request).status_code == 403
    unknown = {"email": "nobody@uw.edu"}
    assert admin.post("/api/admin/password-resets", json=unknown).status_code == 404


def test_reset_link_command(researcher, capsys):
    site = "https://example.org/"
    assert admin_cli.main(["reset-link", "researcher@uw.edu", "--site", site]) == 0
    link = capsys.readouterr().out.splitlines()[0]
    assert link.startswith("https://example.org/reset-password?token=")

    db = connect(storage.database_path())
    assert accounts.reset_password(db, link.split("token=")[1], NEW_PASSWORD)["email"]
    db.close()
    assert admin_cli.main(["reset-link", "nobody@uw.edu"]) == 1
