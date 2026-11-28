
import os

from dotenv import load_dotenv
from google import genai

from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_socketio import SocketIO

from database.db import init_db


# Load environment variables
load_dotenv()

# Get Gemini API key
api_key = os.getenv("AI_API_KEY")

# Initialize Gemini client
client = genai.Client(api_key=api_key) if api_key else None


# Create Flask application
app = Flask(__name__)

# Database configuration
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///studypilot.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

# Initialize extensions
CORS(app)
socketio = SocketIO(app, cors_allowed_origins="*")

# Initialize database
init_db(app)


# Home route
@app.route("/")
def home():
    return jsonify({
        "success": True,
        "message": "Welcome to StudyPilot AI Backend!"
    })


# Backend health check
@app.route("/api/health")
def health():
    return jsonify({
        "success": True,
        "status": "Backend is running"
    })


# Learn Anything - AI endpoint
@app.route("/api/learn", methods=["POST"])
def learn():

    # Check Gemini API configuration
    if client is None:
        return jsonify({
            "success": False,
            "error": "Gemini API key is not configured."
        }), 500

    # Read incoming JSON data
    data = request.get_json(silent=True) or {}

    topic = data.get("topic", "")
    level = data.get("level", "Beginner")

    # Validate input types
    if not isinstance(topic, str) or not isinstance(level, str):
        return jsonify({
            "success": False,
            "error": "Topic and level must be text."
        }), 400

    # Remove unnecessary spaces
    topic = topic.strip()
    level = level.strip()

    # Validate topic
    if not topic:
        return jsonify({
            "success": False,
            "error": "Please provide a topic."
        }), 400

    # Validate difficulty level
    if level not in ["Beginner", "Intermediate", "Advanced"]:
        return jsonify({
            "success": False,
            "error": "Invalid difficulty level."
        }), 400

    # Prepare AI prompt
    prompt = f"""
    You are StudyPilot AI, a friendly educational tutor.

    Explain the topic: {topic}
    Student level: {level}

    Provide:

    1. A simple explanation.
    2. Three important points.
    3. Two real-life examples.
    4. A simple text-based flowchart.

    Use clear headings and student-friendly language.
    """

    # Generate AI response
    try:
        response = client.models.generate_content(
            model="gemini-3.8-flash",
            contents=prompt
        )

        return jsonify({
            "success": True,
            "topic": topic,
            "level": level,
            "explanation": response.text
        })

    except Exception:
        app.logger.exception("Gemini API request failed")

        return jsonify({
            "success": False,
            "error": "AI generation failed. Please try again."
        }), 502


# Run Flask application
if __name__ == "__main__":
    socketio.run(app, debug=True, port=5000)
