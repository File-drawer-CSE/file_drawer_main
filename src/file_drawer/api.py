"""Minimal JSON API for a JavaScript or React frontend.

Run with: uvicorn file_drawer.api:app --reload
"""
import os
from contextlib import contextmanager

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .search import add_record, connect, get_record, search_records

app = FastAPI(title="File Drawer API")
# Local frontend development; restrict origins for deployed applications.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173",
                   "http://127.0.0.1:3000", "http://127.0.0.1:5173"],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class RecordInput(BaseModel):
    title: str = Field(min_length=1, max_length=250)
    abstract: str = Field(min_length=1)
    authors: str = ""
    domain: str = ""
    methodology: str = ""
    outcome: str = ""


@contextmanager
def database():
    db = connect(os.environ.get("FILE_DRAWER_DB", "file_drawer.db"))
    try:
        yield db
    finally:
        db.close()


@app.get("/records")
def list_records(q: str = "", domain: str = "", methodology: str = "",
                 outcome: str = "", limit: int = Query(20, ge=1, le=100),
                 offset: int = Query(0, ge=0)):
    with database() as db:
        return search_records(db, q=q, domain=domain, methodology=methodology,
                              outcome=outcome, limit=limit, offset=offset)


@app.get("/records/{record_id}")
def read_record(record_id: int):
    with database() as db:
        record = get_record(db, record_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Research record not found")
    return record


@app.post("/records", status_code=201)
def create_record(record: RecordInput):
    # Prototype only: add authentication and authorization before public deployment.
    with database() as db:
        try:
            return add_record(db, **record.model_dump())
        except ValueError as error:
            raise HTTPException(status_code=422, detail=str(error)) from error
