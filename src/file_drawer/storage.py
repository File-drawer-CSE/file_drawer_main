"""Where File Drawer keeps its data, and how uploaded files are stored.

Everything the site stores lives in one folder, set by the ``FILE_DRAWER_DATA``
environment variable (default: ``data`` in the current directory)::

    data/
    ├── file_drawer.db          the SQLite database
    └── uploads/
        └── <study id>/
            └── <random name>   one file per upload

Uploaded files are saved under a random name instead of the name the user gave,
so a crafted name such as ``../../secret`` can never write outside the folder.
The original name is kept in the database and used when the file is downloaded.
"""

import os
import shutil
import sqlite3
import uuid
from pathlib import Path
from typing import BinaryIO

MAX_FILE_BYTES = 50 * 1024 * 1024  # 50 MB per file
MAX_FILES_PER_RECORD = 20
CHUNK_BYTES = 1024 * 1024


def data_dir() -> Path:
    """Return the data folder, creating it if needed.

    Returns
    -------
    pathlib.Path
        The folder named by ``FILE_DRAWER_DATA``, or ``./data``.
    """
    path = Path(os.environ.get("FILE_DRAWER_DATA", "data"))
    path.mkdir(parents=True, exist_ok=True)
    return path


def require_persistent_disk() -> None:
    """Stop the server from starting if its data would be lost on the next deploy.

    Hosting services such as Render replace the whole container on every deploy,
    so only files on a separately mounted disk survive. When the
    ``FILE_DRAWER_REQUIRE_DISK`` environment variable is ``1`` (the Dockerfile
    sets it), the data folder must be such a mount.

    Raises
    ------
    RuntimeError
        If a disk is required but the data folder is not a mounted disk.
    """
    if os.environ.get("FILE_DRAWER_REQUIRE_DISK") != "1":
        return
    folder = data_dir().resolve()
    if not os.path.ismount(folder):
        raise RuntimeError(
            f"{folder} is not a persistent disk, so accounts and studies would be lost on the "
            "next deploy. Attach a disk at this path (on Render: the service's Disks page), "
            "or set FILE_DRAWER_DATA to where the disk is mounted."
        )


def database_path() -> Path:
    """Return the path of the site's SQLite database file."""
    return data_dir() / "file_drawer.db"


def save_upload(
    db: sqlite3.Connection, record_id: int, name: str, content_type: str, source: BinaryIO
) -> dict:
    """Save an uploaded file and attach it to a study.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    record_id : int
        The study the file belongs to.
    name : str
        The file's original name, shown to readers.
    content_type : str
        The file's MIME type, e.g. "text/csv".
    source : binary file-like object
        The uploaded data. It is copied in chunks, so large files never sit in memory.

    Returns
    -------
    dict
        The stored file's id, name and size.

    Raises
    ------
    ValueError
        If the study already has the maximum number of files, or the file is
        empty or larger than :data:`MAX_FILE_BYTES`.

    Notes
    -----
    Side effects: writes the file under ``uploads/<record_id>/`` and inserts a
    row in ``files``. Nothing is kept if the upload is rejected.
    """
    count = db.execute("SELECT COUNT(*) FROM files WHERE record_id = ?", (record_id,))
    if count.fetchone()[0] >= MAX_FILES_PER_RECORD:
        raise ValueError(f"A study can have at most {MAX_FILES_PER_RECORD} files.")

    stored_name = uuid.uuid4().hex
    path = data_dir() / "uploads" / str(record_id) / stored_name
    path.parent.mkdir(parents=True, exist_ok=True)
    size = 0
    with path.open("wb") as out:
        while chunk := source.read(CHUNK_BYTES):
            size += len(chunk)
            if size > MAX_FILE_BYTES:
                break
            out.write(chunk)
    if not 0 < size <= MAX_FILE_BYTES:
        path.unlink()
        raise ValueError(f"{name} is empty or larger than {MAX_FILE_BYTES // 2**20} MB.")

    display_name = Path(name).name[:200] or "file"
    with db:
        cursor = db.execute(
            """INSERT INTO files(record_id, name, size, stored_name, content_type)
               VALUES (?, ?, ?, ?, ?)""",
            (
                record_id,
                display_name,
                size,
                stored_name,
                content_type or "application/octet-stream",
            ),
        )
    return {"id": cursor.lastrowid, "name": display_name, "size": size}


def list_files(db: sqlite3.Connection, record_id: int) -> list[dict]:
    """List a study's files in upload order.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    record_id : int
        The study.

    Returns
    -------
    list of dict
        Each file's id, name and size in bytes.
    """
    rows = db.execute(
        "SELECT id, name, size FROM files WHERE record_id = ? ORDER BY id", (record_id,)
    )
    return [dict(row) for row in rows]


def get_file(db: sqlite3.Connection, file_id: int) -> dict | None:
    """Fetch a file's details, including where it is stored on disk.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    file_id : int
        The file's id.

    Returns
    -------
    dict or None
        The ``files`` row plus a ``path`` key, or None if there is no such file.
    """
    row = db.execute("SELECT * FROM files WHERE id = ?", (file_id,)).fetchone()
    if row is None:
        return None
    return {
        **dict(row),
        "path": data_dir() / "uploads" / str(row["record_id"]) / row["stored_name"],
    }


def delete_file(db: sqlite3.Connection, file_id: int) -> None:
    """Delete one file from disk and from the database.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    file_id : int
        The file to delete. Unknown ids are ignored.

    Notes
    -----
    Side effects: removes the file on disk and commits the deletion of its row.
    """
    file = get_file(db, file_id)
    if file:
        file["path"].unlink(missing_ok=True)
        with db:
            db.execute("DELETE FROM files WHERE id = ?", (file_id,))


def delete_record_files(record_id: int) -> None:
    """Remove a study's whole upload folder from disk.

    Parameters
    ----------
    record_id : int
        The study whose files should be removed.

    Notes
    -----
    Side effect: deletes ``uploads/<record_id>/``. The database rows go when the
    study itself is deleted (see :func:`file_drawer.records.delete_record`).
    """
    shutil.rmtree(data_dir() / "uploads" / str(record_id), ignore_errors=True)
