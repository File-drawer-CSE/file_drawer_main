# Coding Feature: Account and authentication management 

# Focused feature: Salting (random string added to a password for security purposes) and hashing (putting the salted password through an 
# algorithm) account passwords. 

# Sources:
# 1. "What really happens when you create an account on a website?"
# Author: Romy M.; Location: Medium.com 
# Link: https://medium.com/hackernoon/what-really-happens-when-you-create-an-account-on-a-website-1393ecef76de
# Summary: This medium article goes into how the frontend and backend interacts with each other during account creation; breaking the process
# down into steps and important coding jargon to know.

# 2. "How to Perform Secure Hashing Using Python's hashlib Module"
# Author: Bala Priya C.; Location: freeCodeCamp.com 
# Link: https://www.freecodecamp.org/news/how-to-perform-secure-hashing-using-pythons-hashlib-module/ 
# Summary: This article goes into how to implement hashing on Python and is also a source to where I got the code for implementing hashing.

# 3. "Authentication Cheat Sheet"
# Author: OWASP (Open Worldwide Application Security Project); Location: cheatsheetseries.owasp.org
# Link: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
# Summary: This article lists general authentication guidelines and reccommendations from OWASP.

# 4. "Smoke Test"
# Link: https://realpython.com/ref/software-engineering-glossary/smoke-test/

import hashlib # Library used for generating cryptographic hashes 
import os # Library that allows code to interact with underlying operating systems

# OWASP-inspired password limitations
min_password_len = 15 # OWASP recommends that minimum password length should be 15 characters if multi-factor authentication is not enabled
max_password_len = 70 # OWASP recommends that maximum password length should be at least 64 characters

# This function is used when someone creates an account (or changes their password). 
# It takes in a password and gives back salt, hash, and the number of iterations. Instead of storing a password, we will store these 3 things
# instead for security purposes.
# Define the function: (1) password is required, (2) salt is optional and define to none, (3) iterations default to 600,000
def hash_password_pbkdf2(password, salt = None, iterations = 600000):
    """Hash password using PBKDF2 with SHA-256."""

    if len(password) < min_password_len: # Checks is the user made a password that is more than 15 characters
        print(f"Password must be at least {min_password_len} characters")
        return # Exits function early

    if len(password) > max_password_len: # Checks is the user made a password that is less than 70 characters
            print(f"Password must be at most {max_password_len} characters")
            return # Exits function early
    
    if salt is None: # Checks is the user left out salt
        salt = os.urandom(32)  # Generates 32 random bytes (or 256 bits) to use as salt 
    
    elif isinstance(salt, str): # If salt is set to anything else, checks if salt was passed in as a text string
        salt = bytes.fromhex(salt) # Converts the hex string into a raw bytes, which hashing requires

    # PBKDF2 with 600,000 iterations (OWASP recommendation for 2024)
    password_hash = hashlib.pbkdf2_hmac(
        'sha256',          # Hash algorithm
        password.encode(), # Password as bytes: Converts password text to bytes for hashlib
        salt,              # Salt as bytes: Mixed in with password to give identical passwords different hashes 
        iterations,        # Number of iterations: How many times PBKDF2 repeats its internal hashing; more repeats makes guessing attacks slower
        dklen=32           # Desired key length (32 bytes = 256 bits)
    )

    return salt.hex(), password_hash.hex(), iterations

# This function is used when someone logs into the website. 
# It takes in the password (typed by the person logging in) and the stuff stored earlier (salt, hash, and iteration count).
# Gives back if the password was right (true) or wrong (fasle).
def verify_password_pbkdf2(password, stored_salt, stored_hash, iterations):
    """Verify password against PBKDF2 hash."""
    _, new_hash, _ = hash_password_pbkdf2(password, stored_salt, iterations)
    return new_hash == stored_hash

# Smoke test: A quick, basic test that checks if the program runs without crashing and handles the simplest possible input.
def test_smoke():
    """
    author: lhteng 
    reviewer: TBD
    category: smoke test
    """
    salt, pw_hash, iterations = hash_password_pbkdf2("SuzzalloAndAllenLibraries1926", iterations = 500)

    assert verify_password_pbkdf2("SuzzalloAndAllenLibraries1926", salt, pw_hash, iterations)

test_smoke()
print("test_smoke") 

# One-shot test: Single, standard, and valid input where you know the exact output.
def test_one_shot():
    """
    author: lhteng 
    reviewer: TBD
    category: one shot test
    """
    salt, pw_hash, iterations = hash_password_pbkdf2("SuzzalloAndAllenLibraries1926", iterations = 500)

    assert len(bytes.fromhex(salt)) == 32 # Confirm that salt is 32 bytes
    assert len(bytes.fromhex(pw_hash)) == 32 # Confirm that hash is 32 bytes
    assert iterations == 500 # Confirm that the iterations are 500

test_one_shot()
print("test_one_shot") 

# Edge test: Checks boundary conditions or extreme inputs where code is most likely to break.
def test_edge():
    """
    author: lhteng 
    reviewer: TBD
    category: edge test
    """
    result = hash_password_pbkdf2("Suzzallo", iterations = 500)

    assert result is None # Function is exited early if the password is less than 15 characters

test_edge()
print("test_edge") 

# Pattern test: Runs multiple inputs. 
def test_pattern():
    """
    author: lhteng 
    reviewer: TBD
    category: pattern test
    """
    passwords = [
        "SuzzalloAndAllenLibraries1926", # More than 15 and less than 70
        "S" * 15, # Exactly 15
        "A" * 70, # Exactly 70
    ]

    for passwords in passwords: 

        salt, pw_hash, iterations = hash_password_pbkdf2(passwords, iterations = 500) 

        assert verify_password_pbkdf2(passwords, salt, pw_hash, iterations)

test_pattern()
print("test_pattern") 
