import json
import random
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

CUISINES = [
    "North Indian",
    "South Indian",
    "Chinese",
    "Mughlai",
    "Fast Food",
    "Late Night / Combos",
]
TIME_SLOTS = ["Breakfast", "Lunch", "Evening", "Dinner", "Late Night"]


def build_menu_items() -> list[dict]:
    catalog = [
        ("Paneer Tikka", "Tadka Junction", "North Indian", 220, "veg", ["Evening", "Dinner"], 4.6, 0.91, 16, "Starters"),
        ("Veg Seekh Kebab", "Tadka Junction", "North Indian", 180, "veg", ["Evening", "Dinner"], 4.3, 0.81, 14, "Starters"),
        ("Crispy Corn Masala", "Tadka Junction", "North Indian", 145, "veg", ["Evening", "Dinner", "Late Night"], 4.4, 0.85, 11, "Starters"),
        ("Dal Makhani with Butter Naan", "Tadka Junction", "North Indian", 210, "veg", ["Lunch", "Dinner"], 4.7, 0.95, 15, "Mains"),
        ("Paneer Butter Masala Thali", "Tadka Junction", "North Indian", 240, "veg", ["Lunch", "Dinner"], 4.6, 0.94, 16, "Mains"),
        ("Chole Bhature", "Tadka Junction", "North Indian", 120, "veg", ["Breakfast", "Lunch", "Evening"], 4.7, 0.96, 12, "Mains"),
        ("Rajma Chawal Bowl", "Tadka Junction", "North Indian", 110, "veg", ["Lunch", "Dinner"], 4.5, 0.92, 10, "Mains"),
        ("Aloo Paratha with Curd & Pickle", "Tadka Junction", "North Indian", 95, "veg", ["Breakfast", "Lunch", "Late Night"], 4.4, 0.89, 12, "Mains"),
        ("Kadhai Paneer Bowl", "Tadka Junction", "North Indian", 225, "veg", ["Lunch", "Dinner"], 4.5, 0.87, 15, "Mains"),
        ("North Indian Deluxe Student Thali", "Tadka Junction", "North Indian", 265, "veg", ["Lunch", "Dinner"], 4.6, 0.93, 18, "Combos"),
        ("Sweet Punjabi Lassi", "Tadka Junction", "North Indian", 70, "veg", ["Breakfast", "Lunch", "Evening"], 4.5, 0.88, 7, "Beverages"),

        ("Chicken Tikka Skewers", "Nawab Biryani House", "Mughlai", 230, "non-veg", ["Evening", "Dinner"], 4.6, 0.90, 16, "Starters"),
        ("Mutton Galouti Kebab", "Nawab Biryani House", "Mughlai", 280, "non-veg", ["Evening", "Dinner"], 4.7, 0.86, 18, "Starters"),
        ("Paneer Malai Tikka", "Nawab Biryani House", "Mughlai", 215, "veg", ["Evening", "Dinner"], 4.4, 0.83, 15, "Starters"),
        ("Hyderabadi Chicken Dum Biryani", "Nawab Biryani House", "Mughlai", 249, "non-veg", ["Lunch", "Dinner", "Late Night"], 4.8, 0.98, 18, "Mains"),
        ("Paneer Dum Biryani", "Nawab Biryani House", "Mughlai", 210, "veg", ["Lunch", "Dinner"], 4.4, 0.84, 16, "Mains"),
        ("Butter Chicken with Butter Naan", "Nawab Biryani House", "Mughlai", 295, "non-veg", ["Lunch", "Dinner"], 4.8, 0.97, 20, "Mains"),
        ("Kadhai Chicken", "Nawab Biryani House", "Mughlai", 275, "non-veg", ["Lunch", "Dinner"], 4.6, 0.90, 19, "Mains"),
        ("Chicken Seekh Roll", "Nawab Biryani House", "Mughlai", 145, "non-veg", ["Evening", "Dinner", "Late Night"], 4.5, 0.92, 12, "Mains"),
        ("Rumali Roti & Gravy Bowl", "Nawab Biryani House", "Mughlai", 185, "veg", ["Lunch", "Dinner"], 4.2, 0.78, 13, "Mains"),
        ("Nawab Biryani & Kebab Feast", "Nawab Biryani House", "Mughlai", 345, "non-veg", ["Lunch", "Dinner"], 4.8, 0.95, 22, "Combos"),
        ("Rose Mint Sharbat", "Nawab Biryani House", "Mughlai", 65, "veg", ["Lunch", "Evening", "Dinner"], 4.2, 0.76, 7, "Beverages"),

        ("Steamed Veg Momos (8 pcs)", "Wok & Momo Hub", "Chinese", 110, "veg", ["Evening", "Dinner", "Late Night"], 4.5, 0.93, 10, "Starters"),
        ("Kurkure Chicken Momos (6 pcs)", "Wok & Momo Hub", "Chinese", 155, "non-veg", ["Evening", "Dinner", "Late Night"], 4.7, 0.96, 13, "Starters"),
        ("Crispy Veg Spring Rolls", "Wok & Momo Hub", "Chinese", 125, "veg", ["Evening", "Late Night"], 4.3, 0.84, 11, "Starters"),
        ("Chilli Paneer Dry", "Wok & Momo Hub", "Chinese", 195, "veg", ["Evening", "Dinner", "Late Night"], 4.5, 0.91, 14, "Starters"),
        ("Veg Hakka Noodles", "Wok & Momo Hub", "Chinese", 130, "veg", ["Lunch", "Evening", "Dinner", "Late Night"], 4.4, 0.90, 12, "Mains"),
        ("Chicken Schezwan Noodles", "Wok & Momo Hub", "Chinese", 175, "non-veg", ["Lunch", "Dinner", "Late Night"], 4.6, 0.94, 14, "Mains"),
        ("Veg Manchurian Fried Rice", "Wok & Momo Hub", "Chinese", 165, "veg", ["Lunch", "Dinner", "Late Night"], 4.4, 0.87, 14, "Mains"),
        ("Chicken Manchurian Bowl", "Wok & Momo Hub", "Chinese", 190, "non-veg", ["Lunch", "Dinner", "Late Night"], 4.6, 0.92, 16, "Mains"),
        ("Burnt Garlic Fried Rice", "Wok & Momo Hub", "Chinese", 150, "veg", ["Lunch", "Dinner"], 4.3, 0.80, 12, "Mains"),
        ("Momos & Noodles Combo", "Wok & Momo Hub", "Chinese", 230, "veg", ["Evening", "Dinner", "Late Night"], 4.6, 0.94, 15, "Combos"),
        ("Classic Peach Iced Tea", "Wok & Momo Hub", "Chinese", 75, "veg", ["Lunch", "Evening", "Late Night"], 4.3, 0.82, 7, "Beverages"),

        ("Medu Vada (2 pcs)", "Dakshin Express", "South Indian", 70, "veg", ["Breakfast", "Evening"], 4.4, 0.86, 8, "Starters"),
        ("Crispy Ghee Podi Idli", "Dakshin Express", "South Indian", 105, "veg", ["Breakfast", "Evening"], 4.6, 0.89, 10, "Starters"),
        ("Masala Dosa with Sambar", "Dakshin Express", "South Indian", 95, "veg", ["Breakfast", "Evening", "Dinner"], 4.7, 0.96, 10, "Mains"),
        ("Mysore Masala Dosa", "Dakshin Express", "South Indian", 120, "veg", ["Breakfast", "Evening", "Dinner"], 4.6, 0.91, 12, "Mains"),
        ("Onion Tomato Uttapam", "Dakshin Express", "South Indian", 110, "veg", ["Breakfast", "Lunch", "Dinner"], 4.3, 0.82, 12, "Mains"),
        ("Crispy Rava Dosa", "Dakshin Express", "South Indian", 125, "veg", ["Breakfast", "Evening", "Dinner"], 4.5, 0.87, 13, "Mains"),
        ("Idli Vada Combo", "Dakshin Express", "South Indian", 85, "veg", ["Breakfast", "Evening"], 4.4, 0.88, 9, "Mains"),
        ("Curd Rice with Pickle", "Dakshin Express", "South Indian", 90, "veg", ["Lunch", "Dinner"], 4.3, 0.81, 8, "Mains"),
        ("Mini Tiffin Sampler", "Dakshin Express", "South Indian", 185, "veg", ["Breakfast", "Lunch"], 4.7, 0.93, 14, "Combos"),
        ("South Indian Filter Coffee", "Dakshin Express", "South Indian", 60, "veg", ["Breakfast", "Evening", "Late Night"], 4.8, 0.97, 7, "Beverages"),

        ("Peri Peri Masala Fries", "Campus Grill & Slices", "Fast Food", 99, "veg", ["Evening", "Dinner", "Late Night"], 4.5, 0.92, 9, "Starters"),
        ("Cheesy Garlic Bread", "Campus Grill & Slices", "Fast Food", 115, "veg", ["Evening", "Late Night"], 4.4, 0.86, 10, "Starters"),
        ("Margherita Pizza (8\")", "Campus Grill & Slices", "Fast Food", 179, "veg", ["Lunch", "Evening", "Dinner", "Late Night"], 4.5, 0.90, 15, "Mains"),
        ("Tandoori Paneer Pizza (8\")", "Campus Grill & Slices", "Fast Food", 259, "veg", ["Lunch", "Dinner", "Late Night"], 4.7, 0.95, 17, "Mains"),
        ("Chilli Paneer Pizza (8\")", "Campus Grill & Slices", "Fast Food", 249, "veg", ["Lunch", "Dinner", "Late Night"], 4.5, 0.88, 17, "Mains"),
        ("Aloo Tikki Burger", "Campus Grill & Slices", "Fast Food", 85, "veg", ["Lunch", "Evening", "Late Night"], 4.3, 0.87, 9, "Mains"),
        ("Crispy Chicken Burger", "Campus Grill & Slices", "Fast Food", 149, "non-veg", ["Lunch", "Evening", "Dinner", "Late Night"], 4.6, 0.94, 12, "Mains"),
        ("Spicy Chicken Shawarma Wrap", "Campus Grill & Slices", "Fast Food", 160, "non-veg", ["Evening", "Dinner", "Late Night"], 4.7, 0.95, 11, "Mains"),
        ("Burger & Peri Peri Fries Combo", "Campus Grill & Slices", "Fast Food", 219, "veg", ["Lunch", "Evening", "Late Night"], 4.5, 0.91, 13, "Combos"),
        ("Classic Cold Coffee", "Campus Grill & Slices", "Fast Food", 95, "veg", ["Breakfast", "Evening", "Late Night"], 4.6, 0.93, 7, "Beverages"),

        ("Bun Maska", "Night Owl Cafe", "Late Night / Combos", 65, "veg", ["Breakfast", "Evening", "Late Night"], 4.5, 0.90, 7, "Starters"),
        ("Veg Grilled Sandwich", "Night Owl Cafe", "Late Night / Combos", 110, "veg", ["Breakfast", "Evening", "Late Night"], 4.4, 0.86, 10, "Starters"),
        ("Cheese Garlic Toast", "Night Owl Cafe", "Late Night / Combos", 95, "veg", ["Evening", "Late Night"], 4.2, 0.79, 8, "Starters"),
        ("Cheese Masala Maggi", "Night Owl Cafe", "Late Night / Combos", 85, "veg", ["Evening", "Late Night"], 4.7, 0.97, 8, "Mains"),
        ("Peri Peri Egg Maggi", "Night Owl Cafe", "Late Night / Combos", 105, "non-veg", ["Evening", "Late Night"], 4.6, 0.93, 10, "Mains"),
        ("Spicy Egg Roll", "Night Owl Cafe", "Late Night / Combos", 115, "non-veg", ["Evening", "Dinner", "Late Night"], 4.5, 0.91, 10, "Mains"),
        ("White Sauce Penne Pasta", "Night Owl Cafe", "Late Night / Combos", 175, "veg", ["Lunch", "Dinner", "Late Night"], 4.4, 0.85, 14, "Mains"),
        ("Midnight Momos & Maggi Combo", "Night Owl Cafe", "Late Night / Combos", 195, "veg", ["Evening", "Late Night"], 4.6, 0.94, 13, "Combos"),
        ("Hostel Study Fuel Combo", "Night Owl Cafe", "Late Night / Combos", 235, "veg", ["Evening", "Late Night"], 4.5, 0.89, 14, "Combos"),
        ("Thick Oreo Shake", "Night Owl Cafe", "Late Night / Combos", 125, "veg", ["Evening", "Late Night"], 4.7, 0.94, 8, "Beverages"),
    ]

    items: list[dict] = []
    for idx, entry in enumerate(catalog, start=1):
        name, restaurant_name, cuisine, price, dietary, time_slots, rating, popularity, prep_time, category = entry
        items.append(
            {
                "id": f"menu-{idx:02d}",
                "name": name,
                "restaurant_name": restaurant_name,
                "cuisine": cuisine,
                "price": price,
                "dietary": dietary,
                "time_slots": time_slots,
                "rating": rating,
                "popularity": popularity,
                "prep_time": prep_time,
                "category": category,
                "is_demo": True,
            }
        )
    return items


def build_meal_intents() -> list[dict]:
    now = datetime.now(timezone.utc)
    return [
        {
            "id": "intent-01",
            "student_alias": "NightOwl_24",
            "location_name": "Hostel Block A",
            "campus_zone": "Hostel Block A",
            "distance_from_restaurant_km": 2.4,
            "cuisine": "North Indian",
            "dish_name": "Paneer Butter Masala Thali",
            "restaurant_name": "Tadka Junction",
            "time_window": "Dinner",
            "custom_budget": 150,
            "budget_band": "100-150",
            "max_members": 4,
            "members": ["NightOwl_24", "ChaiRunner"],
            "messages": [
                {
                    "sender": "NightOwl_24",
                    "text": "Bhai paneer thali aur lassi share karein?",
                    "time": "20:14",
                },
                {
                    "sender": "ChaiRunner",
                    "text": "Same dish works! Let's split delivery.",
                    "time": "20:16",
                },
            ],
            "created_at": (now - timedelta(minutes=42)).isoformat(),
        },
        {
            "id": "intent-02",
            "student_alias": "ChaiRunner",
            "location_name": "Sector 14 PG",
            "campus_zone": "Sector 14 PG",
            "distance_from_restaurant_km": 6.1,
            "cuisine": "North Indian",
            "dish_name": "Paneer Butter Masala Thali",
            "restaurant_name": "Tadka Junction",
            "time_window": "Dinner",
            "custom_budget": 220,
            "budget_band": "151-250",
            "max_members": 4,
            "members": ["ChaiRunner"],
            "messages": [
                {
                    "sender": "ChaiRunner",
                    "text": "Ordering from Sector 14 PG, happy to club together.",
                    "time": "20:19",
                },
            ],
            "created_at": (now - timedelta(minutes=31)).isoformat(),
        },
        {
            "id": "intent-03",
            "student_alias": "CodeAndNoodles",
            "location_name": "Library Lawn",
            "campus_zone": "Library Lawn",
            "distance_from_restaurant_km": 3.2,
            "cuisine": "Chinese",
            "dish_name": "Veg Hakka Noodles",
            "restaurant_name": "Wok & Momo Hub",
            "time_window": "Late Night",
            "custom_budget": 140,
            "budget_band": "100-150",
            "max_members": 3,
            "members": ["CodeAndNoodles"],
            "messages": [
                {
                    "sender": "CodeAndNoodles",
                    "text": "Late night noodles sprint near Library Lawn!",
                    "time": "21:05",
                },
            ],
            "created_at": (now - timedelta(minutes=25)).isoformat(),
        },
        {
            "id": "intent-04",
            "student_alias": "LabSprint_09",
            "location_name": "Main Gate PG",
            "campus_zone": "Main Gate PG",
            "distance_from_restaurant_km": 7.8,
            "cuisine": "Chinese",
            "dish_name": "Veg Hakka Noodles",
            "restaurant_name": "Wok & Momo Hub",
            "time_window": "Late Night",
            "custom_budget": 140,
            "budget_band": "100-150",
            "max_members": 2,
            "members": ["LabSprint_09", "MidnightWok"],
            "messages": [
                {
                    "sender": "LabSprint_09",
                    "text": "Room is full for two — confirming order soon!",
                    "time": "21:12",
                },
                {
                    "sender": "MidnightWok",
                    "text": "Let's split delivery equally.",
                    "time": "21:13",
                },
            ],
            "created_at": (now - timedelta(minutes=18)).isoformat(),
        },
        {
            "id": "intent-05",
            "student_alias": "FilterKaapiKid",
            "location_name": "Academic Block",
            "campus_zone": "Academic Block",
            "distance_from_restaurant_km": 1.8,
            "cuisine": "South Indian",
            "dish_name": "Masala Dosa with Sambar",
            "restaurant_name": "Dakshin Express",
            "time_window": "Breakfast",
            "custom_budget": 95,
            "budget_band": "Under 100",
            "max_members": 3,
            "members": ["FilterKaapiKid"],
            "messages": [
                {
                    "sender": "FilterKaapiKid",
                    "text": "Morning dosa run before the 9 AM lecture.",
                    "time": "08:02",
                },
            ],
            "created_at": (now - timedelta(minutes=12)).isoformat(),
        },
        {
            "id": "intent-06",
            "student_alias": "BiryaniScout",
            "location_name": "Outer Ring Hostel",
            "campus_zone": "Outer Ring Hostel",
            "distance_from_restaurant_km": 12.4,
            "cuisine": "Mughlai",
            "dish_name": "Hyderabadi Chicken Dum Biryani",
            "restaurant_name": "Nawab Biryani House",
            "time_window": "Dinner",
            "custom_budget": 220,
            "budget_band": "151-250",
            "max_members": 4,
            "members": ["BiryaniScout"],
            "messages": [
                {
                    "sender": "BiryaniScout",
                    "text": "Too far for co-order radius, placing solo.",
                    "time": "20:30",
                },
            ],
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
            "Late Night / Combos": 0.6,
        },
        "Lunch": {
            "North Indian": 1.4,
            "South Indian": 0.95,
            "Chinese": 1.15,
            "Mughlai": 1.25,
            "Fast Food": 0.85,
            "Late Night / Combos": 0.7,
        },
        "Evening": {
            "North Indian": 0.7,
            "South Indian": 1.05,
            "Chinese": 1.15,
            "Mughlai": 0.85,
            "Fast Food": 1.4,
            "Late Night / Combos": 1.2,
        },
        "Dinner": {
            "North Indian": 1.35,
            "South Indian": 0.85,
            "Chinese": 1.15,
            "Mughlai": 1.4,
            "Fast Food": 0.95,
            "Late Night / Combos": 0.9,
        },
        "Late Night": {
            "North Indian": 0.65,
            "South Indian": 0.55,
            "Chinese": 1.25,
            "Mughlai": 1.15,
            "Fast Food": 1.55,
            "Late Night / Combos": 1.65,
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
