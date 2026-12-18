"""Walk through The File Drawer's Python package, start to finish.

Run it from the repository root after ``pip install .``::

    python examples/walkthrough.py

It uses a temporary in-memory database, so it changes nothing on disk. The steps
mirror what happens on the website: a researcher deposits a study, it waits for
review, an admin approves it, and then anyone can find it with search and filters.
"""

from file_drawer import records
from file_drawer.search import connect, related_records, search_page

STUDIES = [
    {
        "title": "Recalling past charitable acts does not reduce subsequent donations",
        "authors": ["Halvorsen, T.", "Okafor, B."],
        "subfield": "Social psychology",
        "design": "Experiment",
        "outcome": "null",
        "hypothesis": "Recalling a past good deed lowers willingness to donate.",
        "abstract": "We did not detect a difference in donations between conditions.",
        "methods": "Online between-subjects experiment.",
        "keywords": ["moral licensing", "donation"],
        "n": 412,
        "replication": False,
        "flags": ["preregistered", "open-data"],
        "effect": {"metric": "d", "estimate": 0.04, "lo": -0.15, "hi": 0.23},
        "license": "CC BY 4.0",
    },
    {
        "title": "A brief gratitude exercise does not increase charitable giving",
        "authors": ["Lindqvist, M."],
        "subfield": "Social psychology",
        "design": "Survey",
        "outcome": "inconclusive",
        "hypothesis": "Listing things you are grateful for increases donations.",
        "abstract": "The estimate was too uncertain to support or rule out an effect.",
        "methods": "Online survey with a randomized writing task.",
        "keywords": ["gratitude", "donation"],
        "n": 96,
        "replication": False,
        "flags": [],
        "license": "CC0 1.0",
    },
]


def main() -> list[str]:
    """Run the walkthrough and print each step.

    Returns
    -------
    list of str
        Titles found by the final search, so tests can check the example works.
    """
    db = connect(":memory:")
    researcher_id = 1  # on the website, the id of the signed-in researcher's account

    print("1. A researcher deposits two studies. They wait for an admin's review.")
    ids = [records.create_record(db, study, researcher_id, "review") for study in STUDIES]
    print(f"   Searchable now: {search_page(db, q='donation')['total']} studies")

    print("2. An admin approves them, which publishes them.")
    for record_id in ids:
        records.set_status(db, record_id, "published")

    print("3. Anyone can search them. Has anyone tested whether doing good lowers donations?")
    page = search_page(db, q="donation", filters={"outcome": ["null"]})
    titles = [study["title"] for study in page["results"]]
    for title in titles:
        print(f"   - {title}")
    print(f"   Outcome filter counts: {page['facets']['outcome']}")

    print("4. Each study page also suggests related studies (shared keywords or subfield).")
    first = dict(db.execute("SELECT * FROM records WHERE id = ?", (ids[0],)).fetchone())
    for study in related_records(db, first):
        print(f"   - {study['title']}")
    db.close()
    return titles


if __name__ == "__main__":
    main()
