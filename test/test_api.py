"""Tests for the website API: accounts, depositing, files, review and search."""

from conftest import PASSWORD, STUDY, deposit, publish
from file_drawer import admin as admin_cli
from file_drawer import storage

# ---------- accounts ----------


def test_sign_up_log_out_and_log_in(visitor):
    signup = {"name": "Ada", "email": "Ada@UW.edu", "password": PASSWORD}
    assert visitor.post("/api/auth/signup", json=signup).status_code == 201
    assert visitor.get("/api/auth/me").json()["email"] == "ada@uw.edu"

    assert visitor.post("/api/auth/logout").status_code == 204
    assert visitor.get("/api/auth/me").json() is None

    login = {"email": "ada@uw.edu", "password": PASSWORD}
    assert visitor.post("/api/auth/login", json=login).json()["name"] == "Ada"


def test_bad_sign_ups_and_log_ins_are_refused(visitor, researcher):
    taken = {"name": "X", "email": "researcher@uw.edu", "password": PASSWORD}
    assert visitor.post("/api/auth/signup", json=taken).status_code == 422
    short = {"name": "X", "email": "new@uw.edu", "password": "short"}
    assert visitor.post("/api/auth/signup", json=short).status_code == 422
    wrong = {"email": "researcher@uw.edu", "password": "not the password"}
    assert visitor.post("/api/auth/login", json=wrong).status_code == 401


def test_profile_can_be_updated(researcher):
    changes = {"name": "Dr Researcher", "affiliation": "UW", "orcid": "0000-0002-1825-0097"}
    assert researcher.patch("/api/auth/me", json=changes).json()["affiliation"] == "UW"
    assert researcher.get("/api/auth/me").json()["name"] == "Dr Researcher"


def test_signed_out_visitors_cannot_deposit(visitor):
    assert visitor.post("/api/records", json=STUDY).status_code == 401


# ---------- review: a study goes public only when an admin approves it ----------


def test_submission_is_hidden_until_approved(researcher, admin, visitor):
    study = deposit(researcher)
    assert study["status"] == "review"
    assert visitor.get("/api/records", params={"q": "licensing"}).json()["total"] == 0
    assert visitor.get(f"/api/records/{study['id']}").status_code == 404
    assert researcher.get(f"/api/records/{study['id']}").status_code == 200

    queue = admin.get("/api/admin/records").json()
    assert [s["depositor"] for s in queue] == ["researcher@uw.edu"]
    assert admin.post(f"/api/admin/records/{study['id']}/approve").json()["status"] == "published"

    found = visitor.get("/api/records", params={"q": "licensing"}).json()
    assert [s["id"] for s in found["results"]] == [study["id"]]
    assert {"value": "Social psychology", "count": 1} in found["facets"]["subfield"]
    assert visitor.get("/api/stats").json()["studies"] == 1
    assert visitor.get("/api/records/recent").json()[0]["id"] == study["id"]


def test_rejected_study_can_be_fixed_and_resubmitted(researcher, admin):
    study = deposit(researcher)
    note = {"note": "Please add the confidence interval."}
    assert admin.post(f"/api/admin/records/{study['id']}/reject", json=note).status_code == 200

    mine = researcher.get("/api/my/records").json()[0]
    assert (mine["status"], mine["reviewNote"]) == ("rejected", note["note"])
    resubmitted = researcher.put(f"/api/records/{study['id']}", json=STUDY).json()
    assert resubmitted["status"] == "review"


def test_drafts_can_be_incomplete_but_submissions_cannot(researcher, admin):
    draft = researcher.post("/api/records", json={"title": "Half done"}).json()
    assert draft["status"] == "draft"
    assert admin.post(f"/api/admin/records/{draft['id']}/approve").status_code == 422

    incomplete = {"title": "Half done", "submit": True}
    response = researcher.post("/api/records", json=incomplete)
    assert response.status_code == 422
    assert "hypothesis" in response.json()["detail"]


def test_effect_interval_must_contain_estimate(researcher):
    bad = {**STUDY, "effect": {"metric": "d", "estimate": 0.5, "lo": -0.1, "hi": 0.2}}
    assert researcher.post("/api/records", json=bad).status_code == 422


# ---------- permissions ----------


def test_only_admins_can_approve(researcher):
    study = deposit(researcher)
    assert researcher.post(f"/api/admin/records/{study['id']}/approve").status_code == 403
    assert researcher.get("/api/admin/records").status_code == 403


def test_researchers_cannot_change_other_peoples_studies(researcher, make_user, admin):
    other = make_user("other@uw.edu")
    hidden = deposit(researcher)
    # Unpublished studies are invisible to others, so they get "not found".
    assert other.put(f"/api/records/{hidden['id']}", json=STUDY).status_code == 404

    public = publish(researcher, admin)
    assert other.delete(f"/api/records/{public['id']}").status_code == 403


def test_owners_cannot_edit_published_studies_but_admins_can(researcher, admin, visitor):
    study = publish(researcher, admin)
    assert researcher.put(f"/api/records/{study['id']}", json=STUDY).status_code == 403

    renamed = {**STUDY, "title": "Recalled good deeds leave donations unchanged"}
    edited = admin.put(f"/api/records/{study['id']}", json=renamed).json()
    assert edited["status"] == "published"
    assert visitor.get("/api/records", params={"q": "unchanged"}).json()["total"] == 1


# ---------- files ----------


def test_files_upload_download_and_delete(researcher, admin, visitor, data_folder):
    study = deposit(researcher)
    upload = {"file": ("data.csv", b"id,score\n1,0.4\n", "text/csv")}
    file = researcher.post(f"/api/records/{study['id']}/files", files=upload).json()
    assert (file["name"], file["size"]) == ("data.csv", 15)
    # Until the study is published, visitors can't download its files.
    assert visitor.get(f"/api/files/{file['id']}").status_code == 404

    admin.post(f"/api/admin/records/{study['id']}/approve")
    assert visitor.get(f"/api/files/{file['id']}").content == b"id,score\n1,0.4\n"

    admin.delete(f"/api/records/{study['id']}")
    assert visitor.get(f"/api/files/{file['id']}").status_code == 404
    assert not (data_folder / "uploads" / str(study["id"])).exists()


def test_oversized_and_empty_files_are_refused(researcher, monkeypatch):
    monkeypatch.setattr(storage, "MAX_FILE_BYTES", 10)
    study = deposit(researcher)
    url = f"/api/records/{study['id']}/files"
    assert researcher.post(url, files={"file": ("big.csv", b"x" * 11)}).status_code == 422
    assert researcher.post(url, files={"file": ("empty.csv", b"")}).status_code == 422
    assert researcher.get(f"/api/records/{study['id']}").json()["files"] == []


def test_owner_can_remove_a_file(researcher):
    study = deposit(researcher)
    file = researcher.post(
        f"/api/records/{study['id']}/files", files={"file": ("notes.txt", b"hello")}
    ).json()
    assert researcher.delete(f"/api/files/{file['id']}").status_code == 204
    assert researcher.get(f"/api/records/{study['id']}").json()["files"] == []


# ---------- search ----------


def test_search_scopes_filters_and_related(researcher, admin, visitor):
    first = publish(researcher, admin)
    publish(
        researcher,
        admin,
        title="Ego depletion does not reduce persistence",
        authors=["Lindqvist, M."],
        hypothesis="Self-control draws on a limited resource.",
        keywords=["ego depletion", "donation"],
        outcome="inconclusive",
        flags=[],
    )

    def total(**params):
        return visitor.get("/api/records", params=params).json()["total"]

    assert total(q="depletion", scope="title") == 1
    assert total(q="Lindqvist", scope="author") == 1
    assert total(q="licensing", scope="hypothesis") == 1
    assert total(q="licensing", scope="title") == 0
    assert total(outcome="null|inconclusive") == 2
    assert total(open="preregistered") == 1

    related = visitor.get(f"/api/records/{first['id']}/related").json()
    assert [r["title"] for r in related] == ["Ego depletion does not reduce persistence"]


# ---------- admin command line ----------


def test_admin_command_line(researcher, capsys):
    assert admin_cli.main(["make-admin", "researcher@uw.edu"]) == 0
    assert researcher.get("/api/auth/me").json()["isAdmin"] is True
    assert admin_cli.main(["make-admin", "nobody@uw.edu"]) == 1

    admin_cli.main(["list-admins"])
    assert "researcher@uw.edu" in capsys.readouterr().out
    assert admin_cli.main(["remove-admin", "researcher@uw.edu"]) == 0
    assert researcher.get("/api/auth/me").json()["isAdmin"] is False
