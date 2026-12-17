"""Shared test setup for the File Drawer website API.

Every test that uses these fixtures gets its own empty data folder, so tests
never touch the real database or each other's uploads.
"""

import pytest
from fastapi.testclient import TestClient

from file_drawer import accounts, storage
from file_drawer.api import app
from file_drawer.database import connect

PASSWORD = "correct horse battery"

# A complete study, as the deposit form sends it when submitting for review.
STUDY = {
    "title": "Recalling past charitable acts does not reduce subsequent donations",
    "authors": ["Halvorsen, T.", "Okafor, B."],
    "subfield": "Social psychology",
    "design": "Experiment",
    "outcome": "null",
    "hypothesis": "Moral licensing: recalling a past good deed lowers willingness to donate.",
    "abstract": "We did not detect a difference in donations between conditions.",
    "methods": "Online between-subjects experiment with a Welch t-test.",
    "keywords": ["moral licensing", "donation"],
    "n": 412,
    "replication": False,
    "flags": ["preregistered", "open-data"],
    "effect": {"metric": "d", "estimate": 0.04, "lo": -0.15, "hi": 0.23},
    "power": {"target": "d = 0.30", "value": 0.92},
    "prereg": "https://example.org/prereg/0412",
    "license": "CC BY 4.0",
    "submit": True,
}


@pytest.fixture(autouse=True)
def data_folder(tmp_path, monkeypatch):
    """Point the site at an empty temporary data folder and make hashing fast."""
    monkeypatch.setenv("FILE_DRAWER_DATA", str(tmp_path))
    # Real accounts use 600,000 rounds; tests don't need to be slow to be correct.
    monkeypatch.setattr(accounts, "ITERATIONS", 1_000)
    return tmp_path


@pytest.fixture
def visitor():
    """A browser that is not logged in."""
    return TestClient(app)


@pytest.fixture
def make_user():
    """Return a function that signs up a new account and returns its logged-in browser."""

    def make(email: str, admin: bool = False) -> TestClient:
        browser = TestClient(app)
        response = browser.post(
            "/api/auth/signup",
            json={"name": email.split("@")[0], "email": email, "password": PASSWORD},
        )
        response.raise_for_status()
        if admin:
            db = connect(storage.database_path())
            accounts.set_admin(db, email, True)
            db.close()
        return browser

    return make


@pytest.fixture
def researcher(make_user):
    """A logged-in researcher."""
    return make_user("researcher@uw.edu")


@pytest.fixture
def admin(make_user):
    """A logged-in admin."""
    return make_user("admin@uw.edu", admin=True)


def deposit(browser: TestClient, **changes) -> dict:
    """Submit a copy of STUDY (with any fields changed) and return the saved study."""
    response = browser.post("/api/records", json={**STUDY, **changes})
    response.raise_for_status()
    return response.json()


def publish(researcher: TestClient, admin: TestClient, **changes) -> dict:
    """Deposit a study as ``researcher`` and have ``admin`` approve it."""
    study = deposit(researcher, **changes)
    response = admin.post(f"/api/admin/records/{study['id']}/approve")
    response.raise_for_status()
    return response.json()
