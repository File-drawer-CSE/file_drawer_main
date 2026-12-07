"""SQLite-backed research records, full-text search, and metadata filtering."""

import re
import sqlite3
from pathlib import Path


def connect(path: str | Path = "file_drawer.db") -> sqlite3.Connection:
    """Open a database and create the schema if needed."""
    db = sqlite3.connect(str(path))
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys=ON")
    db.executescript("""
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
        CREATE VIRTUAL TABLE IF NOT EXISTS records_fts USING fts5(
            title, abstract, authors, methodology,
            content='records', content_rowid='id'
        );
        CREATE TRIGGER IF NOT EXISTS records_ai AFTER INSERT ON records BEGIN
            INSERT INTO records_fts(rowid, title, abstract, authors, methodology)
            VALUES (new.id, new.title, new.abstract, new.authors, new.methodology);
        END;
        CREATE TRIGGER IF NOT EXISTS records_ad AFTER DELETE ON records BEGIN
            INSERT INTO records_fts(records_fts, rowid, title, abstract, authors, methodology)
            VALUES ('delete', old.id, old.title, old.abstract, old.authors, old.methodology);
        END;
        CREATE TRIGGER IF NOT EXISTS records_au AFTER UPDATE ON records BEGIN
            INSERT INTO records_fts(records_fts, rowid, title, abstract, authors, methodology)
            VALUES ('delete', old.id, old.title, old.abstract, old.authors, old.methodology);
            INSERT INTO records_fts(rowid, title, abstract, authors, methodology)
            VALUES (new.id, new.title, new.abstract, new.authors, new.methodology);
        END;
    """)
    return db


def add_record(db: sqlite3.Connection, *, title: str, abstract: str,
               authors: str = "", domain: str = "", methodology: str = "",
               outcome: str = "") -> dict:
    """Store a public research record. Indexing happens automatically."""
    if not title.strip() or not abstract.strip():
        raise ValueError("Title and abstract are required")
    with db:
        cursor = db.execute(
            """INSERT INTO records(title, abstract, authors, domain, methodology, outcome)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (title.strip(), abstract.strip(), authors.strip(), domain.strip(),
             methodology.strip(), outcome.strip()),
        )
    return get_record(db, cursor.lastrowid)


def get_record(db: sqlite3.Connection, record_id: int) -> dict | None:
    row = db.execute("SELECT * FROM records WHERE id = ?", (record_id,)).fetchone()
    return dict(row) if row else None


def search_records(db: sqlite3.Connection, *, q: str = "", domain: str = "",
                   methodology: str = "", outcome: str = "",
                   limit: int = 20, offset: int = 0) -> list[dict]:
    """Search text with FTS5; combine with exact, case-insensitive filters.

    Plain input is tokenized and safely quoted before passing to MATCH.
    Terms use AND semantics, so all entered terms must appear somewhere.
    Blank queries browse all records (newest first).
    """
    if not 1 <= limit <= 100 or offset < 0:
        raise ValueError("limit must be 1..100 and offset must be nonnegative")

    terms = re.findall(r"\w+", q, flags=re.UNICODE)[:20]
    args: list = []
    if terms:
        sql = """SELECT r.*, bm25(records_fts, 4.0, 1.0, 1.0, 2.0) AS score
                 FROM records_fts JOIN records AS r ON r.id = records_fts.rowid
                 WHERE records_fts MATCH ?"""
        args.append(" AND ".join('"' + t + '"' for t in terms))
    else:
        sql = "SELECT r.*, NULL AS score FROM records AS r WHERE 1=1"

    for field, value in (("domain", domain), ("methodology", methodology), ("outcome", outcome)):
        if value.strip():
            sql += f" AND r.{field} = ? COLLATE NOCASE"
            args.append(value.strip())
    sql += " ORDER BY score ASC, r.id DESC" if terms else " ORDER BY r.id DESC"
    sql += " LIMIT ? OFFSET ?"
    return [dict(row) for row in db.execute(sql, [*args, limit, offset]).fetchall()]
