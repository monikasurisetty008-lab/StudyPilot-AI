from flask import Flask, jsonify
from flask_cors import CORS
from flask_socketio import SocketIO
from database.db import init_db

app = Flask(__name__)

# Database configuration
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///studypilot.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

# Initialize extensions
CORS(app)
socketio = SocketIO(app, cors_allowed_origins="*")

# Initialize database
init_db(app)


@app.route("/")
def home():
    return jsonify({
        "success": True,
        "message": "Welcome to StudyPilot AI Backend!"
    })


@app.route("/api/health")
def health():
    return jsonify({
        "success": True,
        "status": "Backend is running"
    })


if __name__ == "__main__":
    socketio.run(app, debug=True, port=5000)