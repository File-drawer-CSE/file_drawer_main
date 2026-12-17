"""Save, review and delete deposited studies, and convert them for the website.

The website describes a study with names such as ``subfield`` and ``design``
and nested values such as the effect estimate. The database keeps the original
column names (``domain``, ``methodology``) and stores nested values as JSON.
:func:`to_columns` and :func:`to_site` translate between the two.

A study moves through these review statuses::

    draft --submit--> review --approve--> published
                        |
                        +-----reject----> rejected --edit and resubmit--> review
"""

import json
import sqlite3

STATUSES = ("draft", "review", "published", "rejected")


def to_columns(study: dict) -> dict:
    """Convert a study from the deposit form into database column values.

    Parameters
    ----------
    study : dict
        Fields from the deposit form: title, authors (list), subfield, design,
        outcome, hypothesis, abstract, methods, keywords (list), n, replication,
        flags (list), effect, power, prereg, otherFiles and license.

    Returns
    -------
    dict
        Column name to value, ready to insert into the ``records`` table.
    """
    details = {key: study.get(key) for key in ("effect", "power", "prereg", "otherFiles")}
    return {
        "title": study["title"].strip(),
        "abstract": study["abstract"].strip(),
        "authors": "\n".join(a.strip() for a in study["authors"] if a.strip()),
        "domain": study["subfield"],
        "methodology": study["design"].strip(),
        "outcome": study["outcome"],
        "hypothesis": study["hypothesis"].strip(),
        "methods": study["methods"].strip(),
        "keywords": ", ".join(k.strip() for k in study["keywords"] if k.strip()),
        "n": study["n"],
        "replication": int(study["replication"]),
        "flags": json.dumps(study["flags"]),
        "details": json.dumps(details),
        "license": study["license"],
    }


def to_site(row: dict, files: list[dict]) -> dict:
    """Convert a database row into the study shape the website displays.

    Parameters
    ----------
    row : dict
        A row from the ``records`` table.
    files : list of dict
        The study's attached files, from :func:`file_drawer.storage.list_files`.

    Returns
    -------
    dict
        The study, with lists for authors and keywords and the nested effect,
        power and preregistration details unpacked.
    """
    details = json.loads(row["details"])
    return {
        "id": row["id"],
        "title": row["title"],
        "authors": [a for a in row["authors"].split("\n") if a],
        "subfield": row["domain"],
        "design": row["methodology"],
        "outcome": row["outcome"],
        "hypothesis": row["hypothesis"],
        "abstract": row["abstract"],
        "methods": row["methods"],
        "keywords": [k.strip() for k in row["keywords"].split(",") if k.strip()],
        "n": row["n"],
        "replication": bool(row["replication"]),
        "flags": json.loads(row["flags"]),
        "effect": details.get("effect"),
        "power": details.get("power"),
        "prereg": details.get("prereg"),
        "otherFiles": details.get("otherFiles") or "",
        "license": row["license"],
        "doi": row["doi"],
        "status": row["status"],
        "reviewNote": row["review_note"],
        "ownerId": row["owner_id"],
        # The date shown to readers: when it was published, or else when it was created.
        "deposited": (row["published_at"] or row["created_at"])[:10],
        "updated": row["updated_at"] or row["created_at"],
        "files": files,
    }


def create_record(db: sqlite3.Connection, study: dict, owner_id: int, status: str) -> int:
    """Store a new study.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    study : dict
        Deposit form fields; see :func:`to_columns`.
    owner_id : int
        Id of the user depositing it.
    status : str
        "draft" or "review".

    Returns
    -------
    int
        The new study's id.

    Notes
    -----
    Side effect: inserts and commits a row, which also indexes it for search.
    """
    columns = {**to_columns(study), "owner_id": owner_id, "status": status}
    names = ", ".join(columns)
    placeholders = ", ".join("?" * len(columns))
    with db:
        cursor = db.execute(
            f"INSERT INTO records ({names}, updated_at) VALUES ({placeholders}, datetime('now'))",
            list(columns.values()),
        )
    return cursor.lastrowid


def update_record(db: sqlite3.Connection, record_id: int, study: dict, status: str) -> None:
    """Replace a study's details and set its status.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    record_id : int
        The study to change.
    study : dict
        Deposit form fields; see :func:`to_columns`.
    status : str
        The status to save it with.

    Notes
    -----
    Side effect: updates and commits the row. The search index is updated by a trigger.
    """
    columns = {**to_columns(study), "status": status}
    assignments = ", ".join(f"{name} = ?" for name in columns)
    with db:
        db.execute(
            f"UPDATE records SET {assignments}, updated_at = datetime('now') WHERE id = ?",
            [*columns.values(), record_id],
        )


def set_status(db: sqlite3.Connection, record_id: int, status: str, note: str = "") -> None:
    """Move a study to a new review status.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    record_id : int
        The study to change.
    status : str
        One of :data:`STATUSES`.
    note : str, optional
        The reviewer's message to the depositor, e.g. why it was rejected.

    Raises
    ------
    ValueError
        If ``status`` is not a known status.

    Notes
    -----
    Side effect: commits the change. Publishing records the publication time,
    which is what puts the study at the top of "newest" lists.
    """
    if status not in STATUSES:
        raise ValueError(f"Unknown status: {status}")
    with db:
        db.execute(
            """UPDATE records SET status = ?, review_note = ?, updated_at = datetime('now'),
                      published_at = CASE WHEN ? = 'published'
                                          THEN coalesce(published_at, datetime('now'))
                                          ELSE published_at END
               WHERE id = ?""",
            (status, note.strip(), status, record_id),
        )


def delete_record(db: sqlite3.Connection, record_id: int) -> None:
    """Delete a study's row. Its file rows are removed by the database cascade.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    record_id : int
        The study to delete.

    Notes
    -----
    Side effect: commits the deletion and removes the study from the search
    index. Delete the files on disk first with
    :func:`file_drawer.storage.delete_record_files`.
    """
    with db:
        db.execute("DELETE FROM records WHERE id = ?", (record_id,))


def list_records(
    db: sqlite3.Connection, *, owner_id: int | None = None, status: str | None = None
) -> list[dict]:
    """List studies by owner and/or status, most recently changed first.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    owner_id : int, optional
        Only studies deposited by this user.
    status : str, optional
        Only studies with this review status.

    Returns
    -------
    list of dict
        Matching rows from the ``records`` table.
    """
    sql, args = "SELECT * FROM records WHERE 1 = 1", []
    if owner_id is not None:
        sql, args = sql + " AND owner_id = ?", [*args, owner_id]
    if status is not None:
        sql, args = sql + " AND status = ?", [*args, status]
    sql += " ORDER BY coalesce(updated_at, created_at) DESC, id DESC"
    return [dict(row) for row in db.execute(sql, args)]
