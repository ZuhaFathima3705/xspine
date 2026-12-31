from flask import Blueprint, request, jsonify, session
from database import get_db_connection

clients_bp = Blueprint("clients", __name__)


def is_logged_in():
    return "user_id" in session


def is_admin():
    return session.get("role") in ["Super Admin", "Admin"]


@clients_bp.route("/api/clients", methods=["GET"])
def get_clients():
    if not is_logged_in():
        return jsonify({"message": "Login required"}), 401

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute("SELECT * FROM clients ORDER BY client_id DESC")
        return jsonify(cursor.fetchall()), 200
    finally:
        cursor.close()
        conn.close()


@clients_bp.route("/api/clients", methods=["POST"])
def add_client():
    if not is_logged_in():
        return jsonify({"message": "Login required"}), 401

    if not is_admin():
        return jsonify({"message": "Permission denied"}), 403

    data = request.get_json(silent=True) or {}
    name = data.get("client_name", "").strip()

    if not name:
        return jsonify({"message": "Client name is required"}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    try:
        cursor.execute(
            "INSERT INTO clients (client_name, contact_person, email) VALUES (%s, %s, %s)",
            (
                name,
                data.get("contact_person"),
                data.get("email")
            )
        )
        conn.commit()
        return jsonify({"message": "Client added successfully"}), 201
    finally:
        cursor.close()
        conn.close()


@clients_bp.route("/api/clients/<int:client_id>", methods=["PUT"])
def update_client(client_id):
    if not is_logged_in():
        return jsonify({"message": "Login required"}), 401

    if not is_admin():
        return jsonify({"message": "Permission denied"}), 403

    data = request.get_json(silent=True) or {}
    name = data.get("client_name", "").strip()

    if not name:
        return jsonify({"message": "Client name is required"}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    try:
        cursor.execute(
            """
            UPDATE clients
            SET client_name=%s, contact_person=%s, email=%s
            WHERE client_id=%s
            """,
            (name, data.get("contact_person"), data.get("email"), client_id)
        )
        conn.commit()

        if cursor.rowcount == 0:
            return jsonify({"message": "Client not found"}), 404

        return jsonify({"message": "Client updated successfully"}), 200
    finally:
        cursor.close()
        conn.close()


@clients_bp.route("/api/clients/<int:client_id>", methods=["DELETE"])
def delete_client(client_id):
    if not is_logged_in():
        return jsonify({"message": "Login required"}), 401

    if not is_admin():
        return jsonify({"message": "Permission denied"}), 403

    conn = get_db_connection()
    cursor = conn.cursor()

    try:
        cursor.execute(
            "DELETE FROM clients WHERE client_id=%s",
            (client_id,)
        )
        conn.commit()

        if cursor.rowcount == 0:
            return jsonify({"message": "Client not found"}), 404

        return jsonify({"message": "Client deleted successfully"}), 200
    finally:
        cursor.close()
        conn.close()