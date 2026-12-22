import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional
from uuid import uuid4

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent
CO_ORDER_RADIUS_KM = 10.0
SOLO_DEMO_DELIVERY_FEE = 40
def load_json(filename: str) -> list[dict]:
    path = BASE_DIR / filename
    if not path.exists():
        return []
    return json.loads(path.read_text(encoding="utf-8"))


raw_menu_items: list[dict] = load_json("menu_items.json")
menu_items: list[dict] = [
    {
        **item,
        "name": str(item.get("name", "")).strip(),
        "restaurant_name": str(item.get("restaurant_name", "")).strip(),
        "cuisine": str(item.get("cuisine", "")).strip(),
        "category": str(item.get("category", "Mains")).strip(),
    }
    for item in raw_menu_items
]
meal_intents: list[dict] = load_json("meal_intents.json")

SORTED_RESTAURANTS: list[str] = sorted(
    {item["restaurant_name"] for item in menu_items if item["restaurant_name"]}
)
MENU_RESTAURANT_MAP: dict[str, str] = {r.lower(): r for r in SORTED_RESTAURANTS}
SORTED_CUISINES: list[str] = sorted(
    {item["cuisine"] for item in menu_items if item["cuisine"]}
)
DEFAULT_RESTAURANTS: dict[str, str] = {}
for menu_item in menu_items:
    c_key = menu_item["cuisine"].strip().lower()
    if c_key and c_key not in DEFAULT_RESTAURANTS and menu_item["restaurant_name"]:
        DEFAULT_RESTAURANTS[c_key] = menu_item["restaurant_name"]
RESTAURANT_TO_CUISINE = {v.lower(): k for k, v in DEFAULT_RESTAURANTS.items()}

app = FastAPI(title="CampusPulse AI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class RecommendationRequest(BaseModel):
    max_budget: float = Field(..., gt=0)
    preferred_cuisines: list[str] = Field(default_factory=list)
    dietary: Optional[str] = None
    time_slot: Optional[str] = None
    restaurant_name: Optional[str] = None


class MealIntentCreate(BaseModel):
    student_alias: str = Field(..., min_length=1, max_length=64)
    location_name: Optional[str] = Field(default=None, max_length=120)
    campus_zone: Optional[str] = Field(default=None, max_length=120)
    distance_from_restaurant_km: float = Field(default=3.5, ge=0.1, le=50.0)
    cuisine: str = Field(..., min_length=1, max_length=64)
    dish_name: Optional[str] = Field(default=None, max_length=120)
    restaurant_name: Optional[str] = Field(default=None, max_length=120)
    time_window: str = Field(..., min_length=1, max_length=64)
    custom_budget: int = Field(default=180, ge=50, le=5000)
    budget_band: Optional[str] = Field(default=None, max_length=64)
    max_members: int = Field(default=4, ge=2, le=4)


class MealIntentJoin(BaseModel):
    student_alias: str = Field(..., min_length=1, max_length=64)


class MealIntentChatMessage(BaseModel):
    sender: str = Field(..., min_length=1, max_length=64)
    text: str = Field(..., min_length=1, max_length=300)


def normalize(value: Optional[str]) -> str:
    return (value or "").strip().lower()


def build_explanation(
    item: dict,
    max_budget: float,
    cuisine_matched: bool,
    has_cuisine_pref: bool,
    dietary_filter: str,
    slot_filter: str,
) -> str:
    parts: list[str] = []
    if has_cuisine_pref:
        if cuisine_matched:
            parts.append(f"Matches your {item['cuisine']} preference")
        else:
            parts.append(f"{item['cuisine']} option outside your selected cuisines")
    else:
        parts.append(f"Popular {item['cuisine']} campus choice")

    savings = round(max_budget - item["price"], 2)
    if savings > 0:
        parts.append(f"priced at ₹{item['price']} (₹{int(savings) if savings.is_integer() else savings} under budget)")
    else:
        parts.append(f"priced right at your ₹{item['price']} budget")

    if dietary_filter:
        parts.append(f"fits your {item['dietary']} filter")
    else:
        parts.append(item["dietary"])

    if slot_filter:
        parts.append(f"available for {slot_filter}")

    parts.append(f"rated {item['rating']}/5 with {int(round(item['popularity'] * 100))}% popularity")
    return ", ".join(parts) + "."


@app.get("/health")
def health_check() -> dict:
    return {"status": "ok", "data_mode": "synthetic_demo"}


@app.get("/api/v1/menu")
def get_menu(
    restaurant_name: Optional[str] = Query(default=None),
    cuisine: Optional[str] = Query(default=None),
) -> dict:
    cuisine_norm = normalize(cuisine)
    restaurant_norm = normalize(restaurant_name)
    if restaurant_norm in ("any", "all", "all restaurants"):
        restaurant_norm = ""
    if cuisine_norm in ("any", "all"):
        cuisine_norm = ""

    filtered_items: list[dict] = []
    for item in menu_items:
        item_cuisine_norm = normalize(item.get("cuisine"))
        item_rest_norm = normalize(item.get("restaurant_name"))
        if restaurant_norm and item_rest_norm != restaurant_norm:
            continue
        if cuisine_norm and item_cuisine_norm != cuisine_norm:
            continue
        filtered_items.append(item)

    return {
        "items": filtered_items,
        "count": len(filtered_items),
        "restaurants": SORTED_RESTAURANTS,
        "cuisines": SORTED_CUISINES,
        "data_mode": "synthetic_demo",
    }


@app.post("/api/v1/recommendations")
def get_recommendations(payload: RecommendationRequest) -> dict:
    dietary_filter = normalize(payload.dietary)
    if dietary_filter in ("any", "all"):
        dietary_filter = ""

    slot_filter = (payload.time_slot or "").strip()
    slot_filter_norm = normalize(slot_filter)
    if slot_filter_norm in ("any", "all"):
        slot_filter = ""
        slot_filter_norm = ""

    restaurant_filter_norm = normalize(payload.restaurant_name)
    if restaurant_filter_norm in ("any", "all", "all restaurants"):
        restaurant_filter_norm = ""

    preferred_norm = {normalize(c) for c in payload.preferred_cuisines if normalize(c)}
    has_cuisine_pref = len(preferred_norm) > 0

    ranked: list[dict] = []
    for item in menu_items:
        if item["price"] > payload.max_budget:
            continue
        if dietary_filter and normalize(item["dietary"]) != dietary_filter:
            continue
        if slot_filter_norm and slot_filter_norm not in {normalize(s) for s in item["time_slots"]}:
            continue
        if restaurant_filter_norm and normalize(item.get("restaurant_name")) != restaurant_filter_norm:
            continue

        cuisine_matched = (normalize(item["cuisine"]) in preferred_norm) if has_cuisine_pref else True
        cuisine_score = 1.0 if cuisine_matched else 0.0
        budget_fit = max(0.0, min(1.0, 1.0 - (item["price"] / payload.max_budget) * 0.5))
        dietary_score = 1.0
        popularity = float(item["popularity"])

        cuisine_weighted = round(0.40 * cuisine_score * 100, 1)
        budget_weighted = round(0.25 * budget_fit * 100, 1)
        dietary_weighted = round(0.20 * dietary_score * 100, 1)
        popularity_weighted = round(0.15 * popularity * 100, 1)

        score = (
            0.40 * cuisine_score
            + 0.25 * budget_fit
            + 0.20 * dietary_score
            + 0.15 * popularity
        )
        match_score = round(score, 4)
        match_percent = int(round(match_score * 100))

        explanation = build_explanation(
            item=item,
            max_budget=payload.max_budget,
            cuisine_matched=cuisine_matched,
            has_cuisine_pref=has_cuisine_pref,
            dietary_filter=dietary_filter,
            slot_filter=slot_filter,
        )

        ranked.append(
            {
                **item,
                "match_score": match_score,
                "match_percent": match_percent,
                "explanation": explanation,
                "score_breakdown": {
                    "cuisine_score": cuisine_weighted,
                    "budget_score": budget_weighted,
                    "dietary_score": dietary_weighted,
                    "popularity_score": popularity_weighted,
                },
            }
        )

    ranked.sort(key=lambda x: (-x["match_score"], -x["rating"], x["price"]))
    return {
        "recommendations": ranked,
        "count": len(ranked),
        "data_mode": "synthetic_demo",
    }


def resolve_restaurant(cuisine: str, restaurant_name: Optional[str]) -> str:
    cleaned = (restaurant_name or "").strip()
    if cleaned and cleaned.lower() in MENU_RESTAURANT_MAP:
        return MENU_RESTAURANT_MAP[cleaned.lower()]
    cuisine_match = DEFAULT_RESTAURANTS.get(normalize(cuisine))
    if cuisine_match:
        return cuisine_match
    if cleaned:
        return cleaned
    return SORTED_RESTAURANTS[0] if SORTED_RESTAURANTS else "CampusPulse Partner Kitchen"


SLOT_ORDER = ["Breakfast", "Lunch", "Evening", "Dinner", "Late Night"]


def infer_budget_from_band(band: Optional[str]) -> int:
    lower = normalize(band)
    if "under 100" in lower or "50-100" in lower:
        return 95
    if "100-150" in lower:
        return 140
    if "151-250" in lower or "150-250" in lower:
        return 220
    return 180


def normalize_intent(intent: dict) -> dict:
    location_name = (intent.get("location_name") or intent.get("campus_zone") or "Campus Area").strip()
    cuisine = (intent.get("cuisine") or "").strip()
    dish_raw = (intent.get("dish_name") or "").strip()
    dish_name = dish_raw if dish_raw else None
    restaurant_name = resolve_restaurant(cuisine, intent.get("restaurant_name"))
    raw_distance = intent.get("distance_from_restaurant_km", 3.5)
    distance = round(float(raw_distance), 1)
    student_alias = (intent.get("student_alias") or "Student").strip()
    raw_max = int(intent.get("max_members", 4))
    max_members = max(2, min(4, raw_max))
    raw_members = intent.get("members")
    if isinstance(raw_members, list) and len(raw_members) > 0:
        members = [str(m).strip() for m in raw_members if str(m).strip()]
    else:
        members = [student_alias]
    raw_messages = intent.get("messages")
    messages = raw_messages if isinstance(raw_messages, list) else []
    raw_budget = intent.get("custom_budget")
    if raw_budget is not None:
        try:
            custom_budget = max(50, min(5000, int(round(float(raw_budget)))))
        except (TypeError, ValueError):
            custom_budget = infer_budget_from_band(intent.get("budget_band"))
    else:
        custom_budget = infer_budget_from_band(intent.get("budget_band"))
    budget_band = (intent.get("budget_band") or f"₹{custom_budget}").strip()
    return {
        **intent,
        "student_alias": student_alias,
        "location_name": location_name,
        "campus_zone": (intent.get("campus_zone") or location_name).strip(),
        "distance_from_restaurant_km": distance,
        "cuisine": cuisine,
        "dish_name": dish_name,
        "restaurant_name": restaurant_name,
        "custom_budget": custom_budget,
        "budget_band": budget_band,
        "max_members": max_members,
        "members": members,
        "messages": messages,
    }


def find_intent(intent_id: str) -> dict:
    for idx, item in enumerate(meal_intents):
        if item.get("id") == intent_id:
            normalized = normalize_intent(item)
            meal_intents[idx] = normalized
            return normalized
    raise HTTPException(status_code=404, detail="Meal intent not found")


@app.post("/api/v1/meal-intents", status_code=201)
def create_meal_intent(payload: MealIntentCreate) -> dict:
    student_alias = payload.student_alias.strip()
    location_name = (payload.location_name or payload.campus_zone or "Campus Area").strip()
    cuisine = payload.cuisine.strip()
    dish_clean = (payload.dish_name or "").strip()
    dish_name = dish_clean if dish_clean else None
    restaurant_name = resolve_restaurant(cuisine, payload.restaurant_name)
    custom_budget = int(payload.custom_budget)
    budget_band = (payload.budget_band or f"₹{custom_budget}").strip()

    new_intent = {
        "id": f"intent-{uuid4().hex[:8]}",
        "student_alias": student_alias,
        "location_name": location_name,
        "campus_zone": location_name,
        "distance_from_restaurant_km": round(float(payload.distance_from_restaurant_km), 1),
        "cuisine": cuisine,
        "dish_name": dish_name,
        "restaurant_name": restaurant_name,
        "time_window": payload.time_window.strip(),
        "custom_budget": custom_budget,
        "budget_band": budget_band,
        "max_members": payload.max_members,
        "members": [student_alias],
        "messages": [],
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    meal_intents.append(new_intent)
    return {
        "intent": new_intent,
        "message": "Simulated group meal intent saved in memory without auto-ordering.",
        "data_mode": "synthetic_demo",
    }


@app.post("/api/v1/meal-intents/{intent_id}/join")
def join_meal_intent(intent_id: str, payload: MealIntentJoin) -> dict:
    intent = find_intent(intent_id)
    alias = payload.student_alias.strip()
    if not alias:
        raise HTTPException(status_code=400, detail="student_alias cannot be empty")

    existing_norm = {normalize(m) for m in intent["members"]}
    if normalize(alias) not in existing_norm:
        if len(intent["members"]) >= intent["max_members"]:
            raise HTTPException(status_code=400, detail="Group is full")
        intent["members"].append(alias)

    return {
        "intent": intent,
        "data_mode": "synthetic_demo",
    }


@app.post("/api/v1/meal-intents/{intent_id}/chat")
def post_meal_intent_chat(intent_id: str, payload: MealIntentChatMessage) -> dict:
    intent = find_intent(intent_id)
    sender = payload.sender.strip()
    text = payload.text.strip()
    if not sender or not text:
        raise HTTPException(status_code=400, detail="Sender and message text are required")

    message = {
        "sender": sender,
        "text": text,
        "time": datetime.now().strftime("%H:%M"),
    }
    intent["messages"].append(message)
    return {
        "messages": intent["messages"],
        "intent_id": intent_id,
        "data_mode": "synthetic_demo",
    }


@app.get("/api/v1/meal-intents/matches")
def get_meal_intent_matches(
    location_search: Optional[str] = Query(default=None),
    campus_zone: Optional[str] = Query(default=None),
    cuisine: Optional[str] = Query(default=None),
    time_window: Optional[str] = Query(default=None),
) -> dict:
    search_norm = normalize(location_search or campus_zone)
    cuisine_norm = normalize(cuisine)
    window_norm = normalize(time_window)

    filtered: list[dict] = []
    grouped: dict[tuple[str, str, str], dict] = {}
    co_order_buckets: dict[tuple[str, str], dict] = {}
    slot_counts: dict[str, int] = {}

    for raw_intent in meal_intents:
        intent = normalize_intent(raw_intent)
        loc_norm = normalize(intent["location_name"])
        zone_field_norm = normalize(intent["campus_zone"])
        if search_norm and search_norm not in loc_norm and search_norm not in zone_field_norm:
            continue
        if cuisine_norm and normalize(intent["cuisine"]) != cuisine_norm:
            continue

        slot_label = intent["time_window"]
        slot_counts[slot_label] = slot_counts.get(slot_label, 0) + 1

        if window_norm and normalize(slot_label) != window_norm:
            continue

        filtered.append(intent)
        key = (
            loc_norm,
            normalize(intent["cuisine"]),
            normalize(intent["time_window"]),
        )
        if key not in grouped:
            grouped[key] = {
                "campus_zone": intent["location_name"],
                "cuisine": intent["cuisine"],
                "time_window": intent["time_window"],
                "interested_count": 0,
                "student_aliases": [],
            }
        grouped[key]["interested_count"] += 1
        grouped[key]["student_aliases"].append(intent["student_alias"])

        distance_km = intent["distance_from_restaurant_km"]
        if distance_km <= CO_ORDER_RADIUS_KM:
            if intent["dish_name"]:
                bucket_key = ("dish", normalize(intent["dish_name"]))
                match_label = intent["dish_name"]
            else:
                bucket_key = ("cuisine", normalize(intent["cuisine"]))
                match_label = intent["cuisine"]

            if bucket_key not in co_order_buckets:
                co_order_buckets[bucket_key] = {
                    "primary_intent_id": intent["id"],
                    "match_key": match_label,
                    "cuisine": intent["cuisine"],
                    "time_window": intent["time_window"],
                    "restaurant_name": intent["restaurant_name"],
                    "max_members": intent["max_members"],
                    "members": list(intent["members"]),
                    "participants": [],
                }
            else:
                for member_name in intent["members"]:
                    if normalize(member_name) not in {normalize(m) for m in co_order_buckets[bucket_key]["members"]}:
                        if len(co_order_buckets[bucket_key]["members"]) < co_order_buckets[bucket_key]["max_members"]:
                            co_order_buckets[bucket_key]["members"].append(member_name)
            co_order_buckets[bucket_key]["participants"].append(
                {
                    "student_alias": intent["student_alias"],
                    "location_name": intent["location_name"],
                    "distance_from_restaurant_km": distance_km,
                }
            )

    group_summary = sorted(
        grouped.values(),
        key=lambda g: (-g["interested_count"], g["campus_zone"], g["cuisine"]),
    )

    co_order_matches: list[dict] = []
    for bucket in co_order_buckets.values():
        participants = bucket["participants"]
        if len(participants) < 2:
            continue
        member_count = len(participants)
        per_person = round(SOLO_DEMO_DELIVERY_FEE / member_count)
        savings_per_person = SOLO_DEMO_DELIVERY_FEE - per_person
        max_distance = round(
            max(p["distance_from_restaurant_km"] for p in participants),
            1,
        )
        co_order_matches.append(
            {
                "primary_intent_id": bucket["primary_intent_id"],
                "match_key": bucket["match_key"],
                "cuisine": bucket["cuisine"],
                "time_window": bucket["time_window"],
                "restaurant_name": bucket["restaurant_name"],
                "max_members": bucket["max_members"],
                "members": bucket["members"],
                "participants": participants,
                "member_count": member_count,
                "max_distance_km": max_distance,
                "estimated_delivery_split": {
                    "solo_fee": SOLO_DEMO_DELIVERY_FEE,
                    "per_person": per_person,
                    "savings_per_person": savings_per_person,
                },
                "note": "Simulated 10km radius match — no live GPS or auto-ordering",
            }
        )

    co_order_matches.sort(
        key=lambda m: (-m["member_count"], m["max_distance_km"], m["match_key"])
    )

    ordered_slots = [s for s in SLOT_ORDER if s in slot_counts]
    for s in sorted(slot_counts.keys()):
        if s not in ordered_slots:
            ordered_slots.append(s)

    available_slot_counts = [
        {"time_window": slot, "count": slot_counts[slot]} for slot in ordered_slots
    ]

    return {
        "intents": filtered,
        "group_summary": group_summary,
        "co_order_matches": co_order_matches,
        "available_slots": ordered_slots,
        "available_slot_counts": available_slot_counts,
        "total_intents": len(filtered),
        "data_mode": "synthetic_demo",
    }
