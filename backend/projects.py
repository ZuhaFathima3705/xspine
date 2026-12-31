from flask import Blueprint, request, jsonify, session
from database import get_db_connection

projects_bp = Blueprint("projects", __name__)


def allowed():
    return session.get("role") in ["Super Admin", "Admin"]


@projects_bp.route("/api/projects", methods=["GET"])
def get_projects():
    if "user_id" not in session:
        return jsonify({"message": "Login required"}), 401

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT p.project_id, p.project_name,
                   p.client_id, c.client_name
            FROM projects p
            JOIN clients c ON p.client_id = c.client_id
            ORDER BY p.project_id DESC
        """)
        return jsonify(cursor.fetchall()), 200
    finally:
        cursor.close()
        conn.close()


@projects_bp.route("/api/projects", methods=["POST"])
def add_project():
    if "user_id" not in session:
        return jsonify({"message": "Login required"}), 401

    if not allowed():
        return jsonify({"message": "Permission denied"}), 403

    data = request.get_json(silent=True) or {}

    if not data.get("project_name") or not data.get("client_id"):
        return jsonify({"message": "Project name and client are required"}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    try:
        cursor.execute(
            "INSERT INTO projects (client_id, project_name) VALUES (%s, %s)",
            (data["client_id"], data["project_name"].strip())
        )
        conn.commit()
        return jsonify({"message": "Project added successfully"}), 201
    finally:
        cursor.close()
        conn.close()


@projects_bp.route("/api/projects/<int:project_id>", methods=["PUT"])
def update_project(project_id):
    if "user_id" not in session:
        return jsonify({"message": "Login required"}), 401

    if not allowed():
        return jsonify({"message": "Permission denied"}), 403

    data = request.get_json(silent=True) or {}

    if not data.get("project_name") or not data.get("client_id"):
        return jsonify({"message": "Project name and client are required"}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    try:
        cursor.execute("""
            UPDATE projects
            SET project_name=%s, client_id=%s
            WHERE project_id=%s
        """, (data["project_name"].strip(), data["client_id"], project_id))

        conn.commit()

        if cursor.rowcount == 0:
            return jsonify({"message": "Project not found or unchanged"}), 404

        return jsonify({"message": "Project updated successfully"}), 200
    finally:
        cursor.close()
        conn.close()


@projects_bp.route("/api/projects/<int:project_id>", methods=["DELETE"])
def delete_project(project_id):
    if "user_id" not in session:
        return jsonify({"message": "Login required"}), 401

    if not allowed():
        return jsonify({"message": "Permission denied"}), 403

    conn = get_db_connection()
    cursor = conn.cursor()

    try:
        cursor.execute(
            "DELETE FROM projects WHERE project_id=%s",
            (project_id,)
        )
        conn.commit()

        if cursor.rowcount == 0:
            return jsonify({"message": "Project not found"}), 404

        return jsonify({"message": "Project deleted successfully"}), 200
    finally:
        cursor.close()
        conn.close()