"""HW3 tests for the studies the website shows.

These first checked the sample file the website was built from. Now that the
website reads real deposits from the database through the API, they check the
same things against the API instead.
"""

import pytest

from conftest import STUDY, publish

OUTCOMES = ["null", "inconclusive", "underpowered", "stopped-early"]


@pytest.fixture
def published(researcher, admin):
    """Two approved studies, so the website has something to show."""
    publish(researcher, admin)
    publish(
        researcher, admin, title="Power posing does not change risk taking", outcome="inconclusive"
    )


## Smoke Test
def test_records_load(published, visitor):
    """
    author: mjschneider42
    reviewer: lth-uw
    category: smoke test
    summary: I am making a smoke test to test that the website's search loads at least one approved study from the database. If it does not, no page can show any studies. The limitation of this test is that we will only know whether studies load, not whether every field inside them is correct.
    """
    records = visitor.get("/api/records").json()["results"]
    assert len(records) > 0


## One-Shot Test
def test_first_record(published, visitor):
    """
    author: mjschneider42
    reviewer: lth-uw
    category: one-shot test
    summary: I am making a one-shot test to test the first deposited study, which the website shows when someone opens record 1.
    """
    first = visitor.get("/api/records/1").json()
    assert first["id"] == 1
    assert first["title"] == STUDY["title"]
    assert first["outcome"] == "null"
    assert first["n"] == 412


## Edge Test
def test_record_ids(published, visitor):
    """
    author: mjschneider42
    reviewer: lth-uw
    category: edge test
    summary: I am making an edge test to test the record IDs, which the website uses to open a record's page. Records are numbered starting at 1, so ID 1 should exist. IDs that were never given out, like 0 or 99999, should not belong to any record. If someone visits one of those, the website should show a "Not found" page instead of a study.
    """
    assert visitor.get("/api/records/1").status_code == 200
    assert visitor.get("/api/records/0").status_code == 404
    assert visitor.get("/api/records/99999").status_code == 404


## Pattern Test
def test_records_pattern(published, visitor):
    """
    author: mjschneider42
    reviewer: lth-uw
    category: pattern test
    summary: I am making a pattern test to test that every study the website shows follows the same format. Every study should have a title, authors and a subfield, and its outcome should be one of the four outcomes the website knows how to label.
    """
    for record in visitor.get("/api/records").json()["results"]:
        assert record["title"]
        assert record["authors"]
        assert record["subfield"]
        assert record["outcome"] in OUTCOMES
