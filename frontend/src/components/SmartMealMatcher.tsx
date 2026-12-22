import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  UtensilsCrossed,
} from 'lucide-react'
import { fetchRecommendations } from '../api'
import type { DietaryOption, MealRecommendation } from '../types'

const DIETARY_OPTIONS: DietaryOption[] = ['Any', 'Veg', 'Non-Veg']
const TIME_SLOTS = ['Any', 'Breakfast', 'Lunch', 'Evening', 'Dinner', 'Late Night']
const CUISINES = ['North Indian', 'South Indian', 'Chinese', 'Mughlai', 'Fast Food']

function getMatchBadgeClasses(percent: number): string {
  if (percent >= 85) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  }
  if (percent >= 70) {
    return 'bg-amber-50 text-amber-700 border-amber-200'
  }
  return 'bg-slate-100 text-slate-700 border-slate-200'
}

export function SmartMealMatcher() {
  const [maxBudget, setMaxBudget] = useState<number>(180)
  const [dietary, setDietary] = useState<DietaryOption>('Any')
  const [timeSlot, setTimeSlot] = useState<string>('Any')
  const [selectedCuisines, setSelectedCuisines] = useState<string[]>([])
  const [meals, setMeals] = useState<MealRecommendation[]>([])
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const loadRecommendations = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const dietaryPayload =
        dietary === 'Any' ? null : dietary === 'Veg' ? 'veg' : 'non-veg'
      const data = await fetchRecommendations({
        max_budget: maxBudget,
        preferred_cuisines: selectedCuisines,
        dietary: dietaryPayload,
        time_slot: timeSlot === 'Any' ? null : timeSlot,
      })
      setMeals(data.recommendations)
    } catch {
      setError(
        'Could not reach the CampusPulse API at http://127.0.0.1:8000. Make sure the FastAPI server is running.',
      )
    } finally {
      setLoading(false)
    }
  }, [maxBudget, dietary, timeSlot, selectedCuisines])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadRecommendations()
    }, 180)
    return () => window.clearTimeout(timer)
  }, [loadRecommendations])

  function toggleCuisine(cuisine: string) {
    setSelectedCuisines((prev) =>
      prev.includes(cuisine)
        ? prev.filter((item) => item !== cuisine)
        : [...prev, cuisine],
    )
  }

  function toggleBreakdown(id: string) {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  function handleReset() {
    setMaxBudget(180)
    setDietary('Any')
    setTimeSlot('Any')
    setSelectedCuisines([])
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Smart Meal Matcher
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Filter by budget, diet, slot, and cuisine to get explainable ranked campus picks.
          </p>
        </div>
        <span className="text-xs font-medium text-slate-500">
          {loading ? 'Updating matches...' : `${meals.length} ranked meal${meals.length === 1 ? '' : 's'}`}
        </span>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="max-budget"
                className="text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Max Budget
              </label>
              <span className="rounded-md bg-orange-50 px-2 py-0.5 text-sm font-bold text-orange-600">
                ₹{maxBudget}
              </span>
            </div>
            <input
              id="max-budget"
              type="range"
              min={50}
              max={300}
              step={5}
              value={maxBudget}
              onChange={(event) => setMaxBudget(Number(event.target.value))}
              className="budget-slider h-2 w-full cursor-pointer rounded-lg bg-slate-200"
            />
            <div className="flex justify-between text-[11px] font-medium text-slate-400">
              <span>₹50</span>
              <span>₹175</span>
              <span>₹300</span>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Dietary Preference
            </span>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
              {DIETARY_OPTIONS.map((option) => {
                const active = dietary === option
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setDietary(option)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                      active
                        ? 'bg-orange-500 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
                    }`}
                  >
                    {option}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="time-slot"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Time Slot
            </label>
            <select
              id="time-slot"
              value={timeSlot}
              onChange={(event) => setTimeSlot(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 outline-none transition focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100"
            >
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Preferred Cuisines
            </span>
            <div className="flex flex-wrap gap-2">
              {CUISINES.map((cuisine) => {
                const active = selectedCuisines.includes(cuisine)
                return (
                  <button
                    key={cuisine}
                    type="button"
                    onClick={() => toggleCuisine(cuisine)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                      active
                        ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700'
                    }`}
                  >
                    {cuisine}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 self-start sm:self-end">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={() => void loadRecommendations()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-600 active:scale-[0.99]"
            >
              <Search className="h-3.5 w-3.5" />
              Find Meals
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadRecommendations()}
            className="shrink-0 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      )}

      {loading && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <div className="h-5 w-24 rounded-full bg-slate-100" />
                <div className="h-6 w-20 rounded-full bg-slate-100" />
              </div>
              <div className="mt-4 h-5 w-3/4 rounded bg-slate-100" />
              <div className="mt-3 h-4 w-1/2 rounded bg-slate-100" />
              <div className="mt-4 h-14 rounded-xl bg-slate-100" />
            </div>
          ))}
        </div>
      )}

      {!loading && !error && meals.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-500">
            <UtensilsCrossed className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">
            No meals found under this budget—try raising your budget or loosening filters
          </h3>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            Current filters: max ₹{maxBudget}, {dietary} dietary, {timeSlot} slot.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Filters
          </button>
        </div>
      )}

      {!loading && !error && meals.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {meals.map((meal) => {
            const isVeg = meal.dietary === 'veg'
            return (
              <article
                key={meal.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-orange-200 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        title={isVeg ? 'Veg' : 'Non-Veg'}
                        className={`inline-flex h-4 w-4 items-center justify-center rounded-sm border ${
                          isVeg ? 'border-emerald-600' : 'border-red-600'
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            isVeg ? 'bg-emerald-600' : 'bg-red-600'
                          }`}
                        />
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {meal.cuisine}
                      </span>
                      <span className="text-[11px] font-medium uppercase text-slate-400">
                        {isVeg ? 'Veg' : 'Non-Veg'}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold ${getMatchBadgeClasses(
                        meal.match_percent,
                      )}`}
                    >
                      {meal.match_percent}% Match
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-slate-900">
                    {meal.name}
                  </h3>

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                    <span className="text-lg font-extrabold text-slate-900">
                      ₹{meal.price}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                      <Clock className="h-3.5 w-3.5 text-orange-500" />
                      {meal.prep_time} min
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {meal.rating.toFixed(1)}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {meal.time_slots.map((slot) => (
                      <span
                        key={slot}
                        className="rounded-md border border-slate-100 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-500"
                      >
                        {slot}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4 space-y-2.5">
                  <div className="rounded-xl border border-amber-100 bg-amber-50/70 p-3 text-xs leading-relaxed text-slate-700">
                    <div className="flex items-start gap-2">
                      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-500" />
                      <p>{meal.explanation}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleBreakdown(meal.id)}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50/60 hover:text-orange-700"
                  >
                    <span>Why this rank?</span>
                    {expandedIds[meal.id] ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>

                  {expandedIds[meal.id] && meal.score_breakdown && (
                    <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
                      {[
                        {
                          label: 'Cuisine (40%)',
                          value: meal.score_breakdown.cuisine_score,
                          max: 40,
                          color: 'bg-orange-500',
                        },
                        {
                          label: 'Budget Fit (25%)',
                          value: meal.score_breakdown.budget_score,
                          max: 25,
                          color: 'bg-amber-500',
                        },
                        {
                          label: 'Dietary (20%)',
                          value: meal.score_breakdown.dietary_score,
                          max: 20,
                          color: 'bg-emerald-500',
                        },
                        {
                          label: 'Popularity (15%)',
                          value: meal.score_breakdown.popularity_score,
                          max: 15,
                          color: 'bg-sky-500',
                        },
                      ].map((part) => {
                        const fillPct = Math.max(
                          0,
                          Math.min(100, (part.value / part.max) * 100),
                        )
                        return (
                          <div key={part.label} className="space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
                              <span>{part.label}</span>
                              <span className="font-semibold text-slate-800">
                                {part.value.toFixed(1)} / {part.max}
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full transition-all ${part.color}`}
                                style={{ width: `${fillPct}%` }}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
