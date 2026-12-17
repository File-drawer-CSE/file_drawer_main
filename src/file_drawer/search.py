"""Add, fetch and search research records.

Text search uses SQLite's FTS5 full-text index (see :mod:`file_drawer.database`).
Search terms are combined with AND, so every term must appear somewhere in the
record. Only published records are returned unless a caller asks otherwise, so
studies waiting for review never show up in public results.

Two levels of search are offered:

- :func:`search_records` returns a plain list of matching records. It is the
  simple programming interface.
- :func:`search_page` returns one page of results plus the filter counts the
  website shows in its sidebar.
"""

import json
import re
import sqlite3
from collections import Counter

from .database import connect

__all__ = [
    "connect",
    "add_record",
    "get_record",
    "search_records",
    "search_page",
    "recent_records",
    "related_records",
    "repository_stats",
]

# Relative importance of each indexed column when ranking results, in the
# column order of records_fts: title, abstract, authors, methodology,
# hypothesis, keywords, methods.
RANK_WEIGHTS = "4.0, 1.0, 2.0, 1.0, 3.0, 2.0, 1.0"

# Which index column each search scope looks in. "all" searches every column.
SCOPE_COLUMNS = {"title": "title", "author": "authors", "hypothesis": "hypothesis"}

# Openness tags that can be used as filters. Others, such as "preprint", are only displayed.
FILTERABLE_FLAGS = ("preregistered", "open-data", "open-materials")


def add_record(
    db: sqlite3.Connection,
    *,
    title: str,
    abstract: str,
    authors: str = "",
    domain: str = "",
    methodology: str = "",
    outcome: str = "",
) -> dict:
    """Store a published research record.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database from :func:`connect`.
    title, abstract : str
        Required text describing the study.
    authors, domain, methodology, outcome : str, optional
        Author names, subfield, study design and outcome label.

    Returns
    -------
    dict
        The stored record, including its new ``id``.

    Raises
    ------
    ValueError
        If the title or abstract is blank.

    Notes
    -----
    Side effect: inserts and commits a row. The search index updates automatically.
    """
    if not title.strip() or not abstract.strip():
        raise ValueError("Title and abstract are required")
    with db:
        cursor = db.execute(
            """INSERT INTO records(title, abstract, authors, domain, methodology, outcome)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (
                title.strip(),
                abstract.strip(),
                authors.strip(),
                domain.strip(),
                methodology.strip(),
                outcome.strip(),
            ),
        )
    return get_record(db, cursor.lastrowid)


def get_record(db: sqlite3.Connection, record_id: int) -> dict | None:
    """Fetch one record by id, whatever its review status.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    record_id : int
        The record's id.

    Returns
    -------
    dict or None
        The record's columns, or None if no record has that id.
    """
    row = db.execute("SELECT * FROM records WHERE id = ?", (record_id,)).fetchone()
    return dict(row) if row else None


def search_records(
    db: sqlite3.Connection,
    *,
    q: str = "",
    domain: str | list[str] = "",
    methodology: str | list[str] = "",
    outcome: str | list[str] = "",
    status: str = "published",
    limit: int = 20,
    offset: int = 0,
) -> list[dict]:
    """Search record text and filter by subfield, design and outcome.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    q : str, optional
        Words to search for. Blank lists every record, newest first.
    domain, methodology, outcome : str or list of str, optional
        Keep only records whose field equals one of these values (case-insensitive).
    status : str, optional
        Review status to return. Defaults to "published", which is what the public sees.
    limit : int, optional
        Maximum number of records to return, 1 to 100.
    offset : int, optional
        Number of matching records to skip, for paging.

    Returns
    -------
    list of dict
        Matching records, best match first (or newest first for a blank query).

    Raises
    ------
    ValueError
        If ``limit`` or ``offset`` is out of range.
    """
    if not 1 <= limit <= 100 or offset < 0:
        raise ValueError("limit must be 1..100 and offset must be nonnegative")
    sql, args = _text_query(q, status=status)
    for column, wanted in (("domain", domain), ("methodology", methodology), ("outcome", outcome)):
        values = [v.strip() for v in ([wanted] if isinstance(wanted, str) else wanted) if v.strip()]
        if values:
            placeholders = ", ".join("?" * len(values))
            sql += f" AND r.{column} COLLATE NOCASE IN ({placeholders})"
            args += values
    sql += " ORDER BY score ASC, r.id DESC LIMIT ? OFFSET ?"
    return [dict(row) for row in db.execute(sql, [*args, limit, offset])]


def search_page(
    db: sqlite3.Connection,
    *,
    q: str = "",
    scope: str = "all",
    filters: dict[str, list[str]] | None = None,
    sort: str = "relevance",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    """Return one page of published results plus filter counts, for the website.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    q : str, optional
        Words to search for. Blank matches every published record.
    scope : str, optional
        Where to look: "all", "title", "author", "hypothesis" or "doi".
    filters : dict of str to list of str, optional
        Selected filter values, keyed by facet: "outcome", "subfield", "design",
        "open" (openness tags) or "year". A record passes a facet if it has any
        of the selected values.
    sort : str, optional
        "relevance" (best match), "newest" or "sample" (largest N first).
    page, page_size : int, optional
        Which page to return and how many records are on a page.

    Returns
    -------
    dict
        ``results`` (records on this page), ``total`` (number of matches) and
        ``facets``, which maps each facet to a list of ``{"value", "count"}``.
        A facet's counts ignore that facet's own selection, so users can still
        see and pick the other options.
    """
    filters = {key: values for key, values in (filters or {}).items() if values}
    matches = _matching_records(db, q, scope)
    everything = matches if not q.strip() else _matching_records(db, "", "all")

    def passes(record, ignore=None):
        return all(
            set(_facet_values(record, key)) & set(values)
            for key, values in filters.items()
            if key != ignore
        )

    facets = {}
    for key in ("outcome", "subfield", "design", "open", "year"):
        # Start every known value at zero so empty options still appear.
        counts = Counter({v: 0 for r in everything for v in _facet_values(r, key)})
        counts.update(v for r in matches if passes(r, ignore=key) for v in _facet_values(r, key))
        facets[key] = [{"value": v, "count": c} for v, c in counts.items()]

    results = [r for r in matches if passes(r)]
    # Results arrive best match first; "relevance" keeps that order. A blank
    # search has no relevance, so it falls back to newest first.
    if sort == "sample":
        results.sort(key=lambda r: r["n"] or 0, reverse=True)
    elif sort == "newest" or not q.strip():
        results.sort(key=lambda r: r["published_at"] or r["created_at"], reverse=True)
    start = (max(page, 1) - 1) * page_size
    return {
        "results": results[start : start + page_size],
        "total": len(results),
        "facets": facets,
    }


def recent_records(db: sqlite3.Connection, limit: int = 3) -> list[dict]:
    """Return the most recently published records.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    limit : int, optional
        How many records to return.

    Returns
    -------
    list of dict
        Published records, newest first.
    """
    rows = db.execute(
        """SELECT * FROM records WHERE status = 'published'
           ORDER BY coalesce(published_at, created_at) DESC, id DESC LIMIT ?""",
        (limit,),
    )
    return [dict(row) for row in rows]


def related_records(db: sqlite3.Connection, record: dict, limit: int = 3) -> list[dict]:
    """Find published records that share keywords or a subfield with ``record``.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    record : dict
        The record to find neighbours for, as returned by :func:`get_record`.
    limit : int, optional
        How many records to return.

    Returns
    -------
    list of dict
        Related records, most related first. Each shared keyword scores 2 and a
        shared subfield scores 1; records that share neither are left out.
    """
    keywords = set(_split_keywords(record["keywords"]))
    scored = []
    for other in _matching_records(db, "", "all"):
        if other["id"] == record["id"]:
            continue
        score = 2 * len(keywords & set(_split_keywords(other["keywords"])))
        score += other["domain"] == record["domain"]
        if score:
            scored.append((score, other))
    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [other for _, other in scored[:limit]]


def repository_stats(db: sqlite3.Connection) -> dict:
    """Summarise the published records for the home page.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.

    Returns
    -------
    dict
        ``studies`` (count), ``participants`` (sum of N), ``preregistered``
        (count) and ``subfieldCounts`` (studies per subfield).
    """
    published = _matching_records(db, "", "all")
    return {
        "studies": len(published),
        "participants": sum(r["n"] or 0 for r in published),
        "preregistered": sum("preregistered" in json.loads(r["flags"]) for r in published),
        "subfieldCounts": dict(Counter(r["domain"] for r in published if r["domain"])),
    }


def _text_query(q: str, scope: str = "all", status: str = "published") -> tuple[str, list]:
    """Build the SELECT for a text search, before filters, ordering and paging.

    Parameters
    ----------
    q : str
        The user's search text. Only word characters are kept, and each word is
        quoted, so user input can never change the shape of the FTS query.
    scope : str, optional
        Search scope; see :data:`SCOPE_COLUMNS`.
    status : str, optional
        Review status to keep.

    Returns
    -------
    tuple of (str, list)
        SQL selecting ``r.*`` and a ``score`` (lower is better), and its arguments.
    """
    terms = re.findall(r"\w+", q, flags=re.UNICODE)[:20]
    if not terms:
        return "SELECT r.*, 0 AS score FROM records AS r WHERE r.status = ?", [status]
    match = " AND ".join(f'"{term}"' for term in terms)
    if scope in SCOPE_COLUMNS:
        match = f"{{{SCOPE_COLUMNS[scope]}}} : ({match})"
    sql = f"""SELECT r.*, bm25(records_fts, {RANK_WEIGHTS}) AS score
              FROM records_fts JOIN records AS r ON r.id = records_fts.rowid
              WHERE records_fts MATCH ? AND r.status = ?"""
    return sql, [match, status]


def _matching_records(db: sqlite3.Connection, q: str, scope: str) -> list[dict]:
    """Return every published record matching ``q``, best match first.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    q : str
        Search text; blank matches everything.
    scope : str
        Search scope. "doi" looks for an exact DOI rather than searching text.

    Returns
    -------
    list of dict
        Matching published records.
    """
    if scope == "doi" and q.strip():
        sql = "SELECT *, 0 AS score FROM records WHERE status = 'published' AND doi = ?"
        return [dict(row) for row in db.execute(sql, (q.strip(),))]
    sql, args = _text_query(q, scope)
    return [dict(row) for row in db.execute(sql + " ORDER BY score ASC, r.id DESC", args)]


def _facet_values(record: dict, facet: str) -> list[str]:
    """Return the values a record has for one sidebar filter.

    Parameters
    ----------
    record : dict
        A row from the records table.
    facet : str
        "outcome", "subfield", "design", "open" or "year".

    Returns
    -------
    list of str
        Usually one value; "open" can have several (or none).
    """
    if facet == "open":
        flags = [f for f in json.loads(record["flags"]) if f in FILTERABLE_FLAGS]
        return flags + (["replication"] if record["replication"] else [])
    if facet == "year":
        return [(record["published_at"] or record["created_at"])[:4]]
    column = {"outcome": "outcome", "subfield": "domain", "design": "methodology"}[facet]
    return [record[column]] if record[column] else []


def _split_keywords(text: str) -> list[str]:
    """Split a stored comma-separated keyword string into lower-case keywords."""
    return [k.strip().lower() for k in text.split(",") if k.strip()]
