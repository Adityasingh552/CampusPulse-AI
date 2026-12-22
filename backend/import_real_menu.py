import csv
import json
import math
import re
from collections import Counter
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

TARGET_CUISINES = [
    "North Indian",
    "South Indian",
    "Chinese",
    "Mughlai",
    "Biryani",
    "Fast Food",
    "Desserts",
    "Cafe",
]

CUISINE_ALIASES = {
    "north indian": "North Indian",
    "punjabi": "North Indian",
    "rajasthani": "North Indian",
    "awadhi": "North Indian",
    "south indian": "South Indian",
    "kerala": "South Indian",
    "andhra": "South Indian",
    "chettinad": "South Indian",
    "mangalorean": "South Indian",
    "chinese": "Chinese",
    "asian": "Chinese",
    "tibetan": "Chinese",
    "momos": "Chinese",
    "thai": "Chinese",
    "mughlai": "Mughlai",
    "lucknowi": "Mughlai",
    "kebabs": "Mughlai",
    "kebab": "Mughlai",
    "biryani": "Biryani",
    "hyderabadi": "Biryani",
    "fast food": "Fast Food",
    "burger": "Fast Food",
    "pizza": "Fast Food",
    "pizzas": "Fast Food",
    "rolls": "Fast Food",
    "wraps": "Fast Food",
    "sandwich": "Fast Food",
    "snacks": "Fast Food",
    "street food": "Street Food",
    "chaat": "Street Food",
    "desserts": "Desserts",
    "ice cream": "Desserts",
    "bakery": "Desserts",
    "mithai": "Desserts",
    "cafe": "Cafe",
    "beverages": "Beverages",
    "juices": "Beverages",
    "tea": "Beverages",
    "coffee": "Beverages",
    "italian": "Italian",
    "pasta": "Italian",
    "pastas": "Italian",
    "continental": "Cafe",
}

DISH_TEMPLATES = {
    "North Indian": [
        ("Paneer Tikka Platter", "Starters", 0.90),
        ("Dal Makhani with Naan", "Mains", 0.98),
        ("Rajma Chawal Bowl", "Mains", 0.72),
        ("Chole Bhature Plate", "Mains", 0.75),
        ("Paneer Butter Masala Thali", "Mains", 1.05),
        ("Aloo Paratha Combo", "Combos", 0.68),
        ("North Indian Deluxe Thali", "Combos", 1.22),
        ("Sweet Punjabi Lassi", "Beverages", 0.42),
    ],
    "South Indian": [
        ("Crispy Medu Vada (2 pcs)", "Starters", 0.48),
        ("Ghee Podi Idli", "Starters", 0.62),
        ("Masala Dosa with Sambar", "Mains", 0.65),
        ("Mysore Masala Dosa", "Mains", 0.78),
        ("Onion Tomato Uttapam", "Mains", 0.72),
        ("Rava Dosa Platter", "Mains", 0.85),
        ("South Indian Mini Tiffin Combo", "Combos", 1.05),
        ("Madras Filter Coffee", "Beverages", 0.38),
    ],
    "Chinese": [
        ("Steamed Veg Momos (8 pcs)", "Starters", 0.62),
        ("Crispy Veg Spring Rolls", "Starters", 0.68),
        ("Chilli Paneer Dry", "Starters", 0.95),
        ("Veg Hakka Noodles", "Mains", 0.76),
        ("Chicken Schezwan Noodles", "Mains", 0.98),
        ("Veg Manchurian Fried Rice", "Mains", 0.92),
        ("Momos & Noodles Combo", "Combos", 1.18),
        ("Peach Iced Tea", "Beverages", 0.42),
    ],
    "Mughlai": [
        ("Chicken Tikka Skewers", "Starters", 1.02),
        ("Mutton Seekh Kebab", "Starters", 1.12),
        ("Paneer Malai Tikka", "Starters", 0.94),
        ("Butter Chicken with Naan", "Mains", 1.22),
        ("Chicken Seekh Roll", "Mains", 0.78),
        ("Kadhai Chicken Bowl", "Mains", 1.08),
        ("Kebab & Biryani Combo", "Combos", 1.28),
        ("Rose Mint Sharbat", "Beverages", 0.36),
    ],
    "Biryani": [
        ("Chicken Kebab Starter", "Starters", 0.88),
        ("Hyderabadi Chicken Dum Biryani", "Mains", 1.05),
        ("Paneer Dum Biryani", "Mains", 0.92),
        ("Egg Masala Biryani", "Mains", 0.85),
        ("Mutton Dum Biryani", "Mains", 1.25),
        ("Veg Subz Biryani", "Mains", 0.82),
        ("Biryani & Raita Combo", "Combos", 1.16),
        ("Masala Chaas", "Beverages", 0.34),
    ],
    "Fast Food": [
        ("Peri Peri Fries", "Starters", 0.56),
        ("Cheesy Garlic Bread", "Starters", 0.62),
        ("Aloo Tikki Burger", "Mains", 0.52),
        ("Crispy Chicken Burger", "Mains", 0.86),
        ("Margherita Pizza (8\")", "Mains", 1.02),
        ("Tandoori Paneer Wrap", "Mains", 0.84),
        ("Burger & Fries Combo", "Combos", 1.15),
        ("Classic Cold Coffee", "Beverages", 0.50),
    ],
    "Desserts": [
        ("Choco Lava Cake", "Starters", 0.68),
        ("Belgian Chocolate Waffle", "Mains", 0.95),
        ("Brownie Sundae Bowl", "Mains", 0.92),
        ("Gulab Jamun (2 pcs)", "Starters", 0.45),
        ("Red Velvet Pastry", "Mains", 0.72),
        ("Vanilla Cupcake Box", "Mains", 0.88),
        ("Dessert Tasting Combo", "Combos", 1.18),
        ("Thick Chocolate Shake", "Beverages", 0.66),
    ],
    "Cafe": [
        ("Bun Maska Toast", "Starters", 0.45),
        ("Veg Grilled Sandwich", "Starters", 0.72),
        ("White Sauce Penne Pasta", "Mains", 0.98),
        ("Chicken Club Sandwich", "Mains", 0.96),
        ("Cheese Masala Maggi", "Mains", 0.56),
        ("Mushroom Melt Panini", "Mains", 0.88),
        ("Sandwich & Coffee Combo", "Combos", 1.15),
        ("Iced Caramel Latte", "Beverages", 0.64),
    ],
}

NON_VEG_KEYWORDS = (
    "chicken",
    "mutton",
    "egg",
    "fish",
    "prawn",
    "meat",
    "seekh",
    "kebab",
    "butter chicken",
)


def clean_text(value: str) -> str:
    cleaned = re.sub(r"\s+", " ", (value or "").strip())
    return cleaned.lstrip("'")


def standardize_cuisine(raw_cuisines: str) -> str:
    for token in (raw_cuisines or "").split(","):
        key = token.strip().lower()
        if key in CUISINE_ALIASES:
            mapped = CUISINE_ALIASES[key]
            if mapped in TARGET_CUISINES:
                return mapped
    for token in (raw_cuisines or "").split(","):
        key = token.strip().lower()
        if key in CUISINE_ALIASES:
            return CUISINE_ALIASES[key]
    return "North Indian"


def infer_dietary(name: str) -> str:
    lower = name.lower()
    if any(keyword in lower for keyword in NON_VEG_KEYWORDS):
        return "non-veg"
    return "veg"


def infer_category(name: str, default_category: str) -> str:
    lower = name.lower()
    if re.search(r"\b(combo|feast|box)\b", lower):
        return "Combos"
    if re.search(r"\b(coffee|tea|lassi|shake|sharbat|chaas|latte|juice)\b", lower):
        return "Beverages"
    if re.search(r"\b(tikka|kebab|momo|momos|fries|spring roll|spring rolls|vada|garlic bread|bun maska|toast|lava|gulab)\b", lower):
        return "Starters"
    return default_category


def infer_time_slots(cuisine: str, category: str, name: str) -> list[str]:
    lower = name.lower()
    if cuisine == "South Indian":
        if "coffee" in lower:
            return ["Breakfast", "Evening", "Late Night"]
        if "curd rice" in lower:
            return ["Lunch", "Dinner"]
        return ["Breakfast", "Evening", "Dinner"]
    if cuisine == "Desserts":
        return ["Evening", "Dinner", "Late Night"]
    if cuisine == "Cafe":
        if category == "Beverages" or "sandwich" in lower or "bun maska" in lower:
            return ["Breakfast", "Evening", "Late Night"]
        return ["Lunch", "Evening", "Late Night"]
    if cuisine in ("North Indian", "Mughlai", "Biryani"):
        if "paratha" in lower:
            return ["Breakfast", "Lunch", "Late Night"]
        if category == "Starters":
            return ["Evening", "Dinner"]
        if category == "Beverages":
            return ["Lunch", "Evening", "Dinner"]
        return ["Lunch", "Dinner"]
    if cuisine == "Chinese":
        if category in ("Starters", "Combos"):
            return ["Evening", "Dinner", "Late Night"]
        return ["Lunch", "Dinner", "Late Night"]
    if category == "Beverages":
        return ["Breakfast", "Evening", "Late Night"]
    return ["Lunch", "Evening", "Dinner", "Late Night"]


def compute_popularity(rating: float, votes: float) -> float:
    rating_norm = max(0.0, min(1.0, (rating - 3.2) / 1.8))
    votes_norm = max(0.0, min(1.0, math.log10(max(1.0, votes) + 1.0) / 3.8))
    raw = 0.70 + (0.18 * rating_norm) + (0.10 * votes_norm)
    return round(max(0.70, min(0.98, raw)), 2)


def clamp_price(value: float) -> int:
    return int(max(50, min(350, round(value))))


def clamp_rating(raw: str) -> float:
    try:
        val = float(raw)
        return round(max(3.2, min(5.0, val)), 1)
    except (TypeError, ValueError):
        return 4.0


def parse_int(raw: str, default: int) -> int:
    try:
        return int(round(float(raw)))
    except (TypeError, ValueError):
        return default


def is_clean_restaurant_name(name: str) -> bool:
    if not name or len(name) < 3 or len(name) > 42:
        return False
    if any(ch in name for ch in ("#", "@", "|", "\\")):
        return False
    return bool(re.match(r"^[A-Za-z0-9 '&.,-]+$", name))


def load_swiggy_candidates(path: Path) -> list[dict]:
    candidates: list[dict] = []
    with path.open("r", encoding="utf-8-sig", newline="") as handle:
        for row in csv.DictReader(handle):
            name = clean_text(row.get("Restaurant", ""))
            if not is_clean_restaurant_name(name):
                continue
            try:
                price = float(row.get("Price", ""))
            except (TypeError, ValueError):
                continue
            if not (120 <= price <= 350):
                continue
            rating = clamp_rating(row.get("Avg ratings", ""))
            votes = parse_int(row.get("Total ratings", ""), 0)
            if rating < 4.1 or votes < 100:
                continue
            cuisine = standardize_cuisine(row.get("Food type", ""))
            if cuisine not in TARGET_CUISINES:
                continue
            delivery_time = parse_int(row.get("Delivery time", ""), 24)
            prep_time = max(12, min(30, int(round(delivery_time * 0.45))))
            candidates.append(
                {
                    "restaurant_name": name,
                    "cuisine": cuisine,
                    "base_price": price,
                    "rating": rating,
                    "votes": votes,
                    "prep_time": prep_time,
                    "origin": "swiggy",
                }
            )
    candidates.sort(key=lambda r: (-r["rating"], -r["votes"], r["base_price"]))
    return candidates


def load_zomato_candidates(path: Path) -> list[dict]:
    candidates: list[dict] = []
    with path.open("r", encoding="utf-8-sig", newline="") as handle:
        for row in csv.DictReader(handle):
            name = clean_text(row.get("restaurant name", ""))
            if not is_clean_restaurant_name(name):
                continue
            try:
                cost_two = float(row.get("avg cost (two people)", ""))
            except (TypeError, ValueError):
                continue
            if not (160 <= cost_two <= 700):
                continue
            rating = clamp_rating(row.get("rate (out of 5)", ""))
            votes = parse_int(row.get("num of ratings", ""), 0)
            if rating < 4.0 or votes < 150:
                continue
            cuisine = standardize_cuisine(row.get("cuisines type", ""))
            if cuisine not in TARGET_CUISINES:
                continue
            base_price = cost_two / 2.0
            prep_time = 15 + (votes % 14)
            candidates.append(
                {
                    "restaurant_name": name,
                    "cuisine": cuisine,
                    "base_price": base_price,
                    "rating": rating,
                    "votes": votes,
                    "prep_time": min(30, prep_time),
                    "origin": "zomato",
                }
            )
    candidates.sort(key=lambda r: (-r["rating"], -r["votes"], r["base_price"]))
    return candidates


def select_restaurants(swiggy_list: list[dict], zomato_list: list[dict], total_target: int = 14) -> list[dict]:
    selected: list[dict] = []
    seen_names: set[str] = set()
    cuisine_counts: Counter[str] = Counter()

    def try_add(pool: list[dict], target_cuisine: str | None = None) -> bool:
        for cand in pool:
            key = cand["restaurant_name"].lower()
            if key in seen_names:
                continue
            if target_cuisine and cand["cuisine"] != target_cuisine:
                continue
            if cuisine_counts[cand["cuisine"]] >= 2:
                continue
            selected.append(cand)
            seen_names.add(key)
            cuisine_counts[cand["cuisine"]] += 1
            return True
        return False

    for idx, cuisine in enumerate(TARGET_CUISINES):
        primary_pool = swiggy_list if idx % 2 == 0 else zomato_list
        fallback_pool = zomato_list if idx % 2 == 0 else swiggy_list
        if not try_add(primary_pool, cuisine):
            try_add(fallback_pool, cuisine)

    toggle = 0
    while len(selected) < total_target:
        pool = swiggy_list if toggle % 2 == 0 else zomato_list
        other = zomato_list if toggle % 2 == 0 else swiggy_list
        if not try_add(pool) and not try_add(other):
            break
        toggle += 1

    return selected


def build_menu_from_restaurants(restaurants: list[dict]) -> list[dict]:
    items: list[dict] = []
    seen_pairs: set[tuple[str, str]] = set()
    next_id = 1

    for rest in restaurants:
        cuisine = rest["cuisine"]
        templates = DISH_TEMPLATES.get(cuisine, DISH_TEMPLATES["North Indian"])
        for offset, (dish_name, default_cat, multiplier) in enumerate(templates):
            dedup_key = (rest["restaurant_name"].lower(), dish_name.lower())
            if dedup_key in seen_pairs:
                continue
            seen_pairs.add(dedup_key)

            price = clamp_price(rest["base_price"] * multiplier)
            dietary = infer_dietary(dish_name)
            category = infer_category(dish_name, default_cat)
            time_slots = infer_time_slots(cuisine, category, dish_name)
            popularity = compute_popularity(rest["rating"], rest["votes"])
            prep_time = max(12, min(30, rest["prep_time"] + ((offset % 3) - 1) * 2))

            items.append(
                {
                    "id": next_id,
                    "name": dish_name,
                    "restaurant_name": rest["restaurant_name"],
                    "cuisine": cuisine,
                    "price": price,
                    "dietary": dietary,
                    "time_slots": time_slots,
                    "rating": rest["rating"],
                    "popularity": popularity,
                    "prep_time": prep_time,
                    "category": category,
                    "is_demo": True,
                    "source_type": "kaggle_public_dataset",
                }
            )
            next_id += 1

    return items


def main() -> None:
    swiggy_path = BASE_DIR / "swiggy.csv"
    zomato_path = BASE_DIR / "zomato.csv"
    output_path = BASE_DIR / "menu_items.json"

    swiggy_candidates = load_swiggy_candidates(swiggy_path)
    zomato_candidates = load_zomato_candidates(zomato_path)
    restaurants = select_restaurants(swiggy_candidates, zomato_candidates, total_target=14)
    menu_items = build_menu_from_restaurants(restaurants)

    output_path.write_text(json.dumps(menu_items, indent=2), encoding="utf-8")

    by_cuisine = dict(Counter(item["cuisine"] for item in menu_items))
    by_dietary = dict(Counter(item["dietary"] for item in menu_items))
    distinct_restaurants = sorted({item["restaurant_name"] for item in menu_items})
    origin_counts = dict(Counter(r["origin"] for r in restaurants))

    print(f"Total items imported: {len(menu_items)}")
    print(f"Total distinct restaurants: {len(distinct_restaurants)} {origin_counts}")
    print(f"Restaurants: {distinct_restaurants}")
    print(f"Breakdown by cuisine: {by_cuisine}")
    print(f"Breakdown by dietary: {by_dietary}")


if __name__ == "__main__":
    main()
