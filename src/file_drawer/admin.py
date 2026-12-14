"""Command-line tool for managing File Drawer admins.

The account must already exist (sign up on the website first). Examples::

    file-drawer-admin make-admin someone@uw.edu
    file-drawer-admin remove-admin someone@uw.edu
    file-drawer-admin list-admins

``python -m file_drawer.admin`` works the same way. The database used is the one
in the ``FILE_DRAWER_DATA`` folder, as for the website.
"""

import argparse

from . import accounts, storage
from .database import connect


def main(argv: list[str] | None = None) -> int:
    """Run the admin command line.

    Parameters
    ----------
    argv : list of str, optional
        Command-line arguments without the program name. Defaults to ``sys.argv[1:]``.

    Returns
    -------
    int
        Exit status: 0 on success, 1 if the account was not found.

    Notes
    -----
    Side effects: may change an account's admin flag, and prints the result.
    """
    parser = argparse.ArgumentParser(prog="file-drawer-admin", description=__doc__.split("\n")[0])
    commands = parser.add_subparsers(dest="command", required=True)
    for command in ("make-admin", "remove-admin"):
        commands.add_parser(command).add_argument("email")
    commands.add_parser("list-admins")
    args = parser.parse_args(argv)

    db = connect(storage.database_path())
    try:
        if args.command == "list-admins":
            print("\n".join(accounts.list_admins(db)) or "No admins yet.")
            return 0
        if not accounts.set_admin(db, args.email, args.command == "make-admin"):
            print(f"No account uses {args.email}. Sign up on the website first.")
            return 1
        print(f"{args.email} is {'now' if args.command == 'make-admin' else 'no longer'} an admin.")
        return 0
    finally:
        db.close()


if __name__ == "__main__":
    raise SystemExit(main())
