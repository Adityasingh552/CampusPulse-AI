import json
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional
from uuid import uuid4

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent
TIME_SLOT_ORDER = ["Breakfast", "Lunch", "Evening", "Dinner", "Late Night"]


def load_json(filename: str) -> list[dict]:
    path = BASE_DIR / filename
    if not path.exists():
        return []
    return json.loads(path.read_text(encoding="utf-8"))


menu_items: list[dict] = load_json("menu_items.json")
meal_intents: list[dict] = load_json("meal_intents.json")
demand_aggregates: list[dict] = load_json("demand_aggregates.json")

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


class MealIntentCreate(BaseModel):
    student_alias: str = Field(..., min_length=1, max_length=64)
    campus_zone: str = Field(..., min_length=1, max_length=100)
    cuisine: str = Field(..., min_length=1, max_length=64)
    time_window: str = Field(..., min_length=1, max_length=64)
    budget_band: str = Field(..., min_length=1, max_length=64)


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
def get_menu() -> dict:
    return {
        "items": menu_items,
        "count": len(menu_items),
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


@app.post("/api/v1/meal-intents", status_code=201)
def create_meal_intent(payload: MealIntentCreate) -> dict:
    new_intent = {
        "id": f"intent-{uuid4().hex[:8]}",
        "student_alias": payload.student_alias.strip(),
        "campus_zone": payload.campus_zone.strip(),
        "cuisine": payload.cuisine.strip(),
        "time_window": payload.time_window.strip(),
        "budget_band": payload.budget_band.strip(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    meal_intents.append(new_intent)
    return {
        "intent": new_intent,
        "message": "Simulated group meal intent saved in memory without auto-ordering.",
        "data_mode": "synthetic_demo",
    }


@app.get("/api/v1/meal-intents/matches")
def get_meal_intent_matches(
    campus_zone: Optional[str] = Query(default=None),
    cuisine: Optional[str] = Query(default=None),
    time_window: Optional[str] = Query(default=None),
) -> dict:
    zone_norm = normalize(campus_zone)
    cuisine_norm = normalize(cuisine)
    window_norm = normalize(time_window)

    filtered: list[dict] = []
    grouped: dict[tuple[str, str, str], dict] = {}

    for intent in meal_intents:
        if zone_norm and normalize(intent["campus_zone"]) != zone_norm:
            continue
        if cuisine_norm and normalize(intent["cuisine"]) != cuisine_norm:
            continue
        if window_norm and normalize(intent["time_window"]) != window_norm:
            continue

        filtered.append(intent)
        key = (
            normalize(intent["campus_zone"]),
            normalize(intent["cuisine"]),
            normalize(intent["time_window"]),
        )
        if key not in grouped:
            grouped[key] = {
                "campus_zone": intent["campus_zone"],
                "cuisine": intent["cuisine"],
                "time_window": intent["time_window"],
                "interested_count": 0,
                "student_aliases": [],
            }
        grouped[key]["interested_count"] += 1
        grouped[key]["student_aliases"].append(intent["student_alias"])

    group_summary = sorted(
        grouped.values(),
        key=lambda g: (-g["interested_count"], g["campus_zone"], g["cuisine"]),
    )

    return {
        "intents": filtered,
        "group_summary": group_summary,
        "total_intents": len(filtered),
        "data_mode": "synthetic_demo",
    }


@app.get("/api/v1/analytics/demand")
def get_demand_analytics() -> dict:
    slot_totals: dict[str, int] = defaultdict(int)
    cuisine_totals: dict[str, int] = defaultdict(int)
    daily_totals: dict[str, int] = defaultdict(int)

    for row in demand_aggregates:
        count = int(row["demand_count"])
        slot_totals[row["time_slot"]] += count
        cuisine_totals[row["cuisine"]] += count
        daily_totals[row["date"]] += count

    demand_by_slot = [
        {"time_slot": slot, "demand_count": slot_totals[slot]}
        for slot in TIME_SLOT_ORDER
        if slot in slot_totals
    ]
    for slot, total in slot_totals.items():
        if slot not in TIME_SLOT_ORDER:
            demand_by_slot.append({"time_slot": slot, "demand_count": total})

    demand_by_cuisine = sorted(
        [{"cuisine": cuisine, "demand_count": total} for cuisine, total in cuisine_totals.items()],
        key=lambda x: -x["demand_count"],
    )

    sorted_dates = sorted(daily_totals.keys())
    daily_values = [daily_totals[d] for d in sorted_dates]
    daily_trend_and_forecast: list[dict] = []

    for idx, day in enumerate(sorted_dates):
        window = daily_values[max(0, idx - 2) : idx + 1]
        baseline = round(sum(window) / len(window), 2)
        daily_trend_and_forecast.append(
            {
                "date": day,
                "actual_demand": daily_values[idx],
                "forecast_baseline": baseline,
                "lower_bound": round(baseline * 0.88, 2),
                "upper_bound": round(baseline * 1.12, 2),
            }
        )

    split_idx = max(1, len(daily_values) - 4) if len(daily_values) > 4 else max(1, len(daily_values) // 2)
    naive_errors: list[float] = []
    ma3_errors: list[float] = []

    for idx in range(split_idx, len(daily_values)):
        actual = daily_values[idx]
        naive_pred = daily_values[idx - 1]
        prior_window = daily_values[max(0, idx - 3) : idx]
        ma3_pred = sum(prior_window) / len(prior_window)
        naive_errors.append(abs(actual - naive_pred))
        ma3_errors.append(abs(actual - ma3_pred))

    naive_mae = round(sum(naive_errors) / len(naive_errors), 2) if naive_errors else 0.0
    ma3_mae = round(sum(ma3_errors) / len(ma3_errors), 2) if ma3_errors else 0.0
    baseline_winner = (
        "3-Day Moving Average" if ma3_mae <= naive_mae else "Naive Last Day"
    )

    top_slot = max(demand_by_slot, key=lambda x: x["demand_count"]) if demand_by_slot else None
    top_cuisine = demand_by_cuisine[0] if demand_by_cuisine else None
    total_cuisine_demand = sum(x["demand_count"] for x in demand_by_cuisine)
    if top_slot and top_cuisine and total_cuisine_demand > 0:
        share_pct = int(round((top_cuisine["demand_count"] / total_cuisine_demand) * 100))
        actionable_insight = (
            f"Peak window is {top_slot['time_slot']} ({top_slot['demand_count']:,} orders). "
            f"{top_cuisine['cuisine']} leads demand (~{share_pct}% share)—consider pre-prepping top SKUs during this slot."
        )
    else:
        actionable_insight = "Insufficient synthetic demand data to generate an operational insight."

    return {
        "demand_by_slot": demand_by_slot,
        "demand_by_cuisine": demand_by_cuisine,
        "daily_trend_and_forecast": daily_trend_and_forecast,
        "source_type": "synthetic_demo",
        "model_note": "Illustrative 3-day moving average baseline with ±12% uncertainty bounds computed on synthetic demo data (no live order history).",
        "model_evaluation": {
            "split_description": "Chronological (10 days history, 4 days test)",
            "naive_last_day_mae": naive_mae,
            "moving_avg_3d_mae": ma3_mae,
            "baseline_winner": baseline_winner,
        },
        "actionable_insight": actionable_insight,
    }
