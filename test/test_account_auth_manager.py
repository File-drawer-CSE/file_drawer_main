# Tests for prototype of account authentication manager

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src" / "prototype"))

from account_auth_manager import (
    hash_password_pbkdf2,
    max_password_len,
    min_password_len,
    verify_password_pbkdf2,
)


# Smoke test: A quick, basic test that checks if the program runs without crashing and handles the simplest possible input.
def test_smoke():
    """
    author: lhteng
    reviewer: mjschneider42
    category: smoke test
    """
    salt, pw_hash, iterations = hash_password_pbkdf2(
        "SuzzalloAndAllenLibraries1926", iterations=500
    )

    assert verify_password_pbkdf2(
        "SuzzalloAndAllenLibraries1926", salt, pw_hash, iterations
    )


test_smoke()
print("test_smoke")


# One-shot test: Single, standard, and valid input where you know the exact output.
def test_one_shot():
    """
    author: lhteng
    reviewer: mjschneider42
    category: one shot test
    """
    salt, pw_hash, iterations = hash_password_pbkdf2(
        "SuzzalloAndAllenLibraries1926", iterations=500
    )

    assert len(bytes.fromhex(salt)) == 32  # Confirm that salt is 32 bytes
    assert len(bytes.fromhex(pw_hash)) == 32  # Confirm that hash is 32 bytes
    assert iterations == 500  # Confirm that the iterations are 500


test_one_shot()
print("test_one_shot")


# Edge test: Checks boundary conditions or extreme inputs where code is most likely to break.
def test_edge():
    """
    author: lhteng
    reviewer: mjschneider42
    category: edge test
    """
    # Password shorter than 15 characters
    try:
        hash_password_pbkdf2("Suzzallo", iterations=500)
        raise AssertionError()
    except ValueError as error:
        assert str(error) == f"Password must be at least {min_password_len} characters"

    # Password that is longer than 70 characters
    try:
        hash_password_pbkdf2("S" * 71, iterations=500)
        raise AssertionError()
    except ValueError as error:
        assert str(error) == f"Password must be at most {max_password_len} characters"


test_edge()
print("test_edge")


# Pattern test: Runs multiple inputs.
def test_pattern():
    """
    author: lhteng
    reviewer: mjschneider42
    category: pattern test
    """
    passwords = [
        "SuzzalloAndAllenLibraries1926",  # More than 15 and less than 70
        "S" * 15,  # Exactly 15
        "A" * 70,  # Exactly 70
    ]

    for password in passwords:
        salt, pw_hash, iterations = hash_password_pbkdf2(password, iterations=500)

        assert verify_password_pbkdf2(password, salt, pw_hash, iterations)


test_pattern()
print("test_pattern")
