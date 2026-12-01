import sqlite3
import os

db_path = os.path.join(os.path.dirname(__file__), "user_details.db")

def view_users():
    if not os.path.exists(db_path):
        print("Database file 'user_details.db' does not exist yet. Run the backend or register a user first.")
        return

    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()

    try:
        cursor.execute("""
            SELECT users.id, users.first_name, users.last_name, users.email,
                   user_profiles.age, user_profiles.sex, user_profiles.height_cm,
                   user_profiles.weight_kg, user_profiles.activity_level,
                   user_profiles.dietary_restrictions
            FROM users
            LEFT JOIN user_profiles ON user_profiles.user_id = users.id
            ORDER BY users.id
        """)
        rows = cursor.fetchall()
        
        if not rows:
            print("No users registered in 'user_details.db' yet.")
            return

        print("\n" + "="*95)
        print(f"{'ID':<5} | {'Name':<22} | {'Email':<28} | {'Age':<4} | {'Sex':<12} | {'Height':<8} | {'Weight':<8} | Activity")
        print("="*95)
        for row in rows:
            user_id, first_name, last_name, email, age, sex, height, weight, activity, restrictions = row
            name = f"{first_name} {last_name}"
            print(f"{user_id:<5} | {name:<22} | {email:<28} | {str(age or '-'): <4} | {str(sex or '-'): <12} | {str(height or '-'): <8} | {str(weight or '-'): <8} | {activity or '-'}")
            if restrictions:
                print(f"      Dietary restrictions: {restrictions}")

            cursor.execute("""
                SELECT hemoglobin, vitamin_d, ferritin, vitamin_b12, calcium
                FROM lab_results WHERE user_id = ?
            """, (user_id,))
            lab_result = cursor.fetchone()
            if lab_result:
                hemoglobin, vitamin_d, ferritin, vitamin_b12, calcium = lab_result
                print(
                    "      Lab results: "
                    f"Hemoglobin={hemoglobin if hemoglobin is not None else '-'}, "
                    f"Vitamin D={vitamin_d if vitamin_d is not None else '-'}, "
                    f"Ferritin={ferritin if ferritin is not None else '-'}, "
                    f"Vitamin B12={vitamin_b12 if vitamin_b12 is not None else '-'}, "
                    f"Calcium={calcium if calcium is not None else '-'}"
                )

            cursor.execute("""
                SELECT entry_date, meal, food, portion_grams
                FROM food_diary_entries WHERE user_id = ?
                ORDER BY entry_date DESC, created_at DESC
            """, (user_id,))
            diary_entries = cursor.fetchall()
            if diary_entries:
                print("      Food diary entries:")
                for entry_date, meal, food, portion_grams in diary_entries:
                    print(f"        - {entry_date} | {meal}: {food} ({portion_grams} g)")

            cursor.execute("""
                SELECT created_at, days_analyzed, overall_score
                FROM assessments WHERE user_id = ?
                ORDER BY created_at DESC LIMIT 1
            """, (user_id,))
            assessment = cursor.fetchone()
            if assessment:
                created_at, days_analyzed, overall_score = assessment
                print(f"      Latest assessment: {overall_score}% wellness | {days_analyzed} days | {created_at}")
        print("="*95 + "\n")
    except sqlite3.OperationalError as e:
        print("Table 'users' has not been created yet. Start the backend app first.")
    finally:
        conn.close()

if __name__ == "__main__":
    view_users()
