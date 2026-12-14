"""Open the File Drawer SQLite database and keep its schema up to date.

All tables live in one SQLite file:

- ``records``: one row per deposited study. A full-text index (``records_fts``)
  is kept in sync with it by triggers, so new and edited studies are searchable
  as soon as they are saved.
- ``files``: the data, code and documents attached to each study.
- ``users`` and ``sessions``: researcher accounts and their log-in sessions.
- ``password_resets``: one-time links for choosing a new password.

The schema version is stored in ``PRAGMA user_version``. When an older database
is opened, :func:`connect` adds the missing columns and rebuilds the search index,
so existing data is kept.
"""

import sqlite3
from pathlib import Path

SCHEMA_VERSION = 2

# Version 1 tables. CREATE TABLE IF NOT EXISTS leaves existing tables untouched.
BASE_TABLES = """
CREATE TABLE IF NOT EXISTS records (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    abstract TEXT NOT NULL,
    authors TEXT NOT NULL DEFAULT '',
    domain TEXT NOT NULL DEFAULT '',
    methodology TEXT NOT NULL DEFAULT '',
    outcome TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    name TEXT NOT NULL,
    affiliation TEXT NOT NULL DEFAULT '',
    orcid TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    iterations INTEGER NOT NULL,
    is_admin INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS password_resets (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS files (
    id INTEGER PRIMARY KEY,
    record_id INTEGER NOT NULL REFERENCES records(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    size INTEGER NOT NULL,
    stored_name TEXT NOT NULL,
    content_type TEXT NOT NULL DEFAULT 'application/octet-stream',
    uploaded_at TEXT NOT NULL DEFAULT (datetime('now'))
);
"""

# Columns added in version 2 to hold everything the deposit form collects.
# The default status is 'published' so records added directly with
# search.add_record (as in scripts and tests) are searchable straight away;
# the website always sets the status explicitly.
RECORD_COLUMNS_V2 = {
    "hypothesis": "TEXT NOT NULL DEFAULT ''",
    "methods": "TEXT NOT NULL DEFAULT ''",
    "keywords": "TEXT NOT NULL DEFAULT ''",
    "n": "INTEGER",
    "replication": "INTEGER NOT NULL DEFAULT 0",
    "flags": "TEXT NOT NULL DEFAULT '[]'",
    "details": "TEXT NOT NULL DEFAULT '{}'",
    "license": "TEXT NOT NULL DEFAULT ''",
    "status": "TEXT NOT NULL DEFAULT 'published'",
    "owner_id": "INTEGER",
    "review_note": "TEXT NOT NULL DEFAULT ''",
    "doi": "TEXT",
    "updated_at": "TEXT",
    "published_at": "TEXT",
}

# The full-text index and the triggers that keep it in sync with `records`.
# It is dropped and rebuilt on upgrade because FTS5 tables cannot gain columns.
SEARCH_INDEX = """
DROP TRIGGER IF EXISTS records_ai;
DROP TRIGGER IF EXISTS records_ad;
DROP TRIGGER IF EXISTS records_au;
DROP TABLE IF EXISTS records_fts;
CREATE VIRTUAL TABLE records_fts USING fts5(
    title, abstract, authors, methodology, hypothesis, keywords, methods,
    content='records', content_rowid='id'
);
CREATE TRIGGER records_ai AFTER INSERT ON records BEGIN
    INSERT INTO records_fts(rowid, title, abstract, authors, methodology,
                            hypothesis, keywords, methods)
    VALUES (new.id, new.title, new.abstract, new.authors, new.methodology,
            new.hypothesis, new.keywords, new.methods);
END;
CREATE TRIGGER records_ad AFTER DELETE ON records BEGIN
    INSERT INTO records_fts(records_fts, rowid, title, abstract, authors, methodology,
                            hypothesis, keywords, methods)
    VALUES ('delete', old.id, old.title, old.abstract, old.authors, old.methodology,
            old.hypothesis, old.keywords, old.methods);
END;
CREATE TRIGGER records_au AFTER UPDATE ON records BEGIN
    INSERT INTO records_fts(records_fts, rowid, title, abstract, authors, methodology,
                            hypothesis, keywords, methods)
    VALUES ('delete', old.id, old.title, old.abstract, old.authors, old.methodology,
            old.hypothesis, old.keywords, old.methods);
    INSERT INTO records_fts(rowid, title, abstract, authors, methodology,
                            hypothesis, keywords, methods)
    VALUES (new.id, new.title, new.abstract, new.authors, new.methodology,
            new.hypothesis, new.keywords, new.methods);
END;
INSERT INTO records_fts(records_fts) VALUES ('rebuild');
"""


def connect(path: str | Path = "file_drawer.db") -> sqlite3.Connection:
    """Open a File Drawer database, creating or upgrading the schema if needed.

    Parameters
    ----------
    path : str or pathlib.Path, optional
        Location of the SQLite file. Use ``":memory:"`` for a temporary database.

    Returns
    -------
    sqlite3.Connection
        An open connection whose rows can be read like dictionaries.

    Notes
    -----
    Side effect: creates the file and its tables if they do not exist, and
    upgrades an older schema in place.
    """
    # check_same_thread=False because FastAPI may open the connection on one
    # worker thread and use it on another within the same request.
    db = sqlite3.connect(str(path), check_same_thread=False)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys=ON")
    db.executescript(BASE_TABLES)
    if db.execute("PRAGMA user_version").fetchone()[0] < SCHEMA_VERSION:
        _upgrade(db)
    return db


def _upgrade(db: sqlite3.Connection) -> None:
    """Add the version 2 columns and rebuild the search index.

    Parameters
    ----------
    db : sqlite3.Connection
        The database to upgrade. Changes are committed.
    """
    existing = {row["name"] for row in db.execute("PRAGMA table_info(records)")}
    for name, definition in RECORD_COLUMNS_V2.items():
        if name not in existing:
            db.execute(f"ALTER TABLE records ADD COLUMN {name} {definition}")
    db.executescript(SEARCH_INDEX)
    db.execute(f"PRAGMA user_version = {SCHEMA_VERSION}")
    db.commit()
