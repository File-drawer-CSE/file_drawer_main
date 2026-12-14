"""Researcher accounts, password hashing and log-in sessions.

Passwords are never stored. Each account keeps a random salt and a PBKDF2-SHA256
hash of salt plus password, following the OWASP password storage guidance (the
same approach as ``tests/test_account_auth_manager.py``).

Logging in creates a session: a long random token that the browser keeps in a
cookie. Only a SHA-256 hash of the token is stored, so a leaked database cannot
be used to log in as anyone.

Forgotten passwords are reset with a one-time link that an admin creates and
sends to the researcher (the site does not send email). Reset tokens are stored
hashed, like sessions, and expire after :data:`RESET_HOURS`.
"""

import hashlib
import hmac
import secrets
import sqlite3

ITERATIONS = 600_000  # OWASP's recommended minimum for PBKDF2-SHA256
MIN_PASSWORD_LENGTH = 8  # matches the website's sign-up form
SESSION_DAYS = 30
RESET_HOURS = 1


def hash_password(password: str, salt: str, iterations: int) -> str:
    """Hash a password with PBKDF2-SHA256.

    Parameters
    ----------
    password : str
        The plain-text password.
    salt : str
        A random hex string, different for every account.
    iterations : int
        Number of PBKDF2 rounds; more is slower to guess.

    Returns
    -------
    str
        The hash as a hex string.
    """
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), iterations)
    return digest.hex()


def create_user(
    db: sqlite3.Connection,
    *,
    email: str,
    password: str,
    name: str,
    affiliation: str = "",
    orcid: str = "",
) -> dict:
    """Create a researcher account.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    email : str
        Log-in email; must be unique (ignoring case).
    password : str
        Plain-text password, at least :data:`MIN_PASSWORD_LENGTH` characters.
    name : str
        Name as it should appear on citations.
    affiliation, orcid : str, optional
        Institution and ORCID iD.

    Returns
    -------
    dict
        The new account, without password fields (see :func:`public_user`).

    Raises
    ------
    ValueError
        If the email is taken, or the name or password is unacceptable.

    Notes
    -----
    Side effect: inserts and commits a row in ``users``.
    """
    if not name.strip():
        raise ValueError("Enter your name.")
    try:
        with db:
            cursor = db.execute(
                """INSERT INTO users(email, name, affiliation, orcid,
                                     password_hash, salt, iterations)
                   VALUES (?, ?, ?, ?, ?, ?, ?)""",
                (
                    email.strip().lower(),
                    name.strip(),
                    affiliation.strip(),
                    orcid.strip(),
                    *_password_columns(password),
                ),
            )
    except sqlite3.IntegrityError as error:
        raise ValueError("An account with this email already exists. Log in instead.") from error
    return get_user(db, cursor.lastrowid)


def authenticate(db: sqlite3.Connection, email: str, password: str) -> dict | None:
    """Check an email and password.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    email, password : str
        What the user typed.

    Returns
    -------
    dict or None
        The account (see :func:`public_user`) if the password is right, else None.
    """
    row = db.execute("SELECT * FROM users WHERE email = ?", (email.strip(),)).fetchone()
    if row is None:
        return None
    attempt = hash_password(password, row["salt"], row["iterations"])
    # compare_digest takes the same time whether or not the hashes match.
    return public_user(row) if hmac.compare_digest(attempt, row["password_hash"]) else None


def get_user(db: sqlite3.Connection, user_id: int) -> dict | None:
    """Fetch an account by id.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    user_id : int
        The account's id.

    Returns
    -------
    dict or None
        The account (see :func:`public_user`), or None if there is no such account.
    """
    row = db.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return public_user(row) if row else None


def update_profile(
    db: sqlite3.Connection, user_id: int, *, name: str, affiliation: str, orcid: str
) -> dict:
    """Change an account's name, affiliation and ORCID iD.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    user_id : int
        The account to change.
    name, affiliation, orcid : str
        The new values.

    Returns
    -------
    dict
        The updated account.

    Raises
    ------
    ValueError
        If the name is blank.

    Notes
    -----
    Side effect: updates and commits the row.
    """
    if not name.strip():
        raise ValueError("Enter your name as it should appear on citations.")
    with db:
        db.execute(
            "UPDATE users SET name = ?, affiliation = ?, orcid = ? WHERE id = ?",
            (name.strip(), affiliation.strip(), orcid.strip(), user_id),
        )
    return get_user(db, user_id)


def set_admin(db: sqlite3.Connection, email: str, is_admin: bool) -> bool:
    """Give or remove admin rights.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    email : str
        The account's email.
    is_admin : bool
        True to make the account an admin, False to remove admin rights.

    Returns
    -------
    bool
        True if an account with that email exists.

    Notes
    -----
    Side effect: updates and commits the row.
    """
    with db:
        cursor = db.execute(
            "UPDATE users SET is_admin = ? WHERE email = ?", (int(is_admin), email.strip())
        )
    return cursor.rowcount == 1


def start_session(db: sqlite3.Connection, user_id: int) -> str:
    """Log a user in by creating a session.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    user_id : int
        The account logging in.

    Returns
    -------
    str
        The session token, to be stored in the browser's cookie.

    Notes
    -----
    Side effect: inserts and commits a row in ``sessions``.
    """
    token = secrets.token_urlsafe(32)
    with db:
        db.execute(
            "INSERT INTO sessions VALUES (?, ?, datetime('now', ?))",
            (_token_hash(token), user_id, f"+{SESSION_DAYS} days"),
        )
    return token


def user_for_session(db: sqlite3.Connection, token: str) -> dict | None:
    """Find who a session token belongs to.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    token : str
        The token from the browser's cookie.

    Returns
    -------
    dict or None
        The logged-in account, or None if the token is unknown or expired.
    """
    row = db.execute(
        """SELECT users.* FROM sessions JOIN users ON users.id = sessions.user_id
           WHERE token_hash = ? AND expires_at > datetime('now')""",
        (_token_hash(token),),
    ).fetchone()
    return public_user(row) if row else None


def end_session(db: sqlite3.Connection, token: str) -> None:
    """Log out by deleting a session.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    token : str
        The token from the browser's cookie.

    Notes
    -----
    Side effect: deletes and commits the session row.
    """
    with db:
        db.execute("DELETE FROM sessions WHERE token_hash = ?", (_token_hash(token),))


def change_password(db: sqlite3.Connection, user_id: int, current: str, new: str) -> None:
    """Change a signed-in user's password after checking their current one.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    user_id : int
        The account to change.
    current : str
        The password the user has now.
    new : str
        The password to change to.

    Raises
    ------
    ValueError
        If ``current`` is wrong or ``new`` is too short.

    Notes
    -----
    Side effect: updates and commits the account's password hash.
    """
    email = get_user(db, user_id)["email"]
    if authenticate(db, email, current) is None:
        raise ValueError("Your current password is not right.")
    _set_password(db, user_id, new)


def create_reset_token(db: sqlite3.Connection, email: str) -> str | None:
    """Create a one-time password reset token for an account.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    email : str
        The account's email.

    Returns
    -------
    str or None
        The token to put in the reset link, or None if no account uses that email.

    Notes
    -----
    Side effect: stores a hash of the token, valid for :data:`RESET_HOURS` hours.
    """
    row = db.execute("SELECT id FROM users WHERE email = ?", (email.strip(),)).fetchone()
    if row is None:
        return None
    token = secrets.token_urlsafe(32)
    with db:
        db.execute(
            "INSERT INTO password_resets VALUES (?, ?, datetime('now', ?))",
            (_token_hash(token), row["id"], f"+{RESET_HOURS} hours"),
        )
    return token


def reset_password(db: sqlite3.Connection, token: str, new: str) -> dict:
    """Choose a new password using a reset token.

    Parameters
    ----------
    db : sqlite3.Connection
        Open database.
    token : str
        The token from the reset link.
    new : str
        The new password.

    Returns
    -------
    dict
        The account whose password was reset.

    Raises
    ------
    ValueError
        If the token is unknown, used or expired, or the password is too short.

    Notes
    -----
    Side effects: changes the password, deletes every reset token for the account
    (so the link works once) and ends all of its sessions (logging it out everywhere).
    """
    row = db.execute(
        "SELECT user_id FROM password_resets WHERE token_hash = ? AND expires_at > datetime('now')",
        (_token_hash(token),),
    ).fetchone()
    if row is None:
        raise ValueError(
            "This reset link has expired or was already used. Ask an admin for a new one."
        )
    _set_password(db, row["user_id"], new)
    with db:
        db.execute("DELETE FROM password_resets WHERE user_id = ?", (row["user_id"],))
        db.execute("DELETE FROM sessions WHERE user_id = ?", (row["user_id"],))
    return get_user(db, row["user_id"])


def list_admins(db: sqlite3.Connection) -> list[str]:
    """Return the emails of every admin account, sorted alphabetically."""
    return [row["email"] for row in db.execute("SELECT email FROM users WHERE is_admin ORDER BY 1")]


def public_user(row: sqlite3.Row) -> dict:
    """Return the safe-to-share fields of an account.

    Parameters
    ----------
    row : sqlite3.Row
        A row from the ``users`` table.

    Returns
    -------
    dict
        id, email, name, affiliation, orcid, isAdmin and joined (date). The
        password hash and salt are left out.
    """
    return {
        "id": row["id"],
        "email": row["email"],
        "name": row["name"],
        "affiliation": row["affiliation"],
        "orcid": row["orcid"],
        "isAdmin": bool(row["is_admin"]),
        "joined": row["created_at"][:10],
    }


def _password_columns(password: str) -> tuple[str, str, int]:
    """Check a new password and return its hash, salt and iteration count.

    Parameters
    ----------
    password : str
        The plain-text password.

    Returns
    -------
    tuple of (str, str, int)
        Values for the ``password_hash``, ``salt`` and ``iterations`` columns.

    Raises
    ------
    ValueError
        If the password is shorter than :data:`MIN_PASSWORD_LENGTH`.
    """
    if len(password) < MIN_PASSWORD_LENGTH:
        raise ValueError(f"Use at least {MIN_PASSWORD_LENGTH} characters for the password.")
    salt = secrets.token_hex(16)
    return hash_password(password, salt, ITERATIONS), salt, ITERATIONS


def _set_password(db: sqlite3.Connection, user_id: int, password: str) -> None:
    """Store a new password for an account (commits the change)."""
    with db:
        db.execute(
            "UPDATE users SET password_hash = ?, salt = ?, iterations = ? WHERE id = ?",
            (*_password_columns(password), user_id),
        )


def _token_hash(token: str) -> str:
    """Hash a session token for storage (SHA-256 is enough for long random tokens)."""
    return hashlib.sha256(token.encode()).hexdigest()
