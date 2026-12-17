"""Salting and hashing of account passwords using PBKDF2 with SHA-256."""
# Coding Feature: Account and authentication management

# Focused feature: Salting (random string added to a password for security
# purposes) and hashing (putting the salted password through an
# algorithm) account passwords.

# Sources:
# 1. "What really happens when you create an account on a website?"
# Author: Romy M.; Location: Medium.com
# Link: https://medium.com/hackernoon/what-really-happens-when-you-
# create-an-account-on-a-website-1393ecef76de
# Summary: This medium article goes into how the frontend and backend 
# interacts with each other during account creation; breaking the process
# down into steps and important coding jargon to know.

# 2. "How to Perform Secure Hashing Using Python's hashlib Module"
# Author: Bala Priya C.; Location: freeCodeCamp.com
# Link: https://www.freecodecamp.org/news/how-to-perform-secure-hashing-
# using-pythons-hashlib-module/
# Summary: This article goes into how to implement hashing on Python and 
# is also a source to where I got the code for implementing hashing.

# 3. "Authentication Cheat Sheet"
# Author: OWASP (Open Worldwide Application Security Project); Location: 
# cheatsheetseries.owasp.org
# Link: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_
# Cheat_Sheet.html
# Summary: This article lists general authentication guidelines and 
# reccommendations from OWASP.

# 4. "Smoke Test"
# Link: https://realpython.com/ref/software-engineering-glossary/
# smoke-test/

# Library used for generating cryptographic hashes
import hashlib

# Library that allows code to interact with underlying operating 
# systems  
import os

# OWASP-inspired password limitations
min_password_len = 15  # if multi-factor authentication is not enabled
max_password_len = 70  # max length should be at least 64 characters


# This function is used when someone creates an account (or changes 
# their password).
# Instead of storing a password, we will store salt, hash, and the 
# number of iterations for security purposes.
def hash_password_pbkdf2(password, salt=None, iterations=600000):
    """Hash password using PBKDF2 with SHA-256."""
    if len(password) < min_password_len:
        raise ValueError(f"Password must be at least {min_password_len} characters")

    if len(password) > max_password_len:
        raise ValueError(f"Password must be at most {max_password_len} characters")

    if salt is None:
        # Generates 32 random bytes (or 256 bits) to use as salt
        salt = os.urandom(32)  

    elif isinstance(
        salt, str
    ):  # If salt is set to anything else, checks if salt was passed in as a text string
        salt = bytes.fromhex(
            salt
        )  # Converts the hex string into a raw bytes, which hashing requires

    # PBKDF2 with 600,000 iterations (OWASP recommendation for 2024)
    password_hash = hashlib.pbkdf2_hmac(
        # Hash algorithm
        "sha256",  
        # Password as bytes: Converts password text to bytes for hashlib
        password.encode(),  
         # Salt as bytes: Mixed in with password to give identical passwords different hashes
        salt, 
        # Number of iterations: How many times PBKDF2 repeats its internal hashing; 
        # more repeats makes guessing attacks slower
        iterations,
        # Desired key length (32 bytes = 256 bits)  
        dklen=32,  
    )

    return salt.hex(), password_hash.hex(), iterations


# This function is used when someone logs into the website.
# It takes in the password (typed by the person logging in) and the stuff stored 
# earlier (salt, hash, and iteration count).
# Gives back if the password was right (true) or wrong (fasle).
def verify_password_pbkdf2(password, stored_salt, stored_hash, iterations):
    """Verify password against PBKDF2 hash."""
    _, new_hash, _ = hash_password_pbkdf2(password, stored_salt, iterations)
    return new_hash == stored_hash
