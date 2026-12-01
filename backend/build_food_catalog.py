r"""Build a normalized Food Diary catalog from IFCT 2017 and USDA FoodData Central.

Run from the backend directory:
python build_food_catalog.py "C:\path\IFCT2017_compositions.csv" "C:\path\FoodData_Central_foundation_food_csv.zip"
"""

import csv
import sys
import zipfile
from collections import defaultdict
from pathlib import Path


NUTRIENT_COLUMNS = {
    "2047": "energy_kcal",  # Energy (Atwater General Factors)
    "1003": "protein_g",
    "1004": "fat_g",
    "1005": "carbs_g",
    "1079": "fiber_g",
    "1087": "calcium_mg",
    "1089": "iron_mg",
    "1114": "vitamin_d_mcg",
    "1178": "vitamin_b12_mcg",
    "1177": "folate_mcg",
    "1106": "vitamin_a_mcg",
    "1162": "vitamin_c_mg",
    "1090": "magnesium_mg",
    "1095": "zinc_mg",
}
OUTPUT_COLUMNS = ["id", "name", "source", "category", "diet_tags", *NUTRIENT_COLUMNS.values()]


def number(value, default=0.0):
    try:
        return round(float(value), 3)
    except (TypeError, ValueError):
        return default


def read_ifct(path):
    with path.open(encoding="utf-8-sig", newline="") as file:
        for row in csv.DictReader(file):
            yield {
                "id": f"ifct-{row['code']}",
                "name": row["name"].strip(),
                "source": "IFCT 2017",
                "category": row.get("grup", ""),
                "diet_tags": row.get("tags", "").strip(),
                # IFCT energy is supplied in kJ; convert it to kcal for a shared unit.
                "energy_kcal": round(number(row.get("enerc")) / 4.184, 3),
                "protein_g": number(row.get("protcnt")),
                "fat_g": number(row.get("fatce")),
                "carbs_g": number(row.get("choavldf")),
                "fiber_g": number(row.get("fibtg")),
                # IFCT reports minerals in grams; the unified catalog uses milligrams.
                "calcium_mg": round(number(row.get("ca")) * 1000, 3),
                "iron_mg": round(number(row.get("fe")) * 1000, 3),
                "vitamin_d_mcg": round(number(row.get("vitd")) * 1_000_000, 3),
                # IFCT does not expose a dedicated B12 column in this export.
                # Keep it unknown/zero rather than incorrectly treating its
                # generic vitamin-B field as B12. USDA rows include B12.
                "vitamin_b12_mcg": 0.0,
                "folate_mcg": round(number(row.get("folsum")) * 1_000_000, 3),
                "vitamin_a_mcg": round(number(row.get("vita")) * 1_000_000, 3),
                "vitamin_c_mg": round(number(row.get("vitc")) * 1000, 3),
                "magnesium_mg": round(number(row.get("mg")) * 1000, 3),
                "zinc_mg": round(number(row.get("zn")) * 1000, 3),
            }


def read_usda(zip_path):
    with zipfile.ZipFile(zip_path) as archive:
        food_file = next(name for name in archive.namelist() if name.endswith("/food.csv"))
        nutrient_file = next(name for name in archive.namelist() if name.endswith("/food_nutrient.csv"))
        foundation_ids = set()
        foods = {}

        with archive.open(food_file) as file:
            for row in csv.DictReader((line.decode("utf-8") for line in file)):
                if row["data_type"] == "foundation_food":
                    foundation_ids.add(row["fdc_id"])
                    foods[row["fdc_id"]] = row

        nutrients = defaultdict(dict)
        with archive.open(nutrient_file) as file:
            for row in csv.DictReader((line.decode("utf-8") for line in file)):
                if row["fdc_id"] in foundation_ids and row["nutrient_id"] in NUTRIENT_COLUMNS:
                    nutrients[row["fdc_id"]][NUTRIENT_COLUMNS[row["nutrient_id"]]] = number(row["amount"])

    for fdc_id, food in foods.items():
        values = nutrients.get(fdc_id, {})
        yield {
            "id": f"fdc-{fdc_id}",
            "name": food["description"].strip(),
            "source": "USDA FoodData Central",
            "category": "Foundation food",
            "diet_tags": "",
            **{column: values.get(column, 0.0) for column in NUTRIENT_COLUMNS.values()},
        }


def main():
    if len(sys.argv) != 3:
        raise SystemExit("Usage: python build_food_catalog.py <IFCT CSV> <USDA ZIP>")

    records = [*read_ifct(Path(sys.argv[1])), *read_usda(Path(sys.argv[2]))]
    output = Path(__file__).resolve().parent / "food_catalog.csv"
    with output.open("w", encoding="utf-8", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=OUTPUT_COLUMNS)
        writer.writeheader()
        writer.writerows(records)
    print(f"Created {output.name} with {len(records)} foods.")


if __name__ == "__main__":
    main()
