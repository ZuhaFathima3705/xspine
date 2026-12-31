from flask import Blueprint, request, jsonify, session
from database import get_db_connection

jobs_bp = Blueprint("jobs", __name__)

VALID_STATUSES = [
    "Not Started",
    "Work in Progress",
    "Completed",
    "Shared with Client",
    "Correction Required",
    "Approved"
]


def logged_in():
    return "user_id" in session


def admin_user():
    return session.get("role") in ["Super Admin", "Admin"]


@jobs_bp.route("/api/jobs", methods=["GET"])
def get_jobs():
    if not logged_in():
        return jsonify({"message": "Login required"}), 401

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT j.job_id, j.job_name,
                   j.assigned_by, j.assigned_to,
                   j.assigned_on, j.delivery_date,
                   j.status, j.remarks,
                   p.project_name, p.project_id,
                   c.client_name,
                   u1.full_name AS assigned_by_name,
                   u2.full_name AS assigned_to_name
            FROM jobs j
            JOIN projects p ON j.project_id = p.project_id
            JOIN clients c ON p.client_id = c.client_id
            JOIN users u1 ON j.assigned_by = u1.user_id
            JOIN users u2 ON j.assigned_to = u2.user_id
            ORDER BY j.job_id DESC
        """)

        jobs = cursor.fetchall()

        for job in jobs:
            job["assigned_on"] = str(job["assigned_on"])
            job["delivery_date"] = str(job["delivery_date"])

        for index, job in enumerate(jobs, start=1):
            job["serial_number"] = index

        return jsonify(jobs), 200
    finally:
        cursor.close()
        conn.close()


@jobs_bp.route("/api/jobs", methods=["POST"])
def add_job():
    if not logged_in():
        return jsonify({"message": "Login required"}), 401

    if not admin_user():
        return jsonify({"message": "Permission denied"}), 403

    data = request.get_json(silent=True) or {}

    required = [
        "project_id", "job_name", "assigned_to",
        "assigned_on", "delivery_date"
    ]

    if any(not data.get(field) for field in required):
        return jsonify({"message": "Please fill all required fields"}), 400

    status = data.get("status", "Not Started")

    if status not in VALID_STATUSES:
        return jsonify({"message": "Invalid job status"}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    try:
        cursor.execute("""
            INSERT INTO jobs (
                project_id, job_name, assigned_by, assigned_to,
                assigned_on, delivery_date, status, remarks
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            data["project_id"],
            data["job_name"].strip(),
            session["user_id"],
            data["assigned_to"],
            data["assigned_on"],
            data["delivery_date"],
            status,
            data.get("remarks", "")
        ))

        conn.commit()
        return jsonify({"message": "Job added successfully"}), 201
    finally:
        cursor.close()
        conn.close()


@jobs_bp.route("/api/jobs/<int:job_id>", methods=["PUT"])
def update_job(job_id):
    if not logged_in():
        return jsonify({"message": "Login required"}), 401

    if not admin_user():
        return jsonify({"message": "Permission denied"}), 403

    data = request.get_json(silent=True) or {}
    status = data.get("status", "Not Started")

    if status not in VALID_STATUSES:
        return jsonify({"message": "Invalid job status"}), 400

    required = [
        "project_id", "job_name", "assigned_to",
        "assigned_on", "delivery_date"
    ]

    if any(not data.get(field) for field in required):
        return jsonify({"message": "Please fill all required fields"}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    try:
        cursor.execute("""
            UPDATE jobs
            SET project_id=%s, job_name=%s, assigned_to=%s,
                assigned_on=%s, delivery_date=%s,
                status=%s, remarks=%s
            WHERE job_id=%s
        """, (
            data["project_id"],
            data["job_name"].strip(),
            data["assigned_to"],
            data["assigned_on"],
            data["delivery_date"],
            status,
            data.get("remarks", ""),
            job_id
        ))

        conn.commit()

        if cursor.rowcount == 0:
            return jsonify({"message": "Job not found or unchanged"}), 404

        return jsonify({"message": "Job updated successfully"}), 200
    finally:
        cursor.close()
        conn.close()


@jobs_bp.route("/api/jobs/<int:job_id>", methods=["DELETE"])
def delete_job(job_id):
    if not logged_in():
        return jsonify({"message": "Login required"}), 401

    if not admin_user():
        return jsonify({"message": "Permission denied"}), 403

    conn = get_db_connection()
    cursor = conn.cursor()

    try:
        cursor.execute(
            "DELETE FROM jobs WHERE job_id=%s",
            (job_id,)
        )
        conn.commit()

        if cursor.rowcount == 0:
            return jsonify({"message": "Job not found"}), 404

        return jsonify({"message": "Job deleted successfully"}), 200
    finally:
        cursor.close()
        conn.close()