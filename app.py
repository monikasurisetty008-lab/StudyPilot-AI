import json
import os
import time
from datetime import datetime, timedelta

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
    RevisionCard,
    FocusSession
)
from utils.pdf_utils import extract_text_from_pdf, extract_text_from_docx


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
socketio = SocketIO(app, cors_allowed_origins="*", async_mode="threading")

init_db(app)
with app.app_context():
    columns = db.engine.connect().exec_driver_sql(
        "PRAGMA table_info(focus_sessions)"
    ).fetchall()

    column_names = [column[1] for column in columns]

    if "feedback" not in column_names:
        db.engine.connect().exec_driver_sql(
            "ALTER TABLE focus_sessions ADD COLUMN feedback VARCHAR(500)"
        )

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

    # Offline fallback when Gemini is unavailable
    def offline_fallback():

        explanation = f"""
STUDYPILOT AI - OFFLINE STUDY MODE

Topic: {topic}
Student Level: {level}

AI explanation is temporarily unavailable.
This is a study guide, not an AI-generated explanation.

1. UNDERSTAND THE TOPIC

Start by finding the definition of {topic} in your textbook
or class notes.

2. IDENTIFY IMPORTANT POINTS

While studying, note down:
- The meaning and purpose of {topic}
- Important terms and concepts
- Main steps, rules or characteristics
- Advantages and applications

3. PRACTICE WITH EXAMPLES

Find two examples related to {topic}.
Try solving or explaining them in your own words.

4. CHECK YOUR UNDERSTANDING

Ask yourself:
- What is {topic}?
- Why is it important?
- How does it work?
- Where can it be used?

5. LEARNING FLOW

Read the topic
      |
Understand the definition
      |
Identify key concepts
      |
Study examples
      |
Practice questions
      |
Revise the topic

NOTE:
This offline guide is provided because the AI service
is currently unavailable. Please refer to your study
material for the actual topic explanation.
"""

        return jsonify({
            "success": True,
            "topic": topic,
            "level": level,
            "explanation": explanation,
            "mode": "offline_fallback",
            "notice": "AI service unavailable. Showing offline study guide."
        }), 200

    # If API key is missing, use offline fallback
    if client is None:
        return offline_fallback()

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
            model="gemini-3.6-flash",
            contents=prompt
        )

        explanation = response.text

        if not explanation or not explanation.strip():
            app.logger.warning("Gemini returned an empty response.")
            return offline_fallback()

        return jsonify({
            "success": True,
            "topic": topic,
            "level": level,
            "explanation": explanation,
            "mode": "ai"
        }), 200

    except Exception:

        app.logger.exception("Gemini API request failed.")

        return offline_fallback()



# --------------------------------------------------
# CREATE EXAM
# --------------------------------------------------

@app.route("/api/exams", methods=["POST"])
def create_exam():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "error": "Please provide valid JSON data."
        }), 400

    subject_name = data.get("subject_name", data.get("subject", ""))
    exam_date = data.get("exam_date")
    daily_hours = data.get("daily_hours", 2)

    if not isinstance(subject_name, str) or not subject_name.strip():
        return jsonify({
            "success": False,
            "error": "Subject name is required."
        }), 400

    if not isinstance(exam_date, str):
        return jsonify({
            "success": False,
            "error": "A valid exam date is required."
        }), 400

    try:
        parsed_date = datetime.strptime(
            exam_date,
            "%Y-%m-%d"
        ).date()
    except ValueError:
        return jsonify({
            "success": False,
            "error": "Exam date must use YYYY-MM-DD format."
        }), 400

    if parsed_date <= datetime.now().date():
        return jsonify({
            "success": False,
            "error": "Exam date must be in the future."
        }), 400

    if isinstance(daily_hours, bool) or not isinstance(
        daily_hours, (int, float)
    ) or not 0 < daily_hours <= 24:
        return jsonify({
            "success": False,
            "error": "Daily hours must be between 0 and 24."
        }), 400

    exam = Exam(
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
# SYLLABUS PDF UPLOAD AND TEXT EXTRACTION
# --------------------------------------------------


@app.route("/api/syllabus/upload-pdf", methods=["POST"])
def upload_syllabus_pdf():

    if "file" not in request.files:
        return jsonify({
            "success": False,
            "error": "Please upload a PDF or DOCX file."
        }), 400

    uploaded_file = request.files["file"]

    if not uploaded_file.filename:
        return jsonify({
            "success": False,
            "error": "No file selected."
        }), 400

    filename = uploaded_file.filename
    extension = filename.lower().rsplit(".", 1)[-1]

    if extension not in ["pdf", "docx"]:
        return jsonify({
            "success": False,
            "error": "Only PDF and DOCX files are supported."
        }), 400

    try:
        if extension == "pdf":
            result = extract_text_from_pdf(uploaded_file)
            document_type = "PDF"
        else:
            result = extract_text_from_docx(uploaded_file)
            document_type = "DOCX"

        if not result["success"]:
            return jsonify({
                "success": False,
                "error": result["error"]
            }), 400

        return jsonify({
            "success": True,
            "message": f"{document_type} uploaded and text extracted successfully.",
            "filename": filename,
            "total_pages": result.get("total_pages"),
            "extracted_text": result["text"]
        }), 200

    except Exception:
        app.logger.exception("Syllabus upload failed")

        return jsonify({
            "success": False,
            "error": "Unable to process the uploaded document."
        }), 500



# --------------------------------------------------
# AI SYLLABUS PARSER
# --------------------------------------------------





@app.route("/api/syllabus/parse", methods=["POST"])
def parse_syllabus():
    import re

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "error": "Please provide valid JSON data.",
            "retryable": False
        }), 400

    extracted_text = data.get("extracted_text", "")

    if not isinstance(extracted_text, str) or not extracted_text.strip():
        return jsonify({
            "success": False,
            "error": "Extracted syllabus text is required.",
            "retryable": False
        }), 400

    if len(extracted_text) > 50000:
        return jsonify({
            "success": False,
            "error": "Syllabus text is too long. Please upload a smaller document.",
            "retryable": False
        }), 400

    unit_pattern = re.compile(
        r"^(unit|chapter|module|section)\s*[-:]?\s*"
        r"(\d+|[ivxlcdm]+)\s*[:.)\-–—]?\s*(.*)$",
        re.IGNORECASE
    )

    numbering_pattern = re.compile(
        r"^\s*(?:(?:\d+(?:\.\d+)*|[ivxlcdm]+)[.)\-:]?\s+|[-•▪◦]\s*)",
        re.IGNORECASE
    )

    ignored_starts = (
    "example", "examples", "eg:", "eg.",
    "note:", "notes:", "for example",
    "for instance", "the following",
    "here are", "some of the",
    "given below", "as follows",
    "in this section", "this section",
    "the various", "refer page", "refer pg",
    "there are", "the steps", "the types",
    "the key", "what you have",
    "what you build", "why it helps",
    "the importance", "the process"
)

    def clean_text(value):
        value = numbering_pattern.sub("", value.strip())
        value = re.sub(r"\s+", " ", value)
        return value.strip(" \t-–—:;•")

    
    
    def looks_like_heading(value):
        value = clean_text(value)

        if not value:
            return False

        lowered = value.casefold()
        words = value.split()

        # Reject explanatory paragraphs and common filler.
        if lowered.startswith(ignored_starts):
            return False

        if len(value) > 90 or len(words) > 9:
            return False

        # Reject sentences.
        if re.search(r"[.!?]\s*$", value):
            return False

        # Reject page headers and page numbers.
        if re.search(r"\bpage\s*\d+\b", lowered):
            return False

        if re.fullmatch(r"\d+", value):
            return False

        # Reject code snippets and expressions.
        if re.search(r"<-|->|==|!=|>=|<=|\+\+|/\*", value):
            return False

        if re.search(r"[{};]", value):
            return False

        if re.search(r"\b(function|return)\s*\(", lowered):
            return False

        # Reject common table column headings.
        if lowered in {
            "operator", "meaning", "example", "result",
            "purpose", "type", "name", "value",
            "input", "output", "function",
            "area", "reason", "format"
        }:
            return False

        # Reject explanatory wording.
        explanation_patterns = (
            r"\bis explained\b",
            r"\bare explained\b",
            r"\bis given\b",
            r"\bare given\b",
            r"\bare discussed\b",
            r"\bis discussed\b",
            r"\bshown in the\b",
            r"\bfor example\b",
            r"\bthe slides\b",
        )

        if any(re.search(pattern, value, re.IGNORECASE)
               for pattern in explanation_patterns):
            return False

        if re.fullmatch(r"\([^)]*\)", value):
            return False

        if re.fullmatch(r"(?:19|20)\d{2}s?", value):
            return False

        if lowered in {
            "flowchart", "diagram", "figure", "illustration"
        }:
            return False

        if len(words) == 1 and len(value) < 3:
            return False

        return True

        units = []

    current_unit = {
        "unit_name": "General Syllabus",
        "topics": []
    }
    units = []
    seen_topics = set()
    found_explicit_units = False

    def add_topic(candidate):
        candidate = clean_text(candidate)

        if not looks_like_heading(candidate):
            return

        # Normalize punctuation and parenthetical descriptions
        # so near-identical headings are not saved twice.
        normalized = re.sub(r"\([^)]*\)", "", candidate)
        normalized = re.sub(r"[^a-zA-Z0-9]+", " ", normalized)
        key = normalized.casefold().strip()

        if key and key not in seen_topics:
            current_unit["topics"].append(candidate)
            seen_topics.add(key)

    def save_current_unit():
        if current_unit["topics"]:
            units.append({
                "unit_name": current_unit["unit_name"],
                "topics": current_unit["topics"]
            })

    # Preserve paragraph and line boundaries from PDF/DOCX text.
    paragraphs = re.split(r"\n+", extracted_text)

    for paragraph in paragraphs:
        line = clean_text(paragraph)

        if not line:
            continue

        # Detect major syllabus units or chapters.
        unit_match = unit_pattern.match(line)

        if unit_match:
            if not found_explicit_units:
                save_current_unit()
                units.clear()
                found_explicit_units = True
            else:
                save_current_unit()

            number = unit_match.group(2).strip()
            title = clean_text(unit_match.group(3))

            current_unit = {
                "unit_name": (
                    title if title else
                    f"{unit_match.group(1).title()} {number}"
                ),
                "topics": []
            }

            seen_topics = set()
            continue

        # Remove common list numbering before heading detection.
        line = clean_text(line)

        if not line:
            continue

        # A short prefix before a colon can be a topic heading,
        # while the remaining text is usually its explanation.
        if ":" in line:
            prefix, remainder = line.split(":", 1)

            if looks_like_heading(prefix):
                add_topic(prefix)
                continue

            # Do not treat the explanation as a separate topic.
            continue

        # Standalone concise headings without a colon.
        if looks_like_heading(line):
            add_topic(line)

    save_current_unit()

    if not units:
        return jsonify({
            "success": False,
            "error": (
                "No syllabus headings could be identified. "
                "Please check the document formatting or add topics manually."
            ),
            "retryable": False
        }), 422

    total_topics = sum(len(unit["topics"]) for unit in units)

    if total_topics == 0:
        return jsonify({
            "success": False,
            "error": "No valid topics were found in the document.",
            "retryable": False
        }), 422

    return jsonify({
        "success": True,
        "message": "Syllabus parsed successfully using the universal heading parser.",
        "units": units
    }), 200




# --------------------------------------------------
# SAVE CONFIRMED AI-GENERATED SYLLABUS
# --------------------------------------------------

@app.route("/api/syllabus/save-parsed", methods=["POST"])
def save_parsed_syllabus():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "success": False,
            "error": "Please provide valid JSON data."
        }), 400

    exam_id = data.get("exam_id")
    units = data.get("units")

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

    if not isinstance(units, list) or not units:
        return jsonify({
            "success": False,
            "error": "Please provide syllabus units."
        }), 400

    topics_to_save = []

    for unit in units:

        if not isinstance(unit, dict):
            return jsonify({
                "success": False,
                "error": "Invalid unit format."
            }), 400

        unit_name = unit.get("unit_name")
        topics = unit.get("topics")

        if not isinstance(unit_name, str) or not unit_name.strip():
            return jsonify({
                "success": False,
                "error": "Every unit must have a valid name."
            }), 400

        if not isinstance(topics, list):
            return jsonify({
                "success": False,
                "error": "Topics must be provided as a list."
            }), 400

        for topic_name in topics:

            if not isinstance(topic_name, str) or not topic_name.strip():
                return jsonify({
                    "success": False,
                    "error": "Invalid topic name."
                }), 400

            topics_to_save.append(
                SyllabusTopic(
                    exam_id=exam_id,
                    unit_name=unit_name.strip(),
                    topic_name=topic_name.strip(),
                    difficulty="Medium",
                    estimated_hours=1.0
                )
            )

    if not topics_to_save:
        return jsonify({
            "success": False,
            "error": "No valid topics found."
        }), 400

    try:
        db.session.add_all(topics_to_save)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Confirmed syllabus saved successfully.",
            "exam_id": exam_id,
            "saved_topics_count": len(topics_to_save)
        }), 201

    except Exception:
        db.session.rollback()
        app.logger.exception("Saving parsed syllabus failed")

        return jsonify({
            "success": False,
            "error": "Unable to save syllabus."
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
    }), 200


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
        }), 200

    except Exception:
        db.session.rollback()
        app.logger.exception("Deleting syllabus topic failed")

        return jsonify({
            "success": False,
            "error": "Unable to delete syllabus topic."
        }), 500


# --------------------------------------------------
# SMART STUDY TIMETABLE GENERATOR
# --------------------------------------------------

@app.route("/api/timetable/generate/<int:exam_id>", methods=["POST"])
def generate_timetable(exam_id):
    print("DEBUG 1: Timetable route entered", flush=True)

    # --------------------------------------------------
    # GET EXAM
    # --------------------------------------------------

    exam = db.session.get(Exam, exam_id)
    print("DEBUG 2: Exam query completed", flush=True)

    if not exam:
        return jsonify({
            "success": False,
            "error": "Exam not found."
        }), 404

    print("DEBUG 3: Exam found", flush=True)

    today = datetime.now().date()
    exam_date = exam.exam_date
    available_days = (exam_date - today).days

    print(
        f"DEBUG 3A: Available days calculated = {available_days}",
        flush=True
    )

    if available_days <= 0:
        return jsonify({
            "success": False,
            "error": "Exam date must be in the future."
        }), 400

    # --------------------------------------------------
    # GET SYLLABUS TOPICS
    # --------------------------------------------------

    print("DEBUG 4: Starting topics query", flush=True)

    topics = SyllabusTopic.query.filter_by(
        exam_id=exam_id
    ).order_by(SyllabusTopic.id).all()

    print(
        f"DEBUG 5: Topics query completed; found {len(topics)} topics",
        flush=True
    )

    if not topics:
        return jsonify({
            "success": False,
            "error": "Please add syllabus topics first."
        }), 400

    # --------------------------------------------------
    # VALIDATE DAILY HOURS
    # --------------------------------------------------

    try:
        daily_hours = float(exam.daily_hours or 0)
    except (TypeError, ValueError):
        daily_hours = 0

    if daily_hours <= 0:
        return jsonify({
            "success": False,
            "error": "Daily study hours must be greater than zero."
        }), 400

    # Reserve the final 20% of available days for revision.
    revision_days = max(1, int(available_days * 0.2))
    learning_days = available_days - revision_days

    print(
        f"DEBUG 6: learning_days={learning_days}, revision_days={revision_days}",
        flush=True
    )

    if learning_days <= 0:
        return jsonify({
            "success": False,
            "error": "Not enough days available to prepare a timetable."
        }), 400

    # --------------------------------------------------
    # GET EXISTING TASKS
    # --------------------------------------------------

    print("DEBUG 7: Starting existing tasks query", flush=True)

    existing_tasks = StudyTask.query.filter_by(
        exam_id=exam_id
    ).all()

    print(
        f"DEBUG 8: Existing tasks query completed; found {len(existing_tasks)} tasks",
        flush=True
    )

    completed_hours_by_topic = {}
    completed_hours_by_date = {}

    for task in existing_tasks:
        if task.status == "Completed":

            if task.topic_id is not None:
                completed_hours_by_topic[task.topic_id] = (
                    completed_hours_by_topic.get(task.topic_id, 0)
                    + float(task.duration or 0)
                )

            completed_hours_by_date[task.scheduled_date] = (
                completed_hours_by_date.get(task.scheduled_date, 0)
                + float(task.duration or 0)
            )

    print("DEBUG 9: Completed tasks processed", flush=True)

    # --------------------------------------------------
    # PREPARE TOPIC WORKLOAD
    # --------------------------------------------------

    topic_workloads = []

    for topic in topics:
        hours = float(topic.estimated_hours or 1.0)

        if topic.difficulty == "Hard":
            hours *= 1.5
        elif topic.difficulty == "Easy":
            hours *= 0.75

        hours = max(0.5, hours)

        completed_hours = completed_hours_by_topic.get(topic.id, 0)
        remaining_hours = max(0, hours - completed_hours)

        if remaining_hours > 0.001:
            topic_workloads.append({
                "topic_id": topic.id,
                "topic_name": topic.topic_name,
                "remaining_hours": round(remaining_hours, 2)
            })

    total_topic_hours = sum(
        item["remaining_hours"]
        for item in topic_workloads
    )

    print(
        f"DEBUG 10: Topic workloads prepared; total hours={total_topic_hours}",
        flush=True
    )

    # --------------------------------------------------
    # CALCULATE DAILY AVAILABLE CAPACITY
    # --------------------------------------------------

    learning_dates = []

    for day in range(learning_days):
        scheduled_date = today + timedelta(days=day)

        already_completed = completed_hours_by_date.get(
            scheduled_date, 0
        )

        remaining_capacity = max(
            0,
            daily_hours - already_completed
        )

        learning_dates.append({
            "date": scheduled_date,
            "capacity": round(remaining_capacity, 2)
        })

    total_capacity = sum(
        item["capacity"]
        for item in learning_dates
    )

    print(
        f"DEBUG 11: Daily capacity calculated; total={total_capacity}",
        flush=True
    )

    if total_topic_hours > total_capacity + 0.001:
        return jsonify({
            "success": False,
            "error": (
                "Your syllabus requires more study hours than "
                "your available time. Increase daily study hours "
                "or adjust topic estimates."
            ),
            "required_hours": round(total_topic_hours, 2),
            "available_hours": round(total_capacity, 2)
        }), 400

    # --------------------------------------------------
    # GENERATE BALANCED DAILY TASKS
    # --------------------------------------------------

    tasks = []
    remaining_hours = total_topic_hours
    topic_index = 0

    try:
        print("DEBUG 12: Starting old generated-task cleanup", flush=True)

        # Remove old generated tasks; preserve completed tasks.
        StudyTask.query.filter(
            StudyTask.exam_id == exam_id,
            StudyTask.status.in_([
                "Pending",
                "Revision",
                "Practice"
            ])
        ).delete(synchronize_session=False)

        print("DEBUG 13: Old generated tasks removed", flush=True)

        print("DEBUG 13A: Starting learning-task scheduling", flush=True)

        # Work in hundredths of an hour to avoid floating-point rounding drift.
        topic_remaining_units = [
            int(round(item["remaining_hours"] * 100))
            for item in topic_workloads
        ]
        topic_index = 0

        for day_info in learning_dates:
            daily_capacity_units = int(round(day_info["capacity"] * 100))
            available_units = daily_capacity_units

            if available_units <= 0:
                continue

            # Fill this day's available time with syllabus topics in order.
            while available_units > 0 and topic_index < len(topic_workloads):
                topic_units = topic_remaining_units[topic_index]

                if topic_units <= 0:
                    topic_index += 1
                    continue

                duration_units = min(topic_units, available_units)

                tasks.append(
                    StudyTask(
                        exam_id=exam_id,
                        topic_id=topic_workloads[topic_index]["topic_id"],
                        scheduled_date=day_info["date"],
                        duration=duration_units / 100.0,
                        status="Pending"
                    )
                )

                topic_remaining_units[topic_index] -= duration_units
                available_units -= duration_units

                if topic_remaining_units[topic_index] <= 0:
                    topic_index += 1

            # Remaining daily time becomes practice and catch-up time.
            if available_units > 0:
                tasks.append(
                    StudyTask(
                        exam_id=exam_id,
                        topic_id=None,
                        scheduled_date=day_info["date"],
                        duration=available_units / 100.0,
                        status="Practice"
                    )
                )

        unscheduled_units = sum(topic_remaining_units)

        print(
            f"DEBUG 14: Learning tasks prepared; task count={len(tasks)}; "
            f"unscheduled_hours={unscheduled_units / 100.0}",
            flush=True
        )

        if unscheduled_units > 0:
            raise ValueError(
                "Unable to schedule all syllabus topics. "
                "Please review your available study hours."
            )

        # --------------------------------------------------
        # ADD FINAL REVISION DAYS
        # --------------------------------------------------

        for day in range(learning_days, available_days):
            scheduled_date = today + timedelta(days=day)

            already_completed = completed_hours_by_date.get(
                scheduled_date, 0
            )

            revision_hours = max(
                0,
                daily_hours - already_completed
            )

            if revision_hours > 0.01:
                tasks.append(
                    StudyTask(
                        exam_id=exam_id,
                        topic_id=None,
                        scheduled_date=scheduled_date,
                        duration=round(revision_hours, 2),
                        status="Revision"
                    )
                )

        print(
            f"DEBUG 15: Revision tasks prepared; total task count={len(tasks)}",
            flush=True
        )

        db.session.add_all(tasks)
        print("DEBUG 16: Tasks added to SQLAlchemy session", flush=True)

        db.session.commit()
        print("DEBUG 17: Database commit successful", flush=True)

        return jsonify({
            "success": True,
            "message": "Balanced study timetable generated successfully.",
            "exam_id": exam_id,
            "total_tasks": len(tasks),
            "total_topic_hours": round(total_topic_hours, 2),
            "available_learning_hours": round(total_capacity, 2),
            "learning_days": learning_days,
            "revision_days": revision_days
        }), 201

    except ValueError as error:
        db.session.rollback()
        app.logger.warning("Timetable validation failed: %s", error)

        return jsonify({
            "success": False,
            "error": str(error)
        }), 400

    except Exception:
        db.session.rollback()
        app.logger.exception("Timetable generation failed")

        return jsonify({
            "success": False,
            "error": "Unable to generate study timetable."
        }), 500


# --------------------------------------------------
# GET GENERATED STUDY TIMETABLE
# --------------------------------------------------

@app.route("/api/timetable/<int:exam_id>", methods=["GET"])
def get_timetable(exam_id):

    exam = db.session.get(Exam, exam_id)

    if not exam:
        return jsonify({
            "success": False,
            "error": "Exam not found."
        }), 404

    tasks = StudyTask.query.filter_by(
        exam_id=exam_id
    ).order_by(
        StudyTask.scheduled_date,
        StudyTask.id
    ).all()

    topics = SyllabusTopic.query.filter_by(
        exam_id=exam_id
    ).all()

    topic_names = {
        topic.id: topic.topic_name
        for topic in topics
    }

    timetable = []

    for task in tasks:

        if task.topic_id is not None:
            topic_name = topic_names.get(
                task.topic_id,
                "Unknown Topic"
            )

        elif task.status == "Revision":
            topic_name = "Revision"

        elif task.status == "Practice":
            topic_name = "Practice & Catch-up"

        else:
            topic_name = "General Study"

        timetable.append({
            "id": task.id,
            "topic_id": task.topic_id,
            "topic_name": topic_name,
            "scheduled_date": task.scheduled_date.isoformat(),
            "duration": task.duration,
            "status": task.status
        })

    return jsonify({
        "success": True,
        "exam_id": exam_id,
        "subject_name": exam.subject_name,
        "total_tasks": len(timetable),
        "timetable": timetable
    }), 200


# --------------------------------------------------
# FOCUS MODE - SESSION APIs
# --------------------------------------------------

@app.route("/api/focus/start", methods=["POST"])
def start_focus_session():

    data = request.get_json(silent=True) or {}

    subject = data.get("subject", "General Study")
    duration = data.get("duration_seconds")
    dnd = data.get("dnd_enabled", False)
    session_type = data.get("session_type", "focus")

    if not isinstance(subject, str) or not subject.strip():
        return jsonify({"success": False, "error": "Invalid subject"}), 400

    if not isinstance(duration, int) or isinstance(duration, bool) or duration <= 0:
        return jsonify({"success": False, "error": "Invalid duration"}), 400

    if session_type not in ["focus", "short_break", "long_break"]:
        return jsonify({
        "success": False,
        "error": "Invalid session type"
    }), 400

    session = FocusSession(
    subject=subject.strip(),
    session_type=session_type,
    duration_seconds=duration,
    elapsed_seconds=0,
    status="running",
    dnd_enabled_requested=dnd
)

    db.session.add(session)
    db.session.commit()

    return jsonify({
        "success": True,
        "message": "Focus session started",
        "session_id": session.id,
        "subject": session.subject,
        "duration_seconds": session.duration_seconds,
        "status": session.status,
        "session_type": session.session_type,
        "dnd_enabled_requested": session.dnd_enabled_requested
    }), 201


@app.route("/api/focus/<int:session_id>/pause", methods=["POST"])
def pause_focus_session(session_id):

    session = db.session.get(FocusSession, session_id)

    if not session:
        return jsonify({"success": False, "error": "Session not found"}), 404

    if session.status != "running":
        return jsonify({"success": False, "error": "Session is not running"}), 400

    session.status = "paused"
    db.session.commit()

    return jsonify({
        "success": True,
        "message": "Focus session paused",
        "session_id": session.id,
        "status": session.status
    })


@app.route("/api/focus/<int:session_id>/resume", methods=["POST"])
def resume_focus_session(session_id):

    session = db.session.get(FocusSession, session_id)

    if not session:
        return jsonify({"success": False, "error": "Session not found"}), 404

    if session.status != "paused":
        return jsonify({"success": False, "error": "Session is not paused"}), 400

    session.status = "running"
    db.session.commit()

    return jsonify({
        "success": True,
        "message": "Focus session resumed",
        "session_id": session.id,
        "status": session.status
    })


@app.route("/api/focus/<int:session_id>/complete", methods=["POST"])
def complete_focus_session(session_id):

    session = db.session.get(FocusSession, session_id)

    if not session:
        return jsonify({"success": False, "error": "Session not found"}), 404

    if session.status != "running":
        return jsonify({"success": False, "error": "Session is not running"}), 400

    data = request.get_json(silent=True) or {}
    elapsed = data.get("elapsed_seconds")

    if not isinstance(elapsed, int) or isinstance(elapsed, bool):
        return jsonify({"success": False, "error": "Invalid elapsed time"}), 400

    if elapsed < 0 or elapsed > session.duration_seconds:
        return jsonify({"success": False, "error": "Elapsed time is outside the session duration"}), 400

    session.elapsed_seconds = elapsed
    session.status = "completed"
    session.completed = True
    session.ended_at = datetime.utcnow()
    if elapsed >= session.duration_seconds:
        motivation = "Amazing! You completed your focus session!"
    elif elapsed >= session.duration_seconds * 0.5:
        motivation = "Good effort! You made progress today!"
    else:
        motivation = "Every minute counts. Keep learning!"
    db.session.commit()

    return jsonify({
        "success": True,
        "message": "Focus session completed",
        "motivation": motivation,
        "session_id": session.id,
        "subject": session.subject,
        "elapsed_seconds": session.elapsed_seconds,
        "completed": session.completed
    })

# --------------------------------------------------
# FOCUS MODE - SESSION HISTORY
# --------------------------------------------------

@app.route("/api/focus/history", methods=["GET"])
def get_focus_history():

    sessions = FocusSession.query.order_by(
        FocusSession.started_at.desc()
    ).all()

    history = []

    for session in sessions:
        history.append({
            "session_id": session.id,
            "subject": session.subject,
            "session_type": session.session_type,
            "duration_seconds": session.duration_seconds,
            "elapsed_seconds": session.elapsed_seconds,
            "status": session.status,
            "completed": session.completed,
            "started_at": (
                session.started_at.isoformat()
                if session.started_at else None
            ),
            "ended_at": (
                session.ended_at.isoformat()
                if session.ended_at else None
            )
        })

    return jsonify({
        "success": True,
        "total_sessions": len(history),
        "history": history
    }), 200


# --------------------------------------------------
# FOCUS MODE - STATISTICS
# --------------------------------------------------

@app.route("/api/focus/stats", methods=["GET"])
def get_focus_stats():

    sessions = FocusSession.query.filter_by(
        session_type="focus",
        completed=True
    ).all()

    today = datetime.utcnow().date()

    week_start = today - timedelta(days=today.weekday())

    daily_seconds = 0
    weekly_seconds = 0
    total_seconds = 0

    subject_stats = {}

    for session in sessions:

        seconds = session.elapsed_seconds or 0

        total_seconds += seconds

        if session.started_at:

            session_date = session.started_at.date()

            # Daily statistics
            if session_date == today:
                daily_seconds += seconds

            # Weekly statistics
            if session_date >= week_start and session_date <= today:
                weekly_seconds += seconds

        # Subject-wise statistics
        subject = session.subject

        subject_stats[subject] = (
            subject_stats.get(subject, 0) + seconds
        )

    return jsonify({
        "success": True,

        "completed_sessions": len(sessions),

        "total_focus_seconds": total_seconds,
        "total_focus_minutes": round(total_seconds / 60, 2),

        "daily_focus_seconds": daily_seconds,
        "daily_focus_minutes": round(daily_seconds / 60, 2),

        "weekly_focus_seconds": weekly_seconds,
        "weekly_focus_minutes": round(weekly_seconds / 60, 2),

        "subject_wise_seconds": subject_stats
    }), 200


@app.route("/api/focus/<int:session_id>/feedback", methods=["POST"])
def save_focus_feedback(session_id):

    session = db.session.get(FocusSession, session_id)

    if not session:
        return jsonify({
            "success": False,
            "error": "Session not found"
        }), 404

    data = request.get_json(silent=True) or {}
    feedback = data.get("feedback", "")

    if not isinstance(feedback, str):
        return jsonify({
            "success": False,
            "error": "Feedback must be text"
        }), 400

    if len(feedback) > 500:
        return jsonify({
            "success": False,
            "error": "Feedback cannot exceed 500 characters"
        }), 400

    session.feedback = feedback.strip()

    db.session.commit()

    return jsonify({
        "success": True,
        "message": "Feedback saved successfully",
        "session_id": session.id,
        "feedback": session.feedback
    }), 200


@app.route("/api/focus/<int:session_id>/dnd-consent", methods=["POST"])
def save_dnd_consent(session_id):

    session = db.session.get(FocusSession, session_id)

    if not session:
        return jsonify({
            "success": False,
            "error": "Session not found"
        }), 404

    data = request.get_json(silent=True) or {}
    consent = data.get("dnd_enabled")

    if not isinstance(consent, bool):
        return jsonify({
            "success": False,
            "error": "DND consent must be true or false"
        }), 400

    session.dnd_enabled_requested = consent

    db.session.commit()

    return jsonify({
        "success": True,
        "message": "DND preference saved",
        "session_id": session.id,
        "dnd_enabled_requested": session.dnd_enabled_requested
    }), 200


# --------------------------------------------------
# RUN APPLICATION
# --------------------------------------------------

if __name__ == "__main__":
    socketio.run(app, debug=True, port=5000)
