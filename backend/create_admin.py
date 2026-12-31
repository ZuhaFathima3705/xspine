from database import get_db_connection
from werkzeug.security import generate_password_hash
from getpass import getpass

print("WORKTRACK - SUPER ADMIN SETUP")

full_name = input("Enter Super Admin name: ").strip()
username = input("Enter username: ").strip()
password = getpass("Enter password: ")
confirm_password = getpass("Confirm password: ")

if not full_name or not username or not password:
    print("All fields are required.")
    raise SystemExit

if password != confirm_password:
    print("Passwords do not match.")
    raise SystemExit

password_hash = generate_password_hash(password)

conn = get_db_connection()
cursor = conn.cursor()

try:
    cursor.execute(
        """
        INSERT INTO users
        (full_name, username, password_hash, role)
        VALUES (%s, %s, %s, %s)
        """,
        (full_name, username, password_hash, "Super Admin")
    )

    conn.commit()
    print("Super Admin account created successfully!")

except Exception as error:
    conn.rollback()
    print("Error:", error)

finally:
    cursor.close()
    conn.close()