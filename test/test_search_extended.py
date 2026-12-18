"""Tests for schema upgrades and the website's search page in file_drawer.search."""

import sqlite3

import pytest

from file_drawer.search import add_record, connect, search_page, search_records


@pytest.fixture
def db():
    """An empty in-memory database, closed again after each test."""
    db = connect(":memory:")
    yield db
    db.close()


def test_old_database_is_upgraded_and_keeps_its_records(tmp_path):
    path = tmp_path / "old.db"
    old = sqlite3.connect(path)
    old.execute(
        "CREATE TABLE records (id INTEGER PRIMARY KEY, title TEXT NOT NULL, "
        "abstract TEXT NOT NULL, authors TEXT NOT NULL DEFAULT '', "
        "domain TEXT NOT NULL DEFAULT '', methodology TEXT NOT NULL DEFAULT '', "
        "outcome TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')))"
    )
    old.execute("INSERT INTO records(title, abstract) VALUES ('Old study', 'kept after upgrade')")
    old.commit()
    old.close()

    db = connect(path)
    assert db.execute("PRAGMA user_version").fetchone()[0] == 2
    assert [r["title"] for r in search_records(db, q="upgrade")] == ["Old study"]
    db.close()


def test_unpublished_records_are_not_searchable(db):
    record = add_record(db, title="Pending study", abstract="waiting for review")
    db.execute("UPDATE records SET status = 'review' WHERE id = ?", (record["id"],))
    assert search_records(db, q="pending") == []
    assert len(search_records(db, q="pending", status="review")) == 1


def test_filters_accept_several_values(db):
    for outcome in ("null", "inconclusive", "underpowered"):
        add_record(db, title=outcome, abstract="a study", outcome=outcome)
    assert len(search_records(db, outcome=["null", "underpowered"])) == 2


def test_facet_counts_ignore_their_own_selection(db):
    add_record(db, title="A", abstract="x", domain="Social psychology", outcome="null")
    add_record(db, title="B", abstract="x", domain="Social psychology", outcome="inconclusive")
    add_record(db, title="C", abstract="x", domain="Health psychology", outcome="null")

    page = search_page(db, filters={"outcome": ["null"]})
    assert page["total"] == 2
    # Outcome counts still show both options, so users can widen their selection...
    assert {"value": "inconclusive", "count": 1} in page["facets"]["outcome"]
    # ...while other facets count only records that pass the outcome filter.
    assert {"value": "Social psychology", "count": 1} in page["facets"]["subfield"]


def test_sorting_and_paging(db):
    for title, n in (("small", 20), ("large", 900), ("medium", 150)):
        record = add_record(db, title=title, abstract="a study")
        db.execute("UPDATE records SET n = ? WHERE id = ?", (n, record["id"]))

    by_sample = search_page(db, sort="sample")["results"]
    assert [r["title"] for r in by_sample] == ["large", "medium", "small"]
    newest_first = search_page(db, sort="newest", page=2, page_size=2)
    assert [r["title"] for r in newest_first["results"]] == ["small"]
    assert newest_first["total"] == 3
