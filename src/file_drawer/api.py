"""JSON API that the File Drawer website talks to.

Run it with::

    uvicorn file_drawer.api:app --reload

and the website's development server (``npm run dev`` in ``src/frontend``)
forwards every ``/api`` request here, so both appear to the browser as one site.
Interactive documentation is at http://127.0.0.1:8000/docs.

Who can do what:

- Anyone can search and read published studies and download their files.
- Signed-in researchers can deposit studies (as drafts or for review), upload
  files, and edit or delete their own studies until they are published.
- Admins can see every study, approve or reject submissions, and edit or delete
  anything. Make the first admin with ``file-drawer-admin make-admin EMAIL``.

Logging in sets an HttpOnly cookie holding a session token (see
:mod:`file_drawer.accounts`), so page scripts never handle the token.

Deployment settings (environment variables, all optional):

- ``FILE_DRAWER_DATA``: folder for the database and uploads (see :mod:`file_drawer.storage`).
- ``FILE_DRAWER_FRONTEND``: folder holding the built website (``npm run build``). When set,
  this app serves the website too, so one server provides the whole site.
- ``FILE_DRAWER_HTTPS``: set to ``1`` when the site is served over HTTPS, so the login
  cookie is only ever sent over encrypted connections.
- ``FILE_DRAWER_REQUIRE_DISK``: set to ``1`` to refuse to start unless the data folder
  is a mounted disk (see :func:`file_drawer.storage.require_persistent_disk`).
"""

import os
import sqlite3
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, FastAPI, HTTPException, Query, Request, Response, UploadFile
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, model_validator
from starlette.exceptions import HTTPException as StarletteHTTPException

from . import accounts, records, search, storage
from .database import connect

SESSION_COOKIE = "fd_session"

# Checked when the server starts, so a missing disk fails the deploy loudly
# instead of losing every account and study on the next one.
storage.require_persistent_disk()
Outcome = Literal["null", "inconclusive", "underpowered", "stopped-early"]
Flag = Literal["preregistered", "open-data", "open-materials", "preprint"]


# ---------- request bodies ----------


class SignupInput(BaseModel):
    """Details for a new account."""

    name: str = Field(max_length=200)
    email: str = Field(pattern=r"^\S+@\S+\.\S+$", max_length=254)
    password: str = Field(max_length=200)
    affiliation: str = Field("", max_length=200)
    orcid: str = Field("", max_length=19)


class LoginInput(BaseModel):
    """An email and password to log in with."""

    email: str
    password: str


class ProfileInput(BaseModel):
    """Editable account details."""

    name: str = Field(max_length=200)
    affiliation: str = Field("", max_length=200)
    orcid: str = Field("", max_length=19)


class PasswordChange(BaseModel):
    """A signed-in user's current password and the one to change to."""

    current: str
    new: str = Field(max_length=200)


class PasswordReset(BaseModel):
    """The token from a reset link and the new password."""

    token: str
    password: str = Field(max_length=200)


class ResetRequest(BaseModel):
    """The account an admin is creating a reset link for."""

    email: str


class Effect(BaseModel):
    """An effect size estimate with an optional 95% confidence interval."""

    metric: str = Field(max_length=10)
    estimate: float
    lo: float | None = None
    hi: float | None = None

    @model_validator(mode="after")
    def interval_contains_estimate(self):
        """Require both interval ends, or neither, with the estimate between them."""
        if (self.lo is None) != (self.hi is None):
            raise ValueError("Enter both ends of the confidence interval.")
        if self.lo is not None and not self.lo <= self.estimate <= self.hi:
            raise ValueError("The estimate should fall between the lower and upper bounds.")
        return self


class Power(BaseModel):
    """Achieved statistical power, and the effect size it was computed for."""

    target: str | None = Field(None, max_length=80)
    value: float = Field(ge=0, le=1)


class StudyInput(BaseModel):
    """A study from the deposit form.

    Drafts may be incomplete. When ``submit`` is True the study is sent for
    review, and :meth:`check_complete` requires the fields readers rely on.
    """

    title: str = Field("", max_length=250)
    authors: list[str] = []
    subfield: str = Field("", max_length=80)
    design: str = Field("", max_length=80)
    outcome: Outcome = "null"
    hypothesis: str = ""
    abstract: str = ""
    methods: str = ""
    keywords: list[str] = []
    n: int | None = Field(None, ge=1)
    replication: bool = False
    flags: list[Flag] = []
    effect: Effect | None = None
    power: Power | None = None
    prereg: str | None = Field(None, max_length=500)
    otherFiles: str = Field("", max_length=120)
    license: str = Field("CC BY 4.0", max_length=40)
    submit: bool = False

    def check_complete(self) -> None:
        """Raise ValueError naming any required field that is missing."""
        required = {
            "title": self.title,
            "subfield": self.subfield,
            "hypothesis": self.hypothesis,
            "design": self.design,
            "summary": self.abstract,
        }
        missing = [name for name, value in required.items() if not value.strip()]
        if self.n is None:
            missing.append("sample size")
        if missing:
            raise ValueError("Complete these fields before submitting: " + ", ".join(missing))
        if "preregistered" in self.flags and not (self.prereg or "").startswith("http"):
            raise ValueError("Add the full link to the preregistration, starting with https://.")


class ReviewNote(BaseModel):
    """An admin's message to the depositor explaining a rejection."""

    note: str = Field(min_length=1, max_length=2000)


# ---------- shared dependencies ----------


def get_db():
    """Open the site database for one request and close it afterwards.

    Yields
    ------
    sqlite3.Connection
        The database at :func:`file_drawer.storage.database_path`.
    """
    db = connect(storage.database_path())
    try:
        yield db
    finally:
        db.close()


Db = Annotated[sqlite3.Connection, Depends(get_db)]


def current_user(request: Request, db: Db) -> dict | None:
    """Return the signed-in account, or None for a visitor.

    Parameters
    ----------
    request : fastapi.Request
        The incoming request; its session cookie identifies the user.
    db : sqlite3.Connection
        Open database.

    Returns
    -------
    dict or None
        The account (see :func:`file_drawer.accounts.public_user`).
    """
    token = request.cookies.get(SESSION_COOKIE)
    return accounts.user_for_session(db, token) if token else None


User = Annotated[dict | None, Depends(current_user)]


def require_user(user: User) -> dict:
    """Return the signed-in account, or reject the request with 401."""
    if user is None:
        raise HTTPException(401, "Log in to continue.")
    return user


SignedIn = Annotated[dict, Depends(require_user)]


def require_admin(user: SignedIn) -> dict:
    """Return the signed-in account if it is an admin, or reject with 403."""
    if not user["isAdmin"]:
        raise HTTPException(403, "Only admins can do this.")
    return user


Admin = Annotated[dict, Depends(require_admin)]


def find_record(db: sqlite3.Connection, record_id: int, user: dict | None) -> dict:
    """Fetch a study the user is allowed to see.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    record_id : int
        The study's id.
    user : dict or None
        The signed-in account, if any.

    Returns
    -------
    dict
        The study's database row.

    Raises
    ------
    fastapi.HTTPException
        404 if it does not exist, or is unpublished and not the user's own
        (admins see everything). Hidden studies get 404, not 403, so their
        existence is not revealed.
    """
    row = search.get_record(db, record_id)
    visible = row and (
        row["status"] == "published"
        or (user and (user["isAdmin"] or row["owner_id"] == user["id"]))
    )
    if not visible:
        raise HTTPException(404, "Study not found.")
    return row


def find_editable(db: sqlite3.Connection, record_id: int, user: dict) -> dict:
    """Fetch a study the user is allowed to change.

    Owners can change their own study until it is published; admins can change
    any study.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    record_id : int
        The study's id.
    user : dict
        The signed-in account.

    Returns
    -------
    dict
        The study's database row.

    Raises
    ------
    fastapi.HTTPException
        404 as in :func:`find_record`, or 403 if the user may see but not change it.
    """
    row = find_record(db, record_id, user)
    is_owner = row["owner_id"] == user["id"]
    if not (user["isAdmin"] or (is_owner and row["status"] != "published")):
        raise HTTPException(403, "Published studies can only be changed by an admin.")
    return row


def to_site(db: sqlite3.Connection, row: dict) -> dict:
    """Convert a study's row, with its files, into the website's format."""
    return records.to_site(row, storage.list_files(db, row["id"]))


def new_status(study: StudyInput) -> str:
    """Return "review" for a complete submission, or "draft" when saving a draft."""
    if study.submit:
        study.check_complete()
        return "review"
    return "draft"


# ---------- accounts ----------

api = APIRouter(prefix="/api")


def log_in(response: Response, db: sqlite3.Connection, user: dict) -> dict:
    """Start a session for ``user`` and set its cookie on ``response``."""
    token = accounts.start_session(db, user["id"])
    response.set_cookie(
        SESSION_COOKIE,
        token,
        max_age=accounts.SESSION_DAYS * 24 * 3600,
        httponly=True,  # page scripts can't read it
        samesite="lax",  # not sent with requests started by other sites
        secure=os.environ.get("FILE_DRAWER_HTTPS") == "1",
    )
    return user


@api.post("/auth/signup", status_code=201)
def sign_up(body: SignupInput, response: Response, db: Db) -> dict:
    """Create an account and log in to it."""
    return log_in(response, db, accounts.create_user(db, **body.model_dump()))


@api.post("/auth/login")
def log_in_route(body: LoginInput, response: Response, db: Db) -> dict:
    """Log in with an email and password."""
    user = accounts.authenticate(db, body.email, body.password)
    if user is None:
        raise HTTPException(401, "That email and password do not match an account.")
    return log_in(response, db, user)


@api.post("/auth/logout", status_code=204)
def log_out(request: Request, response: Response, db: Db) -> None:
    """End the current session and clear its cookie."""
    token = request.cookies.get(SESSION_COOKIE)
    if token:
        accounts.end_session(db, token)
    response.delete_cookie(SESSION_COOKIE)


@api.get("/auth/me")
def who_am_i(user: User) -> dict | None:
    """Return the signed-in account, or null for a visitor."""
    return user


@api.patch("/auth/me")
def update_me(body: ProfileInput, user: SignedIn, db: Db) -> dict:
    """Change the signed-in account's name, affiliation and ORCID iD."""
    return accounts.update_profile(db, user["id"], **body.model_dump())


@api.post("/auth/password", status_code=204)
def change_my_password(body: PasswordChange, user: SignedIn, db: Db) -> None:
    """Change the signed-in account's password."""
    accounts.change_password(db, user["id"], body.current, body.new)


@api.post("/auth/reset")
def reset_my_password(body: PasswordReset, response: Response, db: Db) -> dict:
    """Choose a new password with a reset link's token, then log in."""
    return log_in(response, db, accounts.reset_password(db, body.token, body.password))


# ---------- public reading ----------


@api.get("/records")
def search_studies(
    db: Db,
    q: str = "",
    scope: Literal["all", "title", "author", "hypothesis", "doi"] = "all",
    sort: Literal["relevance", "newest", "sample"] = "relevance",
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=50),
    outcome: str = "",
    subfield: str = "",
    design: str = "",
    openness: str = Query("", alias="open"),
    year: str = "",
) -> dict:
    """Search published studies. Filter values are separated by "|"."""
    selected = {"outcome": outcome, "subfield": subfield, "design": design}
    selected |= {"open": openness, "year": year}
    filters = {key: value.split("|") for key, value in selected.items() if value}
    found = search.search_page(
        db, q=q, scope=scope, filters=filters, sort=sort, page=page, page_size=page_size
    )
    found["results"] = [to_site(db, row) for row in found["results"]]
    return found


@api.get("/records/recent")
def recent(db: Db, limit: int = Query(3, ge=1, le=20)) -> list[dict]:
    """Return the newest published studies."""
    return [to_site(db, row) for row in search.recent_records(db, limit)]


@api.get("/records/{record_id}")
def read_study(record_id: int, db: Db, user: User) -> dict:
    """Return one study, if the visitor may see it."""
    return to_site(db, find_record(db, record_id, user))


@api.get("/records/{record_id}/related")
def related(record_id: int, db: Db, user: User) -> list[dict]:
    """Return published studies related to this one."""
    row = find_record(db, record_id, user)
    return [to_site(db, other) for other in search.related_records(db, row)]


@api.get("/stats")
def stats(db: Db) -> dict:
    """Return counts of published studies for the home page."""
    return search.repository_stats(db)


@api.get("/files/{file_id}")
def download(file_id: int, db: Db, user: User) -> FileResponse:
    """Download a file, if the visitor may see the study it belongs to."""
    file = storage.get_file(db, file_id)
    if file is None:
        raise HTTPException(404, "File not found.")
    find_record(db, file["record_id"], user)
    return FileResponse(file["path"], filename=file["name"], media_type=file["content_type"])


# ---------- depositing ----------


@api.get("/my/records")
def my_studies(user: SignedIn, db: Db) -> list[dict]:
    """Return every study the signed-in researcher has deposited, in any status."""
    return [to_site(db, row) for row in records.list_records(db, owner_id=user["id"])]


@api.post("/records", status_code=201)
def create_study(body: StudyInput, user: SignedIn, db: Db) -> dict:
    """Save a new study as a draft, or submit it for review."""
    record_id = records.create_record(db, body.model_dump(), user["id"], new_status(body))
    return to_site(db, search.get_record(db, record_id))


@api.put("/records/{record_id}")
def update_study(record_id: int, body: StudyInput, user: SignedIn, db: Db) -> dict:
    """Change a study. A published study (edited by an admin) stays published."""
    row = find_editable(db, record_id, user)
    if row["status"] == "published":
        body.check_complete()
        status = "published"
    else:
        status = new_status(body)
    records.update_record(db, record_id, body.model_dump(), status)
    return to_site(db, search.get_record(db, record_id))


@api.delete("/records/{record_id}", status_code=204)
def delete_study(record_id: int, user: SignedIn, db: Db) -> None:
    """Delete a study and all of its files."""
    find_editable(db, record_id, user)
    storage.delete_record_files(record_id)
    records.delete_record(db, record_id)


@api.post("/records/{record_id}/files", status_code=201)
def upload_file(record_id: int, file: UploadFile, user: SignedIn, db: Db) -> dict:
    """Attach one uploaded file to a study."""
    find_editable(db, record_id, user)
    return storage.save_upload(db, record_id, file.filename or "file", file.content_type, file.file)


@api.delete("/files/{file_id}", status_code=204)
def delete_file(file_id: int, user: SignedIn, db: Db) -> None:
    """Remove a file from a study."""
    file = storage.get_file(db, file_id)
    if file is None:
        raise HTTPException(404, "File not found.")
    find_editable(db, file["record_id"], user)
    storage.delete_file(db, file_id)


# ---------- admin review ----------


@api.get("/admin/records")
def review_list(
    admin: Admin, db: Db, status: Literal["review", "published", "rejected"] = "review"
) -> list[dict]:
    """List studies with a given status, with each depositor's email, for admins."""
    studies = []
    for row in records.list_records(db, status=status):
        owner = accounts.get_user(db, row["owner_id"]) if row["owner_id"] else None
        studies.append({**to_site(db, row), "depositor": owner["email"] if owner else ""})
    return studies


@api.post("/admin/password-resets", status_code=201)
def create_reset_link(body: ResetRequest, admin: Admin, db: Db) -> dict:
    """Create a one-time reset link for an account, for the admin to send to its owner."""
    token = accounts.create_reset_token(db, body.email)
    if token is None:
        raise HTTPException(404, "No account uses that email.")
    return {"path": f"/reset-password?token={token}", "hours": accounts.RESET_HOURS}


@api.post("/admin/records/{record_id}/approve")
def approve(record_id: int, admin: Admin, db: Db) -> dict:
    """Publish a submitted study, which makes it appear across the site."""
    if find_record(db, record_id, admin)["status"] == "draft":
        raise ValueError("Drafts must be submitted before they can be approved.")
    records.set_status(db, record_id, "published")
    return to_site(db, search.get_record(db, record_id))


@api.post("/admin/records/{record_id}/reject")
def reject(record_id: int, body: ReviewNote, admin: Admin, db: Db) -> dict:
    """Send a study back to its depositor with a note explaining what to fix."""
    find_record(db, record_id, admin)
    records.set_status(db, record_id, "rejected", body.note)
    return to_site(db, search.get_record(db, record_id))


# ---------- the application ----------

app = FastAPI(
    title="File Drawer API",
    description="Search, deposit and review null and inconclusive research results.",
)
app.include_router(api)


@app.exception_handler(ValueError)
def invalid_input(request: Request, error: ValueError) -> JSONResponse:
    """Turn a ValueError from the storage layer into a 422 with its message."""
    return JSONResponse(status_code=422, content={"detail": str(error)})


@app.middleware("http")
async def no_search_indexing(request: Request, call_next):
    """Ask search engines not to index the site while it is a class project."""
    response = await call_next(request)
    response.headers["X-Robots-Tag"] = "noindex, nofollow"
    return response


class SinglePageApp(StaticFiles):
    """Serve the built website, answering page addresses with ``index.html``.

    The React app decides what to show for addresses such as ``/record/5`` in the
    browser, so any path that is not a real file gets ``index.html`` instead of a
    404. Paths under ``api/`` are left alone, so a mistyped API call still gets a 404.
    """

    async def get_response(self, path: str, scope):
        """Return the requested file, or ``index.html`` for a page address."""
        try:
            return await super().get_response(path, scope)
        except StarletteHTTPException as error:
            if error.status_code != 404 or path.startswith("api"):
                raise
            return await super().get_response("index.html", scope)


# Mounted last, so every /api route above is matched first.
if os.environ.get("FILE_DRAWER_FRONTEND"):
    app.mount("/", SinglePageApp(directory=os.environ["FILE_DRAWER_FRONTEND"], html=True))
