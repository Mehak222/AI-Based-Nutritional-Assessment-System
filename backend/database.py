from sqlalchemy import create_engine, Column, Integer, String, DateTime, Float, Text, ForeignKey, Date
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import datetime
from pathlib import Path

DATABASE_FILE = Path(__file__).resolve().parent / "user_details.db"
SQLALCHEMY_DATABASE_URL = f"sqlite:///{DATABASE_FILE.as_posix()}"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

class UserModel(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class UserProfileModel(Base):
    __tablename__ = "user_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False, index=True)
    age = Column(Integer, nullable=False)
    sex = Column(String, nullable=False)
    height_cm = Column(Float, nullable=False)
    weight_kg = Column(Float, nullable=False)
    activity_level = Column(String, nullable=False)
    dietary_restrictions = Column(Text, nullable=False, default="[]")
    health_goal = Column(String, nullable=False, default="Improve energy")
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

class FoodDiaryEntryModel(Base):
    __tablename__ = "food_diary_entries"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    entry_date = Column(Date, nullable=False, index=True)
    meal = Column(String, nullable=False)
    food = Column(String, nullable=False)
    portion_grams = Column(Float, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class LabResultModel(Base):
    __tablename__ = "lab_results"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False, index=True)
    hemoglobin = Column(Float, nullable=True)
    vitamin_d = Column(Float, nullable=True)
    ferritin = Column(Float, nullable=True)
    vitamin_b12 = Column(Float, nullable=True)
    calcium = Column(Float, nullable=True)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

class AssessmentModel(Base):
    __tablename__ = "assessments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    window_start = Column(Date, nullable=False)
    window_end = Column(Date, nullable=False)
    days_analyzed = Column(Integer, nullable=False)
    features_json = Column(Text, nullable=False)
    risks_json = Column(Text, nullable=False)
    overall_score = Column(Float, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class MealPlanModel(Base):
    __tablename__ = "meal_plans"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    focus_nutrients_json = Column(Text, nullable=False)
    preferences_json = Column(Text, nullable=False)
    plan_json = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

def init_db():
    Base.metadata.create_all(bind=engine)
    # Existing SQLite databases predate health_goal. Apply the small additive
    # migration without creating a second profile table.
    with engine.begin() as connection:
        columns = {row[1] for row in connection.exec_driver_sql("PRAGMA table_info(user_profiles)")}
        if "health_goal" not in columns:
            connection.exec_driver_sql("ALTER TABLE user_profiles ADD COLUMN health_goal VARCHAR NOT NULL DEFAULT 'Improve energy'")
