"""Create an administrator: python -m src.api.create_admin"""

import re
import sys
from getpass import getpass

from src.api import accounts


def main():
    username = input("Administrator username: ").strip()
    if not re.fullmatch(r"[A-Za-z0-9._-]{3,30}", username):
        sys.exit("Use 3 to 30 letters, digits, dots, dashes or underscores.")
    password = getpass("Password, at least 8 characters (nothing appears while you type): ")
    if len(password) < 8 or username.lower() in password.lower():
        sys.exit("Use at least 8 characters, without the username.")
    if getpass("Same password again: ") != password:
        sys.exit("The two passwords are different.")
    try:
        accounts.create_user(username, password, role="admin")
    except accounts.AccountError as error:
        sys.exit(str(error))
    print(f"Administrator {username} created. Log in at http://localhost:8000")


if __name__ == "__main__":
    main()
