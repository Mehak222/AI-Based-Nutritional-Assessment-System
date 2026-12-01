import csv
from collections import defaultdict

with open("food_catalog.csv", encoding="utf-8", newline="") as f:
    rows = list(csv.DictReader(f))

duplicates = defaultdict(list)

for row in rows:
    key = row["name"].strip().casefold()
    duplicates[key].append(row)

for name, rows_list in duplicates.items():
    if len(rows_list) > 1:
        print("\n", name)

        for row in rows_list:
            print(
                "  id:", row["id"],
                "| source:", row["source"],
                "| category:", row["category"]
            )