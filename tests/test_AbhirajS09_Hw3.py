from file_drawer.search import connect, add_record, get_record, search_records

### Smoke Test (A basic test to see if a function either works or does not work.)
# I am making a smoke test to test the functionality of the connect() function in the search.py file. The connect() function establishes the database. If the connect() function does not create the database, then the add_record(), get_record(), and search_records() functions will not work. The limitation of this test is that we will not know what exactly failed if it does fail, but whether it passes or fails. 
def test_connect():
    test_db = connect(path= ":memory:")
    test_db.close()

### One-Shot Test (A test to see if a function is working as intended with one particular result in mind based on a specific input.)
# I am making a one-shot test to test the functionality of the add_record() function in the search.py file. The add_record() function adds a record to the database. I will confirm that the things that we are adding into add_record() function are effectively being stored.
def test_add_record():
    test_datab = connect(path= ":memory:")
    dict_i = add_record(db= test_datab, title= "Megladon", abstract="soup", authors="Paul Bettany", domain="DomainExpansion", methodology="Gojo", outcome="Rip Sukuna")
    dict_f = {"title": "Megladon", "abstract": "soup", "authors": "Paul Bettany", "domain": "DomainExpansion", "methodology": "Gojo", "outcome": "Rip Sukuna"}
    assert dict_i["title"] == dict_f["title"]
    assert dict_i["abstract"] == dict_f["abstract"]
    assert dict_i["authors"] == dict_f["authors"]
    assert dict_i["domain"] == dict_f["domain"]
    assert dict_i["methodology"] == dict_f["methodology"]
    assert dict_i["outcome"] == dict_f["outcome"]
    test_datab.close()


### Edge Test (A test that establishes the outer boundary of what the function can do.)
# I am making an edge test to test the functionality of the get_record() function in the search.py file. The get_record() function parses through the database to get the specific record with a specific ID. If the record exists, it returns a dictionary with the record. But if the record does not exist, then it should return None. If we use the edge test for this function, all inputs that represent record IDs that don't exist should return None.
def test_get_record():
    test_database = connect(path= ":memory:") 
    dict1 = add_record(db= test_database, title= "Hi", abstract="This is abstract", authors="Panda", domain="King of the world", methodology="I work hard", outcome="We did it!")
    dict2 = add_record(db= test_database, title= "Christmas", abstract= "New Years", authors= "Easter", domain= "Halloween", methodology= "Diwali", outcome= "Thanksgiving")
    research_id = dict1["id"]
    research_id2 = dict2["id"]
    assert get_record(db= test_database, record_id=research_id) == dict1
    assert get_record(db= test_database, record_id= research_id2) == dict2
    assert get_record(db= test_database, record_id= 3) is None
    assert get_record(db= test_database, record_id= -100) is None
    assert get_record(db= test_database, record_id= 0) is None
    test_database.close()

### Pattern Test (A test for functions to verify particularly behavior over different inputs.)
# I am making a pattern test to test the functionality of domain filtering within the search_records() function. The search_records() function searches records using keywords and filters and returns a list of dictionaries. If I assign a specific domain filter, all results should have the same domain but all other characteristics may be different. 
def test_search_records():
    test_dbase = connect(path= ":memory:")
    add_record(db= test_dbase, title= "Kansas", abstract= "Gibraltar", authors= "Alexi Lalas", domain= "Science", methodology= "method", outcome= "yes")
    add_record(db= test_dbase, title= "Germany", abstract= "Letters", authors= "Scooby Doo", domain= "Science", methodology= "pepsi", outcome= "Prada")
    add_record(db= test_dbase, title= "Spongebob", abstract= "Patrick", authors= "Mr. Krabs", domain= "Math", methodology= "24", outcome= "25")
    add_record(db= test_dbase, title= "Goku", abstract= "Vegeta", authors= "Krillin", domain= "English", methodology= "Gohan", outcome= "Frieza")
    add_record(db= test_dbase, title= "Naruto", abstract= "Sasuke", authors= "Itachi", domain= "History", methodology= "Madara", outcome= "Obito")
    search_results1 = search_records(db= test_dbase, domain= "Science")
    search_results2 = search_records(db= test_dbase, domain= "Math")
    assert len(search_results1) == 2
    assert len(search_results2) == 1
    assert search_results1[0]["domain"] == "Science"
    assert search_results1[1]["domain"] == "Science"
    assert search_results2[0]["domain"] == "Math"
    test_dbase.close()