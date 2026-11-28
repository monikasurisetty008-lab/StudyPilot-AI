
import os
from datetime import datetime

from dotenv import load_dotenv
from google import genai

from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_socketio import SocketIO

from database.db import db, init_db
from database.models import (
    User,
    Exam,
    SyllabusTopic,
    StudyTask,
    QuizAttempt,
    TopicMastery,
    RevisionCard
)


# --------------------------------------------------
# ENVIRONMENT AND GEMINI CONFIGURATION
# --------------------------------------------------

load_dotenv()

api_key = os.getenv("AI_API_KEY")
client = genai.Client(api_key=api_key) if api_key else None


# --------------------------------------------------
# FLASK APPLICATION
# --------------------------------------------------

app = Flask(__name__)

app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///studypilot.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

CORS(app)
socketio = SocketIO(app, cors_allowed_origins="*")

init_db(app)


# --------------------------------------------------
# HOME AND HEALTH CHECK
# --------------------------------------------------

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


# --------------------------------------------------
# LEARN ANYTHING - GEMINI AI
# --------------------------------------------------

@app.route("/api/learn", methods=["POST"])
def learn():

    if client is None:
        return jsonify({
            "success": False,
            "error": "Gemini API key is not configured."
        }), 500

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "error": "Please provide valid JSON data."
        }), 400

    topic = data.get("topic", "")
    level = data.get("level", "Beginner")

    if not isinstance(topic, str) or not isinstance(level, str):
        return jsonify({
            "success": False,
            "error": "Topic and level must be text."
        }), 400

    topic = topic.strip()
    level = level.strip()

    if not topic:
        return jsonify({
            "success": False,
            "error": "Please provide a topic."
        }), 400

    if level not in ["Beginner", "Intermediate", "Advanced"]:
        return jsonify({
            "success": False,
            "error": "Invalid difficulty level."
        }), 400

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


# --------------------------------------------------
# SYLLABUS MANAGEMENT - CREATE EXAM
# --------------------------------------------------

@app.route("/api/exams", methods=["POST"])
def create_exam():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "error": "Please provide valid JSON data."
        }), 400

    subject_name = data.get("subject_name")
    exam_date = data.get("exam_date")
    daily_hours = data.get("daily_hours", 2.0)
    user_id = data.get("user_id")

    if not isinstance(subject_name, str) or not subject_name.strip():
        return jsonify({
            "success": False,
            "error": "Subject name is required."
        }), 400

    if not isinstance(exam_date, str):
        return jsonify({
            "success": False,
            "error": "Exam date is required in YYYY-MM-DD format."
        }), 400

    try:
        parsed_date = datetime.strptime(
            exam_date, "%Y-%m-%d"
        ).date()
    except ValueError:
        return jsonify({
            "success": False,
            "error": "Invalid exam date. Use YYYY-MM-DD."
        }), 400

    if isinstance(daily_hours, bool) or not isinstance(
        daily_hours, (int, float)
    ):
        return jsonify({
            "success": False,
            "error": "Daily hours must be a number."
        }), 400

    if not 0 < daily_hours <= 24:
        return jsonify({
            "success": False,
            "error": "Daily hours must be between 0 and 24."
        }), 400

    if user_id is not None:
        if isinstance(user_id, bool) or not isinstance(user_id, int):
            return jsonify({
                "success": False,
                "error": "Invalid user ID."
            }), 400

        if not User.query.get(user_id):
            return jsonify({
                "success": False,
                "error": "User not found."
            }), 404

    exam = Exam(
        user_id=user_id,
        subject_name=subject_name.strip(),
        exam_date=parsed_date,
        daily_hours=float(daily_hours)
    )

    try:
        db.session.add(exam)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Exam created successfully.",
            "exam": {
                "id": exam.id,
                "subject_name": exam.subject_name,
                "exam_date": exam.exam_date.isoformat(),
                "daily_hours": exam.daily_hours
            }
        }), 201

    except Exception:
        db.session.rollback()
        app.logger.exception("Exam creation failed")

        return jsonify({
            "success": False,
            "error": "Unable to create exam."
        }), 500


# --------------------------------------------------
# SYLLABUS MANAGEMENT - ADD TOPIC
# --------------------------------------------------

@app.route("/api/syllabus/topics", methods=["POST"])
def add_syllabus_topic():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "error": "Please provide valid JSON data."
        }), 400

    exam_id = data.get("exam_id")
    topic_name = data.get("topic_name")
    unit_name = data.get("unit_name")
    difficulty = data.get("difficulty", "Medium")
    estimated_hours = data.get("estimated_hours", 1.0)

    if isinstance(exam_id, bool) or not isinstance(exam_id, int):
        return jsonify({
            "success": False,
            "error": "A valid exam ID is required."
        }), 400

    exam = db.session.get(Exam, exam_id)

    if not exam:
        return jsonify({
            "success": False,
            "error": "Exam not found."
        }), 404

    if not isinstance(topic_name, str) or not topic_name.strip():
        return jsonify({
            "success": False,
            "error": "Topic name is required."
        }), 400

    if unit_name is not None and not isinstance(unit_name, str):
        return jsonify({
            "success": False,
            "error": "Unit name must be text."
        }), 400

    if not isinstance(difficulty, str):
        return jsonify({
            "success": False,
            "error": "Difficulty must be text."
        }), 400

    difficulty = difficulty.strip()

    if difficulty not in ["Easy", "Medium", "Hard"]:
        return jsonify({
            "success": False,
            "error": "Difficulty must be Easy, Medium, or Hard."
        }), 400

    if isinstance(estimated_hours, bool) or not isinstance(
        estimated_hours, (int, float)
    ):
        return jsonify({
            "success": False,
            "error": "Estimated hours must be a number."
        }), 400

    if not 0 < estimated_hours <= 1000:
        return jsonify({
            "success": False,
            "error": "Estimated hours must be greater than 0."
        }), 400

    topic = SyllabusTopic(
        exam_id=exam_id,
        unit_name=unit_name.strip() if unit_name else None,
        topic_name=topic_name.strip(),
        difficulty=difficulty,
        estimated_hours=float(estimated_hours)
    )

    try:
        db.session.add(topic)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Syllabus topic added successfully.",
            "topic": {
                "id": topic.id,
                "exam_id": topic.exam_id,
                "unit_name": topic.unit_name,
                "topic_name": topic.topic_name,
                "difficulty": topic.difficulty,
                "estimated_hours": topic.estimated_hours
            }
        }), 201

    except Exception:
        db.session.rollback()
        app.logger.exception("Adding syllabus topic failed")

        return jsonify({
            "success": False,
            "error": "Unable to add syllabus topic."
        }), 500


# --------------------------------------------------
# SYLLABUS MANAGEMENT - GET TOPICS
# --------------------------------------------------

@app.route("/api/syllabus/<int:exam_id>", methods=["GET"])
def get_syllabus(exam_id):

    exam = db.session.get(Exam, exam_id)

    if not exam:
        return jsonify({
            "success": False,
            "error": "Exam not found."
        }), 404

    topics = SyllabusTopic.query.filter_by(
        exam_id=exam_id
    ).order_by(SyllabusTopic.id).all()

    return jsonify({
        "success": True,
        "exam": {
            "id": exam.id,
            "subject_name": exam.subject_name,
            "exam_date": exam.exam_date.isoformat(),
            "daily_hours": exam.daily_hours
        },
        "topics": [
            {
                "id": topic.id,
                "unit_name": topic.unit_name,
                "topic_name": topic.topic_name,
                "difficulty": topic.difficulty,
                "estimated_hours": topic.estimated_hours
            }
            for topic in topics
        ]
    })


# --------------------------------------------------
# SYLLABUS MANAGEMENT - DELETE TOPIC
# --------------------------------------------------

@app.route(
    "/api/syllabus/topics/<int:topic_id>",
    methods=["DELETE"]
)
def delete_syllabus_topic(topic_id):

    topic = db.session.get(SyllabusTopic, topic_id)

    if not topic:
        return jsonify({
            "success": False,
            "error": "Syllabus topic not found."
        }), 404

    try:
        # Remove records linked to this topic first.
        StudyTask.query.filter_by(
            topic_id=topic_id
        ).delete(synchronize_session=False)

        QuizAttempt.query.filter_by(
            topic_id=topic_id
        ).delete(synchronize_session=False)

        TopicMastery.query.filter_by(
            topic_id=topic_id
        ).delete(synchronize_session=False)

        RevisionCard.query.filter_by(
            topic_id=topic_id
        ).delete(synchronize_session=False)

        db.session.delete(topic)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Syllabus topic deleted successfully."
        })

    except Exception:
        db.session.rollback()
        app.logger.exception("Deleting syllabus topic failed")

        return jsonify({
            "success": False,
            "error": "Unable to delete syllabus topic."
        }), 500


# --------------------------------------------------
# RUN APPLICATION
# --------------------------------------------------

if __name__ == "__main__":
    socketio.run(app, debug=True, port=5000)
