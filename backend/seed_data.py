import json
import random
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

CUISINES = ["North Indian", "South Indian", "Chinese", "Mughlai", "Fast Food"]
TIME_SLOTS = ["Breakfast", "Lunch", "Evening", "Dinner", "Late Night"]


def build_menu_items() -> list[dict]:
    return [
        {
            "id": "menu-01",
            "name": "Rajma Chawal Bowl",
            "cuisine": "North Indian",
            "price": 95,
            "dietary": "veg",
            "time_slots": ["Lunch", "Dinner"],
            "rating": 4.5,
            "popularity": 0.92,
            "prep_time": 10,
            "is_demo": True,
        },
        {
            "id": "menu-02",
            "name": "Paneer Butter Masala Thali",
            "cuisine": "North Indian",
            "price": 180,
            "dietary": "veg",
            "time_slots": ["Lunch", "Dinner"],
            "rating": 4.6,
            "popularity": 0.94,
            "prep_time": 15,
            "is_demo": True,
        },
        {
            "id": "menu-03",
            "name": "Aloo Paratha with Curd & Pickle",
            "cuisine": "North Indian",
            "price": 85,
            "dietary": "veg",
            "time_slots": ["Breakfast", "Lunch", "Late Night"],
            "rating": 4.4,
            "popularity": 0.88,
            "prep_time": 12,
            "is_demo": True,
        },
        {
            "id": "menu-04",
            "name": "Masala Dosa with Sambar",
            "cuisine": "South Indian",
            "price": 75,
            "dietary": "veg",
            "time_slots": ["Breakfast", "Evening", "Dinner"],
            "rating": 4.7,
            "popularity": 0.95,
            "prep_time": 10,
            "is_demo": True,
        },
        {
            "id": "menu-05",
            "name": "Idli Vada Combo",
            "cuisine": "South Indian",
            "price": 60,
            "dietary": "veg",
            "time_slots": ["Breakfast", "Evening"],
            "rating": 4.3,
            "popularity": 0.84,
            "prep_time": 8,
            "is_demo": True,
        },
        {
            "id": "menu-06",
            "name": "Egg Kothu Parotta",
            "cuisine": "South Indian",
            "price": 130,
            "dietary": "non-veg",
            "time_slots": ["Dinner", "Late Night"],
            "rating": 4.5,
            "popularity": 0.87,
            "prep_time": 14,
            "is_demo": True,
        },
        {
            "id": "menu-07",
            "name": "Veg Hakka Noodles",
            "cuisine": "Chinese",
            "price": 110,
            "dietary": "veg",
            "time_slots": ["Lunch", "Evening", "Dinner", "Late Night"],
            "rating": 4.3,
            "popularity": 0.89,
            "prep_time": 12,
            "is_demo": True,
        },
        {
            "id": "menu-08",
            "name": "Chicken Manchurian Fried Rice",
            "cuisine": "Chinese",
            "price": 165,
            "dietary": "non-veg",
            "time_slots": ["Lunch", "Dinner", "Late Night"],
            "rating": 4.6,
            "popularity": 0.93,
            "prep_time": 16,
            "is_demo": True,
        },
        {
            "id": "menu-09",
            "name": "Chilli Paneer Dry Bowl",
            "cuisine": "Chinese",
            "price": 145,
            "dietary": "veg",
            "time_slots": ["Evening", "Dinner", "Late Night"],
            "rating": 4.4,
            "popularity": 0.85,
            "prep_time": 14,
            "is_demo": True,
        },
        {
            "id": "menu-10",
            "name": "Chicken Dum Biryani",
            "cuisine": "Mughlai",
            "price": 210,
            "dietary": "non-veg",
            "time_slots": ["Lunch", "Dinner", "Late Night"],
            "rating": 4.8,
            "popularity": 0.98,
            "prep_time": 18,
            "is_demo": True,
        },
        {
            "id": "menu-11",
            "name": "Veg Shahi Biryani",
            "cuisine": "Mughlai",
            "price": 160,
            "dietary": "veg",
            "time_slots": ["Lunch", "Dinner"],
            "rating": 4.2,
            "popularity": 0.78,
            "prep_time": 15,
            "is_demo": True,
        },
        {
            "id": "menu-12",
            "name": "Chicken Seekh Roll",
            "cuisine": "Mughlai",
            "price": 140,
            "dietary": "non-veg",
            "time_slots": ["Evening", "Dinner", "Late Night"],
            "rating": 4.5,
            "popularity": 0.90,
            "prep_time": 12,
            "is_demo": True,
        },
        {
            "id": "menu-13",
            "name": "Cheese Masala Maggi",
            "cuisine": "Fast Food",
            "price": 65,
            "dietary": "veg",
            "time_slots": ["Breakfast", "Evening", "Late Night"],
            "rating": 4.6,
            "popularity": 0.96,
            "prep_time": 8,
            "is_demo": True,
        },
        {
            "id": "menu-14",
            "name": "Crispy Veg Burger & Fries",
            "cuisine": "Fast Food",
            "price": 125,
            "dietary": "veg",
            "time_slots": ["Lunch", "Evening", "Late Night"],
            "rating": 4.2,
            "popularity": 0.82,
            "prep_time": 11,
            "is_demo": True,
        },
        {
            "id": "menu-15",
            "name": "Spicy Chicken Shawarma Wrap",
            "cuisine": "Fast Food",
            "price": 135,
            "dietary": "non-veg",
            "time_slots": ["Evening", "Dinner", "Late Night"],
            "rating": 4.7,
            "popularity": 0.91,
            "prep_time": 10,
            "is_demo": True,
        },
    ]


def build_meal_intents() -> list[dict]:
    now = datetime.now(timezone.utc)
    return [
        {
            "id": "intent-01",
            "student_alias": "NightOwl_24",
            "campus_zone": "Hostel Block A",
            "cuisine": "North Indian",
            "time_window": "Dinner",
            "budget_band": "100-180",
            "created_at": (now - timedelta(minutes=42)).isoformat(),
        },
        {
            "id": "intent-02",
            "student_alias": "ChaiRunner",
            "campus_zone": "Hostel Block A",
            "cuisine": "North Indian",
            "time_window": "Dinner",
            "budget_band": "100-180",
            "created_at": (now - timedelta(minutes=31)).isoformat(),
        },
        {
            "id": "intent-03",
            "student_alias": "CodeAndNoodles",
            "campus_zone": "Library Lawn",
            "cuisine": "Chinese",
            "time_window": "Late Night",
            "budget_band": "100-150",
            "created_at": (now - timedelta(minutes=25)).isoformat(),
        },
        {
            "id": "intent-04",
            "student_alias": "LabSprint_09",
            "campus_zone": "Library Lawn",
            "cuisine": "Chinese",
            "time_window": "Late Night",
            "budget_band": "100-180",
            "created_at": (now - timedelta(minutes=18)).isoformat(),
        },
        {
            "id": "intent-05",
            "student_alias": "FilterKaapiKid",
            "campus_zone": "Academic Block C",
            "cuisine": "South Indian",
            "time_window": "Breakfast",
            "budget_band": "50-100",
            "created_at": (now - timedelta(minutes=12)).isoformat(),
        },
        {
            "id": "intent-06",
            "student_alias": "BiryaniScout",
            "campus_zone": "Hostel Block B",
            "cuisine": "Mughlai",
            "time_window": "Dinner",
            "budget_band": "150-250",
            "created_at": (now - timedelta(minutes=6)).isoformat(),
        },
    ]


def build_demand_aggregates() -> list[dict]:
    rng = random.Random(42)
    today = date.today()
    start_date = today - timedelta(days=13)

    slot_base = {
        "Breakfast": 14,
        "Lunch": 44,
        "Evening": 24,
        "Dinner": 48,
        "Late Night": 36,
    }

    cuisine_affinity = {
        "Breakfast": {
            "North Indian": 0.9,
            "South Indian": 1.45,
            "Chinese": 0.45,
            "Mughlai": 0.3,
            "Fast Food": 1.0,
        },
        "Lunch": {
            "North Indian": 1.4,
            "South Indian": 0.95,
            "Chinese": 1.15,
            "Mughlai": 1.25,
            "Fast Food": 0.85,
        },
        "Evening": {
            "North Indian": 0.7,
            "South Indian": 1.05,
            "Chinese": 1.15,
            "Mughlai": 0.85,
            "Fast Food": 1.4,
        },
        "Dinner": {
            "North Indian": 1.35,
            "South Indian": 0.85,
            "Chinese": 1.15,
            "Mughlai": 1.4,
            "Fast Food": 0.95,
        },
        "Late Night": {
            "North Indian": 0.65,
            "South Indian": 0.55,
            "Chinese": 1.25,
            "Mughlai": 1.15,
            "Fast Food": 1.55,
        },
    }

    records: list[dict] = []
    for day_offset in range(14):
        current_date = start_date + timedelta(days=day_offset)
        weekday = current_date.weekday()
        is_weekend = weekday in (4, 5, 6)
        trend_factor = 1.0 + (day_offset * 0.015)

        for slot in TIME_SLOTS:
            base = slot_base[slot]
            if is_weekend:
                if slot in ("Dinner", "Late Night"):
                    weekend_factor = 1.22
                elif slot == "Breakfast":
                    weekend_factor = 0.78
                else:
                    weekend_factor = 1.05
            else:
                weekend_factor = 1.0

            for cuisine in CUISINES:
                noise = rng.uniform(0.86, 1.14)
                demand = int(
                    round(
                        (base / len(CUISINES))
                        * cuisine_affinity[slot][cuisine]
                        * weekend_factor
                        * trend_factor
                        * noise
                        * 2.2
                    )
                )
                records.append(
                    {
                        "date": current_date.isoformat(),
                        "time_slot": slot,
                        "cuisine": cuisine,
                        "demand_count": max(3, demand),
                        "source_type": "synthetic_demo",
                    }
                )
    return records


def write_json(filename: str, payload: list[dict]) -> None:
    target = BASE_DIR / filename
    target.write_text(json.dumps(payload, indent=2), encoding="utf-8")


def main() -> None:
    write_json("menu_items.json", build_menu_items())
    write_json("meal_intents.json", build_meal_intents())
    write_json("demand_aggregates.json", build_demand_aggregates())
    print("Generated menu_items.json, meal_intents.json, and demand_aggregates.json")


if __name__ == "__main__":
    main()
