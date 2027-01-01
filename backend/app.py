from flask import Flask, jsonify
from flask_cors import CORS

from database import get_db_connection
from auth import auth_bp
from clients import clients_bp
from projects import projects_bp
from jobs import jobs_bp

app = Flask(__name__)

app.secret_key = "worktrack_secret_key_2026"

app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "None"
app.config["SESSION_COOKIE_SECURE"] = True

# Enable CORS for the frontend
CORS(
    app,
    resources={
        r"/*": {
            "origins": [
                "https://worktrack-frontend-sq2k.onrender.com"
            ]
        }
    },
    supports_credentials=True
)

# Register API routes
app.register_blueprint(auth_bp)
app.register_blueprint(clients_bp)
app.register_blueprint(projects_bp)
app.register_blueprint(jobs_bp)


@app.route("/")
def home():
    return jsonify({
        "message": "Welcome to WorkTrack Backend!",
        "status": "Running"
    })


@app.route("/api/health")
def health():
    return jsonify({
        "status": "success",
        "message": "WorkTrack API is working"
    })


@app.route("/api/db-test")
def db_test():
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT DATABASE()")
        database_name = cursor.fetchone()[0]

        cursor.close()
        conn.close()

        return jsonify({
            "status": "success",
            "database": database_name,
            "message": "Flask connected to MySQL successfully"
        })

    except Exception as error:
        return jsonify({
            "status": "error",
            "message": str(error)
        }), 500


if __name__ == "__main__":
    app.run(debug=True, port=5000)
