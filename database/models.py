
from datetime import datetime
from database.db import db


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(255))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class Exam(db.Model):
    __tablename__ = "exams"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"))
    subject_name = db.Column(db.String(150), nullable=False)
    exam_date = db.Column(db.Date, nullable=False)
    daily_hours = db.Column(db.Float, default=2.0)


class SyllabusTopic(db.Model):
    __tablename__ = "syllabus_topics"

    id = db.Column(db.Integer, primary_key=True)
    exam_id = db.Column(db.Integer, db.ForeignKey("exams.id"))
    unit_name = db.Column(db.String(150))
    topic_name = db.Column(db.String(200), nullable=False)
    difficulty = db.Column(db.String(30), default="Medium")
    estimated_hours = db.Column(db.Float, default=1.0)


class StudyTask(db.Model):
    __tablename__ = "study_tasks"

    id = db.Column(db.Integer, primary_key=True)
    exam_id = db.Column(db.Integer, db.ForeignKey("exams.id"))
    topic_id = db.Column(db.Integer, db.ForeignKey("syllabus_topics.id"))
    scheduled_date = db.Column(db.Date, nullable=False)
    duration = db.Column(db.Float, default=1.0)
    status = db.Column(db.String(30), default="Pending")


class QuizAttempt(db.Model):
    __tablename__ = "quiz_attempts"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"))
    topic_id = db.Column(db.Integer, db.ForeignKey("syllabus_topics.id"))
    score = db.Column(db.Integer, default=0)
    total_questions = db.Column(db.Integer, default=0)
    attempt_number = db.Column(db.Integer, default=1)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class TopicMastery(db.Model):
    __tablename__ = "topic_mastery"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"))
    topic_id = db.Column(db.Integer, db.ForeignKey("syllabus_topics.id"))
    mastery_level = db.Column(db.String(30), default="Low")
    last_score = db.Column(db.Float, default=0.0)
    revision_required = db.Column(db.Boolean, default=True)
    last_updated = db.Column(db.DateTime, default=datetime.utcnow)


class RevisionCard(db.Model):
    __tablename__ = "revision_cards"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"))
    topic_id = db.Column(db.Integer, db.ForeignKey("syllabus_topics.id"))
    question = db.Column(db.Text, nullable=False)
    answer = db.Column(db.Text, nullable=False)
    status = db.Column(db.String(30), default="Revise Again")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class StudyRoom(db.Model):
    __tablename__ = "study_rooms"

    id = db.Column(db.Integer, primary_key=True)
    room_code = db.Column(db.String(20), unique=True, nullable=False)
    created_by = db.Column(db.Integer, db.ForeignKey("users.id"))
    shared_goal = db.Column(db.String(250))
    timer_seconds = db.Column(db.Integer, default=0)
    is_active = db.Column(db.Boolean, default=True)

class FocusSession(db.Model):
    __tablename__ = "focus_sessions"

    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=True
    )

    subject = db.Column(
        db.String(150),
        default="General Study"
    )

    # focus, short_break, long_break
    session_type = db.Column(
        db.String(30),
        default="focus",
        nullable=False
    )

    duration_seconds = db.Column(
        db.Integer,
        nullable=False
    )

    elapsed_seconds = db.Column(
        db.Integer,
        default=0
    )

    # running, paused, completed, cancelled
    status = db.Column(
        db.String(30),
        default="running"
    )

    started_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )

    ended_at = db.Column(db.DateTime)

    completed = db.Column(
        db.Boolean,
        default=False
    )

    # User's DND consent for this session
    dnd_enabled_requested = db.Column(
        db.Boolean,
        default=False
    )
    feedback = db.Column(
        db.String(500),
        nullable=True
    )