from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

def init_db(app):
    db.init_app(app)

    with app.app_context():
        from database import models
        db.create_all()

    print("StudyPilot AI database initialized successfully!")

# SQLAlchemy() – connects Python with our database system.
# db.init_app(app) – connects the database to our Flask application.
# db.create_all() – creates the tables defined in our models.
