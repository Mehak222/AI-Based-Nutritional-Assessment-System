"""Rule-based seven-day meal plans built from the existing assessment and catalog."""

import json
from datetime import date

from fastapi import HTTPException

from assessment import RISK_DEFINITIONS, food_by_name, number, run_assessment
from dietary_filters import filtering_note, matches_preferences
from database import MealPlanModel

MEALS = ("Breakfast", "Lunch", "Dinner", "Snack")
DAYS = ("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday")
DEFICIENCY_THRESHOLD = 0.45


def meal_display_name(name):
    """Use the primary food name rather than long source-dataset descriptions."""
    return name.split(",", 1)[0].strip()


def realistic_portion_grams(food):
    """Return a practical single-meal serving for a catalog food.

    Catalog nutrient values are per 100 g. These servings are used both in
    the label and when ranking foods, so a spice is not treated as a 100 g
    meal and its nutrition contribution is scaled correctly.
    """
    name = food["name"].casefold()
    category = food.get("category", "").casefold()

    if any(term in name for term in ("turmeric", "cumin", "pepper", "coriander", "cinnamon", "chilli", "ginger powder", "garlic powder", "mace", "omum", "ajwain", "cardamom", "clove", "parsley")):
        return 5
    if any(term in name for term in ("oil", "ghee", "butter")):
        return 10
    if any(term in name for term in ("seed", "sesame", "gingelly", "poppy", "flax", "niger", "garden cress")):
        return 15
    if any(term in name for term in ("nut", "almond", "cashew", "walnut", "pistachio", "peanut")):
        return 30
    if any(term in name for term in ("milk", "lassi")):
        return 250
    if any(term in name for term in ("yogurt", "yoghurt", "curd")):
        return 200
    if any(term in name for term in ("cheese", "paneer")):
        return 75
    if any(term in name for term in ("rice", "khichdi", "porridge", "oatmeal")) and "flour" not in name:
        return 150
    if any(term in name for term in ("dal", "lentil", "chickpea", "bean", "pea")):
        return 150
    if any(term in name for term in ("flour", "atta", "semolina", "millet", "maize", "jowar")):
        return 60
    if any(term in name for term in ("chicken", "fish", "prawn", "shrimp", "meat", "beef", "mutton", "egg")):
        return 100
    if any(term in name for term in ("leaf", "leaves", "spinach", "vegetable", "carrot", "broccoli", "tomato", "cabbage", "pumpkin")) or "vegetable" in category:
        return 100
    if any(term in name for term in ("banana", "apple", "orange", "mango", "guava", "papaya", "grape", "fruit", "raisins", "dates")) or "fruit" in category:
        return 150
    return 100


def focus_nutrients(assessment):
    """Keep assessment risks at or above 45%; model bands remain unchanged."""
    return [risk for risk in assessment["risks"] if risk["probability"] >= DEFICIENCY_THRESHOLD]


def food_score(food, focus):
    feature_by_key = {key: feature for key, _, feature, _ in RISK_DEFINITIONS}
    threshold_by_key = {key: threshold for key, _, _, threshold in RISK_DEFINITIONS}
    factor = realistic_portion_grams(food) / 100
    return sum(
        (number(food.get(feature_by_key[risk["nutrient"]])) * factor) / threshold_by_key[risk["nutrient"]]
        for risk in focus
    )


def build_plan(assessment):
    focus = focus_nutrients(assessment)
    if not focus:
        return {"status": "no_focus_nutrients", "focus_nutrients": [], "plan": [],
                "message": "No nutrient risks at or above 45% were detected for a meal plan."}

    catalog, _ = food_by_name()
    preferences = assessment["dietary_preferences"]
    candidates = [food for food in catalog if matches_preferences(food, preferences) and food_score(food, focus) > 0]
    # A plan needs at most 56 foods.  Distinct food names prevent duplicate
    # source rows from becoming duplicate meal suggestions.
    deduplicated = {}
    for food in candidates:
        key = food["name"].strip().casefold()
        if key not in deduplicated or food_score(food, focus) > food_score(deduplicated[key], focus):
            deduplicated[key] = food
    ranked = sorted(deduplicated.values(), key=lambda food: (-food_score(food, focus), food["name"]))
    if len(ranked) < 2:
        raise HTTPException(status_code=400, detail="Not enough foods match your saved dietary preferences to create a meal plan.")

    focus_names = [risk["name"] for risk in focus]
    plan = []
    cursor = 0
    for day_name in DAYS:
        used_today = set()
        meals = []
        for meal_name in MEALS:
            selected = []
            attempts = 0
            while len(selected) < 2 and attempts < len(ranked) * 2:
                food = ranked[cursor % len(ranked)]
                cursor += 1
                attempts += 1
                # Compare the simplified name used by the UI, so separate
                # catalog variants cannot appear as duplicate visible foods.
                food_key = meal_display_name(food["name"]).casefold()
                if food_key in used_today:
                    continue
                used_today.add(food_key)
                selected.append({
                    "name": food["name"],
                    "display_name": meal_display_name(food["name"]),
                    "portion_grams": realistic_portion_grams(food),
                    "nutrient_score": round(food_score(food, focus), 2),
                })
            if len(selected) < 2:
                raise HTTPException(status_code=400, detail="Not enough distinct foods match your preferences to avoid duplicates within each day.")
            meals.append({"meal": meal_name, "foods": selected, "targets": focus_names})
        plan.append({"day": day_name, "meals": meals})

    return {"status": "success", "focus_nutrients": focus_names, "plan": plan,
            "dietary_preferences": preferences, "recommendation_note": filtering_note(preferences)}


def generate_and_save_plan(db, user_id):
    assessment = run_assessment(db, user_id)
    if assessment["status"] != "success":
        return assessment
    result = build_plan(assessment)
    if result["status"] != "success":
        return result
    record = MealPlanModel(
        user_id=user_id,
        focus_nutrients_json=json.dumps(result["focus_nutrients"]),
        preferences_json=json.dumps(result["dietary_preferences"]),
        plan_json=json.dumps(result["plan"]),
    )
    db.add(record)
    db.commit()
    result["meal_plan_id"] = record.id
    result["created_date"] = date.today()
    return result
