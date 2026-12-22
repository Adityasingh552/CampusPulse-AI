import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Store,
  UtensilsCrossed,
} from 'lucide-react'
import { API_BASE, fetchMenu, fetchRecommendations } from '../api'
import type { CartItem, DietaryOption, MealRecommendation } from '../types'

interface SmartMealMatcherProps {
  cartItems: CartItem[]
  onAddToCart: (meal: MealRecommendation) => void
  onDecrementCart: (id: string | number) => void
}

const DIETARY_OPTIONS: DietaryOption[] = ['Any', 'Veg', 'Non-Veg']
const TIME_SLOTS = ['Any', 'Breakfast', 'Lunch', 'Evening', 'Dinner', 'Late Night']
const DEFAULT_CUISINES = [
  'North Indian',
  'South Indian',
  'Chinese',
  'Mughlai',
  'Biryani',
  'Fast Food',
  'Desserts',
  'Cafe',
]

function getMatchBadgeClasses(percent: number): string {
  if (percent >= 85) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  }
  if (percent >= 70) {
    return 'bg-amber-50 text-amber-700 border-amber-200'
  }
  return 'bg-slate-100 text-slate-700 border-slate-200'
}

export function SmartMealMatcher({
  cartItems,
  onAddToCart,
  onDecrementCart,
}: SmartMealMatcherProps) {
  const [maxBudget, setMaxBudget] = useState<number>(180)
  const [customBudgetInput, setCustomBudgetInput] = useState<string>('180')
  const [dietary, setDietary] = useState<DietaryOption>('Any')
  const [timeSlot, setTimeSlot] = useState<string>('Any')
  const [selectedRestaurant, setSelectedRestaurant] = useState<string>('All Restaurants')
  const [selectedCuisines, setSelectedCuisines] = useState<string[]>([])
  const [restaurantOptions, setRestaurantOptions] = useState<string[]>([
    'All Restaurants',
  ])
  const [cuisineOptions, setCuisineOptions] = useState<string[]>(DEFAULT_CUISINES)
  const [meals, setMeals] = useState<MealRecommendation[]>([])
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    fetchMenu()
      .then((data) => {
        if (!active) return
        const items = Array.isArray(data?.items) ? data.items : []
        const rests =
          Array.isArray(data?.restaurants) && data.restaurants.length > 0
            ? data.restaurants
            : Array.from(
                new Set(
                  items
                    .map((item) => item.restaurant_name?.trim())
                    .filter((name): name is string => Boolean(name)),
                ),
              ).sort()
        const cuis =
          Array.isArray(data?.cuisines) && data.cuisines.length > 0
            ? data.cuisines
            : Array.from(
                new Set(
                  items
                    .map((item) => item.cuisine?.trim())
                    .filter((name): name is string => Boolean(name)),
                ),
              ).sort()
        if (rests.length > 0) {
          setRestaurantOptions(['All Restaurants', ...rests])
        }
        if (cuis.length > 0) {
          setCuisineOptions(cuis)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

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
        restaurant_name:
          selectedRestaurant === 'All Restaurants' ? null : selectedRestaurant,
      })
      const list = Array.isArray(data?.recommendations)
        ? data.recommendations
        : Array.isArray(data)
          ? (data as unknown as MealRecommendation[])
          : []
      setMeals(list)
    } catch {
      setError(
        `Could not reach the CampusPulse API at ${API_BASE}. Make sure the FastAPI server is running.`,
      )
    } finally {
      setLoading(false)
    }
  }, [maxBudget, dietary, timeSlot, selectedRestaurant, selectedCuisines])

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

  function toggleBreakdown(id: string | number) {
    const key = String(id)
    setExpandedIds((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  function handleSliderChange(value: number) {
    setMaxBudget(value)
    setCustomBudgetInput(String(value))
  }

  function handleCustomBudgetChange(raw: string) {
    setCustomBudgetInput(raw)
    if (raw.trim() === '') return
    const parsed = Number(raw)
    if (!Number.isFinite(parsed) || parsed < 1) return
    const nextValue = Math.min(5000, Math.round(parsed))
    setMaxBudget(nextValue)
    if (parsed > 5000) {
      setCustomBudgetInput('5000')
    }
  }

  function handleCustomBudgetBlur() {
    const parsed = Number(customBudgetInput)
    if (customBudgetInput.trim() === '' || !Number.isFinite(parsed) || parsed < 1) {
      setCustomBudgetInput(String(maxBudget))
      return
    }
    setCustomBudgetInput(String(Math.min(5000, Math.round(parsed))))
  }

  function handleReset() {
    setMaxBudget(180)
    setCustomBudgetInput('180')
    setDietary('Any')
    setTimeSlot('Any')
    setSelectedRestaurant('All Restaurants')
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
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="max-budget"
                className="text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Max Budget
              </label>
              <span className="rounded-md bg-orange-50 px-2 py-0.5 text-sm font-bold text-orange-600">
                ₹{maxBudget}
                {maxBudget > 300 ? ' (Custom)' : ''}
              </span>
            </div>
            <input
              id="max-budget"
              type="range"
              min={50}
              max={300}
              step={5}
              value={Math.min(300, Math.max(50, maxBudget))}
              onChange={(event) => handleSliderChange(Number(event.target.value))}
              className="budget-slider h-2 w-full cursor-pointer rounded-lg bg-slate-200"
            />
            <div className="flex justify-between text-[11px] font-medium text-slate-400">
              <span>₹50</span>
              <span>₹175</span>
              <span>₹300</span>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <label
                htmlFor="custom-budget"
                className="shrink-0 text-xs font-medium text-slate-600"
              >
                Custom budget (₹)
              </label>
              <input
                id="custom-budget"
                type="number"
                min={1}
                max={5000}
                step={1}
                placeholder="e.g. 500"
                value={customBudgetInput}
                onChange={(event) => handleCustomBudgetChange(event.target.value)}
                onBlur={handleCustomBudgetBlur}
                className="w-28 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-right text-xs font-semibold text-slate-800 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100"
              />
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

        <div className="mt-5 flex flex-col gap-4 border-t border-slate-100 pt-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-4">
              <label
                htmlFor="restaurant-filter"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Restaurant
              </label>
              <select
                id="restaurant-filter"
                value={selectedRestaurant}
                onChange={(event) => setSelectedRestaurant(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 outline-none transition focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100"
              >
                {restaurantOptions.map((restaurant) => (
                  <option key={restaurant} value={restaurant}>
                    {restaurant}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 lg:col-span-8">
              <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Preferred Cuisines
              </span>
              <div className="flex flex-wrap gap-2">
                {cuisineOptions.map((cuisine) => {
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
          </div>

          <div className="flex shrink-0 items-center gap-2 self-start lg:self-end">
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
            const cartQty =
              cartItems.find((item) => item.id === meal.id)?.quantity ?? 0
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

                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-md border border-orange-200 bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-orange-700">
                      <Store className="h-3 w-3" />
                      {meal.restaurant_name}
                    </span>
                    <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {meal.category}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-sm">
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

                    {cartQty === 0 ? (
                      <button
                        type="button"
                        onClick={() => onAddToCart(meal)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-orange-300 bg-orange-50 px-3.5 py-1.5 text-xs font-extrabold tracking-wide text-orange-600 shadow-sm transition hover:border-orange-500 hover:bg-orange-500 hover:text-white active:scale-95"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        ADD
                      </button>
                    ) : (
                      <div className="inline-flex shrink-0 items-center overflow-hidden rounded-lg border border-emerald-600 bg-emerald-600 text-white shadow-sm">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${meal.name}`}
                          onClick={() => onDecrementCart(meal.id)}
                          className="px-2.5 py-1.5 transition hover:bg-emerald-700"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[1.8rem] text-center text-xs font-bold">
                          {cartQty}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${meal.name}`}
                          onClick={() => onAddToCart(meal)}
                          className="px-2.5 py-1.5 transition hover:bg-emerald-700"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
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
                    {expandedIds[String(meal.id)] ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>

                  {expandedIds[String(meal.id)] && meal.score_breakdown && (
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
