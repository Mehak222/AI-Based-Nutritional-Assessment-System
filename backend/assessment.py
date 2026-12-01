"""Runtime inference for the saved NutriScan assessment model.

This module never trains or fits a model.  It aggregates the existing food
diary, transforms one fixed feature row, and calls the persisted model.
"""

import csv
import json
from collections import defaultdict
from datetime import date, timedelta
from functools import lru_cache
from pathlib import Path

import joblib
import pandas as pd
from fastapi import HTTPException

from database import AssessmentModel, FoodDiaryEntryModel, LabResultModel, UserProfileModel
from dietary_filters import filtering_note, matches_preference_fallback, matches_preferences

FEATURE_COLS = [
    "gender", "age_years", "calories_kcal", "protein_g", "iron_mg", "calcium_mg",
    "vitamin_d_mcg", "vitamin_b12_mcg", "folate_mcg", "vitamin_a_mcg", "vitamin_c_mg",
    "magnesium_mg", "zinc_mg",
]

RISK_DEFINITIONS = [
    ("iron", "Iron", "iron_mg", 8),
    ("vitamin_d", "Vitamin D", "vitamin_d_mcg", 15),
    ("vitamin_b12", "Vitamin B12", "vitamin_b12_mcg", 2.4),
    ("calcium", "Calcium", "calcium_mg", 1000),
    ("folate", "Folate", "folate_mcg", 400),
    ("vitamin_a", "Vitamin A", "vitamin_a_mcg", 700),
    ("vitamin_c", "Vitamin C", "vitamin_c_mg", 75),
    ("magnesium", "Magnesium", "magnesium_mg", 320),
    ("zinc", "Zinc", "zinc_mg", 8),
    ("protein", "Protein", "protein_g", 50),
]

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "best_model.joblib"
PREPROCESS_PATH = BASE_DIR / "preprocess.joblib"
CATALOG_PATH = BASE_DIR / "food_catalog.csv"


@lru_cache(maxsize=1)
def load_artifacts():
    if not MODEL_PATH.exists() or not PREPROCESS_PATH.exists():
        raise HTTPException(status_code=503, detail="Assessment model files are not installed on the server.")
    return joblib.load(PREPROCESS_PATH), joblib.load(MODEL_PATH)


@lru_cache(maxsize=1)
def food_by_name():
    with CATALOG_PATH.open(encoding="utf-8", newline="") as file:
        catalog = list(csv.DictReader(file))
    return catalog, {row["name"].strip().casefold(): row for row in catalog}


def number(value):
    try:
        return float(value or 0)
    except (TypeError, ValueError):
        return 0.0


def risk_band(probability):
    if probability < 0.35:
        return "LOW"
    if probability <= 0.65:
        return "MODERATE"
    return "HIGH"


def class_one_probability(probability_values, classes):
    """Return P(class=1), including estimators trained with a single class."""
    values = probability_values[0]
    class_values = list(classes)
    return float(values[class_values.index(1)]) if 1 in class_values else 0.0


def apply_lab_boosts(probabilities, labs, sex):
    if not labs:
        return probabilities, {}
    boosts = {}
    female = sex.casefold() == "female"
    if labs.hemoglobin is not None and labs.hemoglobin < (12 if female else 13):
        boosts["iron"] = max(boosts.get("iron", 0), 0.75)
    if labs.ferritin is not None and labs.ferritin < 30:
        boosts["iron"] = max(boosts.get("iron", 0), 0.70)
    if labs.vitamin_d is not None and labs.vitamin_d < 50:
        boosts["vitamin_d"] = 0.65
    if labs.vitamin_b12 is not None and labs.vitamin_b12 < 200:
        boosts["vitamin_b12"] = 0.60
    if labs.calcium is not None and labs.calcium < 8.5:
        boosts["calcium"] = 0.55
    adjusted = {key: max(value, boosts.get(key, 0)) for key, value in probabilities.items()}
    return adjusted, boosts


def get_recommendations(catalog, feature, preferences, limit=5):
    candidates = [row for row in catalog if number(row.get(feature)) > 0 and matches_preferences(row, preferences)]
    source = "strict"
    if not candidates:
        candidates = [row for row in catalog if number(row.get(feature)) > 0 and matches_preference_fallback(row, preferences)]
        source = "compatible_fallback" if candidates else "unavailable"
    candidates.sort(key=lambda row: number(row.get(feature)), reverse=True)
    return ([{"name": row["name"], "nutrient_value": round(number(row.get(feature)), 2)} for row in candidates[:limit]], source)


def run_assessment(db, user_id):
    profile = db.query(UserProfileModel).filter(UserProfileModel.user_id == user_id).first()
    if not profile:
        raise HTTPException(status_code=400, detail="Complete your health profile before running an assessment.")

    end_date = date.today()
    start_date = end_date - timedelta(days=6)
    entries = db.query(FoodDiaryEntryModel).filter(
        FoodDiaryEntryModel.user_id == user_id,
        FoodDiaryEntryModel.entry_date >= start_date,
        FoodDiaryEntryModel.entry_date <= end_date,
    ).all()
    days = sorted({entry.entry_date for entry in entries})
    if len(days) < 3:
        return {"status": "insufficient_data", "days_analyzed": len(days), "required_days": 3,
                "window_start": start_date, "window_end": end_date,
                "message": "Log meals for at least 3 different days to generate your assessment."}

    catalog, names = food_by_name()
    preferences = json.loads(profile.dietary_restrictions or "[]")
    daily = defaultdict(lambda: defaultdict(float))
    unmatched_foods = []
    # nutrient_fields = FEATURE_COLS[2:]

    nutrient_fields = FEATURE_COLS[2:]

    catalog_field_map = {
    "calories_kcal": "energy_kcal",
    }
    
    for entry in entries:
        food = names.get(entry.food.strip().casefold())
        if not food:
            unmatched_foods.append(entry.food)
            continue
        factor = entry.portion_grams / 100
        # for field in nutrient_fields:
        #     daily[entry.entry_date][field] += number(food.get(field)) * factor
        for field in nutrient_fields:
            catalog_field = catalog_field_map.get(field, field)
            daily[entry.entry_date][field] += number(food.get(catalog_field)) * factor

    averages = {field: round(sum(daily[day][field] for day in days) / len(days), 3) for field in nutrient_fields}
    features = {
        "gender": 2 if profile.sex.casefold() == "female" else 1,
        "age_years": profile.age,
        **averages,
    }
    preprocessor, model = load_artifacts()
    transformed = preprocessor.transform(pd.DataFrame([[features[field] for field in FEATURE_COLS]], columns=FEATURE_COLS))
    probability_outputs = model.predict_proba(transformed)
    if len(probability_outputs) != len(RISK_DEFINITIONS):
        raise HTTPException(status_code=500, detail="The saved model does not return the required 10 assessment outputs.")
    raw_probabilities = {
        key: class_one_probability(probability_outputs[index], model.estimators_[index].classes_)
        for index, (key, _, _, _) in enumerate(RISK_DEFINITIONS)
    }
    labs = db.query(LabResultModel).filter(
        LabResultModel.user_id == user_id
    ).first()
    probabilities, boosts = apply_lab_boosts(raw_probabilities, labs, profile.sex)
    risks = []
    for key, name, feature, threshold in RISK_DEFINITIONS:
        low_intake = averages[feature] < threshold
        recommendations, recommendation_source = get_recommendations(catalog, feature, preferences) if probabilities[key] >= 0.45 else ([], "not_eligible")
        risks.append({
            "nutrient": key, "name": name, "probability": round(probabilities[key], 4),
            "percentage": round(probabilities[key] * 100), "level": risk_band(probabilities[key]),
            "reason": f"Low {name.lower()} intake" if low_intake else "Intake recorded in your diary",
            "low_intake": low_intake, "lab_adjusted": key in boosts,
            # Recommendations are rule based: the assessment model produces
            # probabilities, and the recommendation layer keeps risks at or
            # above the established 45% eligibility cutoff.
            "recommended_foods": recommendations,
            "recommendation_source": recommendation_source,
        })
    # wellness_score = round(max(0, min(100, (1 - sum(item["probability"] for item in risks) / len(risks)) * 100)), 1)
    wellness_score = round(max(0, min(100, (1 - sum(probabilities.values()) / len(probabilities)) * 100)), 1)
    features_json = json.dumps(features, sort_keys=True)
    risks_json = json.dumps(risks, sort_keys=True)
    record = db.query(AssessmentModel).filter(
        AssessmentModel.user_id == user_id,
        AssessmentModel.window_start == start_date,
        AssessmentModel.window_end == end_date,
        AssessmentModel.features_json == features_json,
        AssessmentModel.risks_json == risks_json,
    ).order_by(AssessmentModel.created_at.desc()).first()
    if not record:
        record = AssessmentModel(user_id=user_id, window_start=start_date, window_end=end_date, days_analyzed=len(days),
                                 features_json=features_json, risks_json=risks_json, overall_score=wellness_score)
        db.add(record)
        db.commit()
    return {"status": "success", "assessment_id": record.id, "days_analyzed": len(days), "window_days": 7,
            "window_start": start_date, "window_end": end_date, "features": features, "risks": risks,
            "wellness_score": wellness_score, "unmatched_foods": sorted(set(unmatched_foods)),
            "dietary_preferences": preferences, "recommendation_note": filtering_note(preferences)}
