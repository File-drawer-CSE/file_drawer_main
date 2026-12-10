import json
import re

# The website is written in JavaScript, so these tests check the files the website is built from since I'm not sure 
# what to check for the site itself, but once there are actual records these will help.
FRONTEND = "frontend/"
records = json.load(open(FRONTEND + "src/data/records.json"))


## Smoke Test
# I am making a smoke test to test that the sample data file records.json loads at least one record. 
# If it is missing or broken, no page can show any studies. The limitation of this test is
# that we will only know whether the file loads, not whether the records inside it are correct. Once we have actual 
# records this will need to be changed to fit whatever record upload and maintenance structure we have
def test_records_load():
        """
    author: mjschneider42
    reviewer: lth-uw
    category: smoke test
    """
    assert len(records) > 0


## One-Shot Test
# I am making a one-shot test to test the first sample record, which the website shows when someone opens record 1.
# I already know what this record should say, so I will confirm that its ID, title, outcome and number of participants
# are stored as expected.
def test_first_record():
            """
    author: mjschneider42
    reviewer: lth-uw
    category: one-shot test
    """
    first = records[0]
    assert first["id"] == 1
    assert first["title"] == "Recalling past charitable acts does not reduce subsequent donations"
    assert first["outcome"] == "null"
    assert first["n"] == 412


## Edge Test
# I am making an edge test to test the record IDs, which the website uses to open a record's page. Records are numbered
# starting at 1, so ID 1 should exist. IDs that were never given out, like 0 or 99999, should not belong to any record.
# If someone visits one of those, the website should show a "Not found" page instead of a study.
def test_record_ids():
            """
    author: mjschneider42
    reviewer: lth-uw
    category: edge test
    """
    ids = []
    for record in records:
        ids.append(record["id"])
    assert 1 in ids
    assert 0 not in ids
    assert 99999 not in ids


## Pattern Test
# I am making a pattern test to test that every sample record follows the same format. 
# Every record should have a title, authors and a subfield, and its outcome should be
# one of the four outcomes the website knows how to label.
def test_records_pattern():
            """
    author: mjschneider42
    reviewer: lth-uw
    category: pattern test
    """
    outcomes = ["null", "inconclusive", "underpowered", "stopped-early"]
    for record in records:
        assert "title" in record
        assert "authors" in record
        assert "subfield" in record
        assert record["outcome"] in outcomes
