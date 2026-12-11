import pytest
from file_drawer.search import connect, add_record, get_record, search_records


# smoke test! 
def test_empty_database_search():
    """
    author: AseelR
    reviewer: AbhirajS
    category: smoke test
    test justification: want to check that searching an empty repository works
    without crashing --> we expect an empty repository should return an empty list
    """
    # connect fxn creates a database, and `path= ":memory:"`` makes a tmp local db
    db = connect(":memory:")
    assert search_records(db) == [] #should return empty list 
    db.close()



# one shot test
def test_keyword_search():
    """
    author: AseelR
    reviewer: AbhirajS
    category: one-shot test
    test justification: simple check that searching for a specific keyword returns 
    the research record we would expect
    """
    db = connect(":memory:")
    add_record(db, title="neural connectivity", abstract="analysis of neural recordings")
    add_record(db, title="climate Research", abstract="some analysis of city temperatures")
    results = search_records(db, q="neural")
    assert len(results) == 1 # check that one record was returned 
    # edit: also ensure its the right record 
    assert results[0]["title"] == "neural connectivity" 
    db.close()


# edge test! 
def test_empty_title():
    """
    author: AseelR
    reviewer: AbhirajS
    category: edge test
    test justification: some metadata is required when adding an entry, i.e., a title. 
    I want to check that submitting an empty title raises a ValueError 
    instead of storing a problematic research record 
    """
    db = connect(":memory:")

    # check if adding the invalid record raises a value error 
    with pytest.raises(ValueError): 
        add_record(db, title="", abstract="Some research")

    # again check that db remains empty
    assert search_records(db) == []
    db.close()


# pattern test 
def test_outcome_filter_case_insensitive():
    """
    author: AseelR
    reviewer: AbhirajS
    category: pattern test
    test justification: outcome filtering should behave consistently regardless of capitalization in the user's filter input.
    """
    db = connect(":memory:")
    add_record(db, title="study1", abstract="super cool research", outcome="Inconclusive") 
    add_record(db, title="study2", abstract="super duper cool research", outcome="Null Result")

    for outcome in ["inconclusive", "inconclusive", "INCONCLUSIVE"]:
        results = search_records(db, outcome=outcome)
        assert len(results) == 1
        assert results[0]["title"] == "study1"

    db.close()


