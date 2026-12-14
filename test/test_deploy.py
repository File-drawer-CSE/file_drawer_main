"""Tests for the settings used when the site is deployed (see render.yaml)."""

from fastapi import FastAPI
from fastapi.testclient import TestClient

from conftest import PASSWORD
from file_drawer.api import SinglePageApp


def test_website_pages_fall_back_to_index_html(tmp_path):
    (tmp_path / "index.html").write_text("<title>The File Drawer</title>")
    (tmp_path / "app.js").write_text("console.log('hi')")
    site = FastAPI()
    site.mount("/", SinglePageApp(directory=tmp_path, html=True))
    browser = TestClient(site)

    assert "The File Drawer" in browser.get("/").text
    assert "The File Drawer" in browser.get("/record/5").text  # a page the React app draws
    assert browser.get("/app.js").text == "console.log('hi')"  # real files are served as-is
    assert browser.get("/api/missing").status_code == 404  # API typos are not hidden


def test_login_cookie_is_secure_over_https(visitor, monkeypatch):
    monkeypatch.setenv("FILE_DRAWER_HTTPS", "1")
    signup = {"name": "Ada", "email": "ada@uw.edu", "password": PASSWORD}
    response = visitor.post("/api/auth/signup", json=signup)
    assert "secure" in response.headers["set-cookie"].lower()
    assert response.headers["x-robots-tag"] == "noindex, nofollow"
