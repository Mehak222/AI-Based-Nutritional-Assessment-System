"""Server-side dietary preference filtering for catalog recommendations.

The IFCT source exposes broad dietary tags.  Neither source provides certified
allergen or ingredient metadata, so this module uses those tags plus
conservative name exclusions and reports its limitations to the UI.
"""

import re

ANIMAL_TERMS = ("chicken", "mutton", "goat", "beef", "pork", "fish", "prawn", "shrimp", "crab", "meat", "lamb", "turkey")
DAIRY_TERMS = ("milk", "cheese", "butter", "ghee", "curd", "yogurt", "yoghurt", "cream", "paneer", "whey", "casein")
EGG_TERMS = ("egg", "albumen")
GLUTEN_TERMS = ("wheat", "barley", "rye", "semolina", "atta", "maida", "gluten", "bread", "pasta")
NUT_TERMS = ("almond", "cashew", "pistachio", "walnut", "peanut", "groundnut", "hazelnut", "pecan", "macadamia", "brazil nut")
PLANT_FALLBACK_TERMS = ("soy", "oat", "mushroom", "millet", "ragi", "rice", "lentil", "bean", "chickpea", "tofu", "spinach", "vegetable", "fruit", "seed")
PLANT_MILK_TERMS = ("soy milk", "oat milk", "rice milk", "coconut milk", "almond milk")


def has_term(text, terms):
    return any(re.search(rf"\b{re.escape(term)}\b", text) for term in terms)


def has_dairy_term(name):
    """Recognize plant milks as non-dairy despite containing the word milk."""
    return has_term(name, DAIRY_TERMS) and not any(term in name for term in PLANT_MILK_TERMS)


def matches_preferences(food, preferences):
    """Return whether a food passes every selected preference."""
    selected = {item.casefold() for item in preferences}
    name = food["name"].casefold()
    tags = food.get("diet_tags", "").casefold()
    non_vegetarian = "nonveg" in tags or has_term(name, ANIMAL_TERMS)

    # USDA foundation rows in this catalog have no dietary classification.
    # For vegetarian/vegan users, retain only IFCT rows explicitly marked
    # vegetarian instead of treating unknown foods as compatible.
    explicitly_vegetarian = "vegetarian" in tags
    if "vegetarian" in selected and (not explicitly_vegetarian or non_vegetarian):
        return False
    if "vegan" in selected and (not explicitly_vegetarian or non_vegetarian or has_dairy_term(name) or has_term(name, EGG_TERMS)):
        return False
    if "gluten-free" in selected and has_term(name, GLUTEN_TERMS):
        return False
    if "dairy-free" in selected and has_dairy_term(name):
        return False
    if "nut allergy" in selected:
        # The catalog does not contain validated allergen metadata. Returning
        # no foods is safer than inferring nut safety from a food name.
        return False
    return True


def matches_preference_fallback(food, preferences):
    """Allow a narrowly identifiable plant-food fallback for untagged USDA rows.

    This is only used after the stricter IFCT-tag rule finds no nutrient
    source. A row must still pass all exclusions and explicitly look like a
    plant food by name; unknown untagged animal foods are never assumed safe.
    """
    selected = {item.casefold() for item in preferences}
    name = food["name"].casefold()
    if "nut allergy" in selected:
        return False
    if "gluten-free" in selected and has_term(name, GLUTEN_TERMS):
        return False
    if "dairy-free" in selected and has_dairy_term(name):
        return False
    requires_plant_fallback = bool(selected & {"vegetarian", "vegan"})
    if requires_plant_fallback:
        if has_term(name, ANIMAL_TERMS + EGG_TERMS) or has_dairy_term(name):
            return False
        return has_term(name, PLANT_FALLBACK_TERMS)
    return True


def filtering_note(preferences):
    selected = {item.casefold() for item in preferences}
    if "nut allergy" in selected:
        return "No recommendations are shown because this catalog has no verified nut-allergen data."
    if selected & {"gluten-free", "dairy-free"}:
        return "Filtered using available catalog names and dietary tags; this is not an allergen-safety guarantee."
    return "Foods filtered according to your dietary preferences."
