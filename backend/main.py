from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field
import re
import hashlib
import json
import csv
from collections import defaultdict
from functools import lru_cache
from datetime import date, timedelta
from pathlib import Path
from database import init_db, SessionLocal, UserModel, UserProfileModel, FoodDiaryEntryModel, LabResultModel, AssessmentModel
from assessment import RISK_DEFINITIONS, run_assessment
from meal_plan import generate_and_save_plan
from sqlalchemy.orm import Session

app = FastAPI(
    title="NutriScan API",
    description="Backend API for Deficiency Detection & Personalized Meal Planning",
    version="1.0.0"
)

# CORS setup for Vite frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    init_db()

# Dependency to get DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Password Hashing Helper
def hash_password(password: str) -> str:
    salt = "nutriscan_sec_salt_2026"
    return hashlib.sha256((password + salt).encode('utf-8')).hexdigest()

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return hash_password(plain_password) == hashed_password

# Pydantic Schemas
class SignupRequest(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    password: str
    confirm_password: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: int
    first_name: str
    last_name: str
    email: str

class HealthProfileRequest(BaseModel):
    user_id: int
    age: int = Field(ge=1, le=120)
    sex: str
    height_cm: float = Field(gt=0, le=300)
    weight_kg: float = Field(gt=0, le=500)
    activity_level: str
    dietary_restrictions: list[str] = []
    health_goal: str = "Improve energy"

class HealthProfileResponse(HealthProfileRequest):
    id: int

class AccountUpdateRequest(BaseModel):
    user_id: int
    full_name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    current_password: str = ""
    new_password: str = ""
    confirm_new_password: str = ""

class FoodDiaryEntryRequest(BaseModel):
    user_id: int
    entry_date: date
    meal: str
    food: str = Field(min_length=1, max_length=200)
    portion_grams: float = Field(gt=0, le=5000)

class FoodDiaryEntryResponse(FoodDiaryEntryRequest):
    id: int

class LabResultRequest(BaseModel):
    user_id: int
    hemoglobin: float | None = Field(default=None, ge=0)
    vitamin_d: float | None = Field(default=None, ge=0)
    ferritin: float | None = Field(default=None, ge=0)
    vitamin_b12: float | None = Field(default=None, ge=0)
    calcium: float | None = Field(default=None, ge=0)

class LabResultResponse(LabResultRequest):
    id: int

class AssessmentRequest(BaseModel):
    # The existing app has no server-managed session/JWT; this is the signed-in
    # user's id currently held by the frontend, matching the other user routes.
    user_id: int

class MealPlanRequest(BaseModel):
    user_id: int

@lru_cache(maxsize=1)
def get_food_catalog():
    catalog_path = Path(__file__).resolve().parent / "food_catalog.csv"
    if not catalog_path.exists():
        return []
    with catalog_path.open(encoding="utf-8", newline="") as file:
        return list(csv.DictReader(file))

def validate_password_metrics(password: str, confirm_password: str):
    if password != confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match")
    if len(password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters long")
    if not re.search(r"[A-Z]", password):
        raise HTTPException(status_code=400, detail="Password must contain at least 1 uppercase letter")
    if not re.search(r"[a-z]", password):
        raise HTTPException(status_code=400, detail="Password must contain at least 1 lowercase letter")
    if not re.search(r"[0-9]", password):
        raise HTTPException(status_code=400, detail="Password must contain at least 1 number")
    if not re.search(r"[!@#$%^&*()_+\-=\[\]{};':\"\\|,.<>\/?~`]", password):
        raise HTTPException(status_code=400, detail="Password must contain at least 1 special character")

@app.get("/")
def read_root():
    return {"message": "NutriScan API is running"}

@app.post("/api/signup", response_model=UserResponse)
def signup(req: SignupRequest, db: Session = Depends(get_db)):
    validate_password_metrics(req.password, req.confirm_password)
    
    clean_email = req.email.strip().lower()
    existing = db.query(UserModel).filter(UserModel.email == clean_email).first()
    if existing:
        raise HTTPException(status_code=400, detail="User with this email already exists")

    hashed_pw = hash_password(req.password)

    user = UserModel(
        first_name=req.first_name.strip(),
        last_name=req.last_name.strip(),
        email=clean_email,
        hashed_password=hashed_pw
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    return UserResponse(
        id=user.id,
        first_name=user.first_name,
        last_name=user.last_name,
        email=user.email
    )

@app.post("/api/profile", response_model=HealthProfileResponse)
def save_health_profile(req: HealthProfileRequest, db: Session = Depends(get_db)):
    user = db.query(UserModel).filter(UserModel.id == req.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User account not found")

    profile = db.query(UserProfileModel).filter(UserProfileModel.user_id == req.user_id).first()
    profile_data = req.model_dump(exclude={"user_id"})
    profile_data["dietary_restrictions"] = json.dumps(profile_data["dietary_restrictions"])

    if profile:
        for field, value in profile_data.items():
            setattr(profile, field, value)
    else:
        profile = UserProfileModel(user_id=req.user_id, **profile_data)
        db.add(profile)

    db.commit()
    db.refresh(profile)

    return HealthProfileResponse(
        id=profile.id,
        user_id=profile.user_id,
        age=profile.age,
        sex=profile.sex,
        height_cm=profile.height_cm,
        weight_kg=profile.weight_kg,
        activity_level=profile.activity_level,
        dietary_restrictions=json.loads(profile.dietary_restrictions),
        health_goal=profile.health_goal,
    )

@app.get("/api/profile/{user_id}")
def get_profile(user_id: int, db: Session = Depends(get_db)):
    user = db.query(UserModel).filter(UserModel.id == user_id).first()
    profile = db.query(UserProfileModel).filter(UserProfileModel.user_id == user_id).first()
    if not user or not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return {
        "id": user.id, "first_name": user.first_name, "last_name": user.last_name, "email": user.email,
        "age": profile.age, "sex": profile.sex, "height_cm": profile.height_cm, "weight_kg": profile.weight_kg,
        "activity_level": profile.activity_level, "health_goal": profile.health_goal,
        "dietary_restrictions": json.loads(profile.dietary_restrictions),
    }

@app.put("/api/account")
def update_account(req: AccountUpdateRequest, db: Session = Depends(get_db)):
    user = db.query(UserModel).filter(UserModel.id == req.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User account not found")
    clean_email = req.email.strip().lower()
    owner = db.query(UserModel).filter(UserModel.email == clean_email, UserModel.id != user.id).first()
    if owner:
        raise HTTPException(status_code=400, detail="Another account already uses this email")
    parts = req.full_name.strip().split(maxsplit=1)
    user.first_name = parts[0]
    user.last_name = parts[1] if len(parts) > 1 else ""
    user.email = clean_email
    if req.new_password or req.confirm_new_password:
        if not req.current_password or not verify_password(req.current_password, user.hashed_password):
            raise HTTPException(status_code=400, detail="Enter your current password to set a new password")
        validate_password_metrics(req.new_password, req.confirm_new_password)
        user.hashed_password = hash_password(req.new_password)
    db.commit()
    return {"id": user.id, "first_name": user.first_name, "last_name": user.last_name, "email": user.email}

@app.get("/api/diary/{user_id}", response_model=list[FoodDiaryEntryResponse])
def get_diary_entries(user_id: int, entry_date: date, db: Session = Depends(get_db)):
    return db.query(FoodDiaryEntryModel).filter(
        FoodDiaryEntryModel.user_id == user_id,
        FoodDiaryEntryModel.entry_date == entry_date,
    ).order_by(FoodDiaryEntryModel.created_at.desc()).all()

@app.post("/api/diary", response_model=FoodDiaryEntryResponse)
def add_diary_entry(req: FoodDiaryEntryRequest, db: Session = Depends(get_db)):
    if not db.query(UserModel.id).filter(UserModel.id == req.user_id).first():
        raise HTTPException(status_code=404, detail="User account not found")

    entry = FoodDiaryEntryModel(**req.model_dump())
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry

@app.get("/api/labs/{user_id}", response_model=LabResultResponse | None)
def get_lab_results(user_id: int, db: Session = Depends(get_db)):
    return db.query(LabResultModel).filter(LabResultModel.user_id == user_id).first()

@app.post("/api/labs", response_model=LabResultResponse)
def save_lab_results(req: LabResultRequest, db: Session = Depends(get_db)):
    if not db.query(UserModel.id).filter(UserModel.id == req.user_id).first():
        raise HTTPException(status_code=404, detail="User account not found")

    result = db.query(LabResultModel).filter(LabResultModel.user_id == req.user_id).first()
    values = req.model_dump(exclude={"user_id"})
    if result:
        for field, value in values.items():
            setattr(result, field, value)
    else:
        result = LabResultModel(user_id=req.user_id, **values)
        db.add(result)
    db.commit()
    db.refresh(result)
    return result

@app.post("/api/assess")
def assess(req: AssessmentRequest, db: Session = Depends(get_db)):
    if not db.query(UserModel.id).filter(UserModel.id == req.user_id).first():
        raise HTTPException(status_code=404, detail="User account not found")
    return run_assessment(db, req.user_id)

@app.post("/api/meal-plan")
def create_meal_plan(req: MealPlanRequest, db: Session = Depends(get_db)):
    if not db.query(UserModel.id).filter(UserModel.id == req.user_id).first():
        raise HTTPException(status_code=404, detail="User account not found")
    return generate_and_save_plan(db, req.user_id)

@app.get("/api/dashboard/{user_id}")
def get_dashboard(user_id: int, db: Session = Depends(get_db)):
    if not db.query(UserModel.id).filter(UserModel.id == user_id).first():
        raise HTTPException(status_code=404, detail="User account not found")

    week_start = date.today() - timedelta(days=6)
    logged_days = db.query(FoodDiaryEntryModel.entry_date).filter(
        FoodDiaryEntryModel.user_id == user_id,
        FoodDiaryEntryModel.entry_date >= week_start,
        FoodDiaryEntryModel.entry_date <= date.today(),
    ).distinct().count()
    latest = db.query(AssessmentModel).filter(AssessmentModel.user_id == user_id).order_by(AssessmentModel.created_at.desc()).first()
    if not latest:
        return {"days_logged": logged_days, "latest_assessment": None, "intake": [], "risks": []}

    features = json.loads(latest.features_json)
    risks = json.loads(latest.risks_json)
    intake = []
    for _, name, field, rda in RISK_DEFINITIONS:
        if field in features:
            value = round(float(features.get(field, 0)), 1)
            intake.append({"name": name, "value": value, "rda": rda, "percentage": round((value / rda) * 100, 1) if rda else 0})
    return {
        "days_logged": logged_days,
        "latest_assessment": {"id": latest.id, "wellness_score": latest.overall_score, "created_at": latest.created_at, "days_analyzed": latest.days_analyzed},
        "intake": intake,
        "risks": sorted(risks, key=lambda item: item.get("probability", 0), reverse=True)[:3],
    }

@app.get("/api/progress/{user_id}")
def get_progress(user_id: int, db: Session = Depends(get_db)):
    if not db.query(UserModel.id).filter(UserModel.id == user_id).first():
        raise HTTPException(status_code=404, detail="User account not found")
    records = db.query(AssessmentModel).filter(AssessmentModel.user_id == user_id).order_by(AssessmentModel.created_at.asc()).all()
    weekly = defaultdict(lambda: {"scores": [], "risk_averages": [], "nutrient_probabilities": defaultdict(list), "assessment_count": 0})
    for record in records:
        risks = json.loads(record.risks_json)
        week_start = record.created_at.date() - timedelta(days=record.created_at.weekday())
        bucket = weekly[week_start]
        bucket["scores"].append(record.overall_score)
        bucket["risk_averages"].append(sum(item.get("probability", 0) for item in risks) / len(risks) * 100 if risks else 0)
        bucket["assessment_count"] += 1
        for risk in risks:
            bucket["nutrient_probabilities"][risk["nutrient"]].append(risk.get("probability", 0))

    history = []
    for index, week_start in enumerate(sorted(weekly), start=1):
        bucket = weekly[week_start]
        risk_averages = {
            nutrient: sum(values) / len(values)
            for nutrient, values in bucket["nutrient_probabilities"].items()
        }
        top = sorted(risk_averages.items(), key=lambda item: item[1], reverse=True)[:2]
        history.append({
            "week": f"Week {index}",
            "week_start": week_start.isoformat(),
            "wellness_score": round(sum(bucket["scores"]) / len(bucket["scores"]), 1),
            "average_risk": round(sum(bucket["risk_averages"]) / len(bucket["risk_averages"]), 1),
            "assessment_count": bucket["assessment_count"],
            "highest_risks": [
                {"nutrient": nutrient, "name": next((risk[1] for risk in RISK_DEFINITIONS if risk[0] == nutrient), nutrient), "percentage": round(probability * 100)}
                for nutrient, probability in top
            ],
        })
    return {"history": history}

@app.get("/api/foods/search")
def search_foods(q: str, limit: int = 8):
    query = q.strip().lower()
    if len(query) < 2:
        return []

    matches = [food for food in get_food_catalog() if query in food["name"].lower()]
    matches.sort(key=lambda food: (not food["name"].lower().startswith(query), len(food["name"])))
    return matches[:max(1, min(limit, 15))]

@app.post("/api/login", response_model=UserResponse)
def login(req: LoginRequest, db: Session = Depends(get_db)):
    clean_email = req.email.strip().lower()
    user = db.query(UserModel).filter(UserModel.email == clean_email).first()
    
    if not user or not verify_password(req.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email address or password")
    
    return UserResponse(
        id=user.id,
        first_name=user.first_name,
        last_name=user.last_name,
        email=user.email
    )
