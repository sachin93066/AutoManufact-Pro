
from werkzeug.security import generate_password_hash
from db import get_db_connection
import getpass

print("=== AutoManufact Pro - Create Admin ===")

name = input("Admin Name: ").strip()
username = input("Admin Username: ").strip()
password = getpass.getpass("Admin Password: ")
confirm_password = getpass.getpass("Confirm Password: ")

if not name or not username or not password:
    print("Error: All fields are required.")
elif password != confirm_password:
    print("Error: Passwords do not match.")
else:
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute(
            "SELECT id FROM users WHERE username = %s",
            (username,)
        )

        if cursor.fetchone():
            print("This username already exists.")
        else:
            hashed_password = generate_password_hash(password)

            cursor.execute(
                """
                INSERT INTO users (name, username, password, role)
                VALUES (%s, %s, %s, %s)
                """,
                (name, username, hashed_password, "admin")
            )

            connection.commit()
            print("Admin account created successfully!")

    except Exception as e:
        print("Error:", e)

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()
