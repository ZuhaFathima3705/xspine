
from flask import Blueprint, request, jsonify, session
from database import get_db_connection
from werkzeug.security import check_password_hash, generate_password_hash

auth_bp = Blueprint("auth", __name__)

ALLOWED_ROLES = ["Super Admin", "Admin", "User"]


def is_logged_in():
    return "user_id" in session


def is_super_admin():
    return session.get("role") == "Super Admin"


# LOGIN
@auth_bp.route("/api/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}

    username = data.get("username", "").strip()
    password = data.get("password", "")

    if not username or not password:
        return jsonify({"message": "Username and password required"}), 400

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT user_id, full_name, username, password_hash, role
            FROM users WHERE username = %s
            """,
            (username,)
        )

        user = cursor.fetchone()

        if not user or not check_password_hash(user["password_hash"], password):
            return jsonify({"message": "Invalid username or password"}), 401

        session["user_id"] = user["user_id"]
        session["role"] = user["role"]

        return jsonify({
            "message": "Login successful",
            "user": {
                "user_id": user["user_id"],
                "full_name": user["full_name"],
                "username": user["username"],
                "role": user["role"]
            }
        }), 200

    finally:
        cursor.close()
        conn.close()


# LOGOUT
@auth_bp.route("/api/logout", methods=["POST"])
def logout():
    session.clear()
    return jsonify({"message": "Logged out successfully"}), 200


# CURRENT USER
@auth_bp.route("/api/me", methods=["GET"])
def current_user():
    if not is_logged_in():
        return jsonify({"message": "Not logged in"}), 401

    return jsonify({
        "user_id": session["user_id"],
        "role": session["role"]
    }), 200


# GET USERS - AVAILABLE TO LOGGED-IN USERS
@auth_bp.route("/api/users", methods=["GET"])
def get_users():
    if not is_logged_in():
        return jsonify({"message": "Please login"}), 401

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT user_id, full_name, username, role
            FROM users ORDER BY user_id
        """)

        return jsonify(cursor.fetchall()), 200

    finally:
        cursor.close()
        conn.close()


# ADD USER - SUPER ADMIN ONLY
@auth_bp.route("/api/users", methods=["POST"])
def add_user():
    if not is_super_admin():
        return jsonify({"message": "Super Admin access required"}), 403

    data = request.get_json(silent=True) or {}

    full_name = data.get("full_name", "").strip()
    username = data.get("username", "").strip()
    password = data.get("password", "")
    role = data.get("role", "")

    if not full_name or not username or not password or role not in ALLOWED_ROLES:
        return jsonify({"message": "Please provide valid user details"}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    try:
        cursor.execute(
            """
            INSERT INTO users (full_name, username, password_hash, role)
            VALUES (%s, %s, %s, %s)
            """,
            (full_name, username, generate_password_hash(password), role)
        )

        conn.commit()

        return jsonify({"message": "User added successfully"}), 201

    except Exception as error:
        conn.rollback()
        return jsonify({"message": "Could not add user. Check whether username already exists."}), 409

    finally:
        cursor.close()
        conn.close()


# EDIT USER - SUPER ADMIN ONLY
@auth_bp.route("/api/users/<int:user_id>", methods=["PUT"])
def update_user(user_id):
    if not is_super_admin():
        return jsonify({"message": "Super Admin access required"}), 403

    data = request.get_json(silent=True) or {}

    full_name = data.get("full_name", "").strip()
    username = data.get("username", "").strip()
    password = data.get("password", "")
    role = data.get("role", "")

    if not full_name or not username or role not in ALLOWED_ROLES:
        return jsonify({"message": "Invalid user details"}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    try:
        if password:
            cursor.execute(
                """
                UPDATE users
                SET full_name=%s, username=%s, password_hash=%s, role=%s
                WHERE user_id=%s
                """,
                (full_name, username, generate_password_hash(password), role, user_id)
            )
        else:
            cursor.execute(
                """
                UPDATE users
                SET full_name=%s, username=%s, role=%s
                WHERE user_id=%s
                """,
                (full_name, username, role, user_id)
            )

        if cursor.rowcount == 0:
            conn.rollback()
            return jsonify({"message": "User not found or no changes made"}), 404

        conn.commit()
        return jsonify({"message": "User updated successfully"}), 200

    except Exception:
        conn.rollback()
        return jsonify({"message": "Could not update user"}), 409

    finally:
        cursor.close()
        conn.close()


# DELETE USER - SUPER ADMIN ONLY
@auth_bp.route("/api/users/<int:user_id>", methods=["DELETE"])
def delete_user(user_id):
    if not is_super_admin():
        return jsonify({"message": "Super Admin access required"}), 403

    if user_id == session.get("user_id"):
        return jsonify({"message": "You cannot delete your own account"}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    try:
        cursor.execute(
            "DELETE FROM users WHERE user_id=%s",
            (user_id,)
        )

        if cursor.rowcount == 0:
            return jsonify({"message": "User not found"}), 404

        conn.commit()
        return jsonify({"message": "User deleted successfully"}), 200

    except Exception:
        conn.rollback()
        return jsonify({
            "message": "Cannot delete this user. They may have assigned jobs."
        }), 409

    finally:
        cursor.close()
        conn.close()
