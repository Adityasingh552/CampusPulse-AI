import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  DoorOpen,
  Info,
  MapPin,
  Navigation,
  Search,
  Send,
  Sparkles,
  Store,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { API_BASE, createMealIntent, fetchMealIntentMatches, fetchMenu } from '../api'
import type { AvailableSlotCount, CoOrderMatch, MealIntent } from '../types'
import { CoOrderRoomModal } from './CoOrderRoomModal'

const QUICK_LOCATIONS = [
  'Hostel Block A',
  'Hostel Block B',
  'Academic Block',
  'Library Lawn',
  'Main Gate PG',
  'Sector 14 PG',
]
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
const TIME_WINDOWS = ['Breakfast', 'Lunch', 'Evening', 'Dinner', 'Late Night']
const MAX_MEMBER_OPTIONS = [2, 3, 4]

function formatRelativeTime(iso: string): string {
  const parsed = Date.parse(iso)
  if (Number.isNaN(parsed)) return 'Just now'
  const diffMinutes = Math.max(0, Math.floor((Date.now() - parsed) / 60000))
  if (diffMinutes < 1) return 'Just now'
  if (diffMinutes < 60) return `${diffMinutes}m ago`
  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  return new Date(parsed).toLocaleDateString()
}

export function GroupHub() {
  const aliasInputRef = useRef<HTMLInputElement | null>(null)
  const [studentAlias, setStudentAlias] = useState('')
  const [locationName, setLocationName] = useState('Hostel Block A')
  const [distanceKm, setDistanceKm] = useState(3.5)
  const [cuisineOptions, setCuisineOptions] = useState<string[]>(DEFAULT_CUISINES)
  const [cuisine, setCuisine] = useState(DEFAULT_CUISINES[0])
  const [dishName, setDishName] = useState('')
  const [timeWindow, setTimeWindow] = useState('Dinner')
  const [customBudgetInput, setCustomBudgetInput] = useState('180')
  const [maxMembers, setMaxMembers] = useState(4)

  const [locationSearch, setLocationSearch] = useState('')
  const [filterCuisine, setFilterCuisine] = useState('')
  const [filterWindow, setFilterWindow] = useState('')

  const [coOrders, setCoOrders] = useState<CoOrderMatch[]>([])
  const [intents, setIntents] = useState<MealIntent[]>([])
  const [availableSlotCounts, setAvailableSlotCounts] = useState<AvailableSlotCount[]>([])
  const [activeRoomIntent, setActiveRoomIntent] = useState<MealIntent | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const withinRadius = distanceKm <= 10
  const hasActiveSearch = Boolean(
    locationSearch.trim() || filterCuisine || filterWindow,
  )

  useEffect(() => {
    let active = true
    fetchMenu()
      .then((data) => {
        if (!active) return
        const cuis =
          Array.isArray(data?.cuisines) && data.cuisines.length > 0
            ? data.cuisines
            : []
        if (cuis.length > 0) {
          setCuisineOptions(cuis)
          setCuisine((prev) => (cuis.includes(prev) ? prev : cuis[0]))
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const applyMatchesResponse = useCallback(
    (data: Awaited<ReturnType<typeof fetchMealIntentMatches>>) => {
      setCoOrders(data.co_order_matches ?? [])
      setIntents(data.intents ?? [])
      if (Array.isArray(data.available_slot_counts)) {
        setAvailableSlotCounts(data.available_slot_counts)
      } else if (Array.isArray(data.available_slots)) {
        setAvailableSlotCounts(
          data.available_slots.map((slot) => ({ time_window: slot, count: 0 })),
        )
      } else {
        setAvailableSlotCounts([])
      }
    },
    [],
  )

  const loadMatches = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchMealIntentMatches({
        location_search: locationSearch.trim() || undefined,
        cuisine: filterCuisine || undefined,
        time_window: filterWindow || undefined,
      })
      applyMatchesResponse(data)
    } catch {
      setError(
        `Unable to load co-order matches from ${API_BASE}. Ensure the backend server is running.`,
      )
    } finally {
      setLoading(false)
    }
  }, [locationSearch, filterCuisine, filterWindow, applyMatchesResponse])

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      fetchMealIntentMatches({
        location_search: locationSearch.trim() || undefined,
        cuisine: filterCuisine || undefined,
        time_window: filterWindow || undefined,
      })
        .then((data) => {
          if (!active) return
          applyMatchesResponse(data)
          setError(null)
        })
        .catch(() => {
          if (!active) return
          setError(
            `Unable to load co-order matches from ${API_BASE}. Ensure the backend server is running.`,
          )
        })
        .finally(() => {
          if (active) {
            setLoading(false)
          }
        })
    }, 180)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [locationSearch, filterCuisine, filterWindow, applyMatchesResponse])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedAlias = studentAlias.trim()
    const trimmedLocation = locationName.trim()
    const parsedBudget = Number(customBudgetInput)

    if (!trimmedAlias) {
      setError('Please enter an anonymous student alias before posting.')
      return
    }
    if (!trimmedLocation) {
      setError('Please enter a custom location before posting.')
      return
    }
    if (!Number.isFinite(parsedBudget) || parsedBudget < 50 || parsedBudget > 5000) {
      setError('Please enter a custom budget between ₹50 and ₹5000.')
      return
    }

    const finalBudget = Math.round(parsedBudget)
    setSubmitting(true)
    setError(null)
    setSuccessMessage(null)
    try {
      const trimmedDish = dishName.trim()
      await createMealIntent({
        student_alias: trimmedAlias,
        location_name: trimmedLocation,
        campus_zone: trimmedLocation,
        distance_from_restaurant_km: distanceKm,
        cuisine,
        dish_name: trimmedDish || null,
        time_window: timeWindow,
        custom_budget: finalBudget,
        budget_band: `₹${finalBudget}`,
        max_members: maxMembers,
      })
      setStudentAlias('')
      setDishName('')
      setSuccessMessage(
        `Posted intent for ${trimmedAlias} at ${trimmedLocation} (₹${finalBudget}, ${distanceKm.toFixed(1)} km, max ${maxMembers} members).`,
      )
      await loadMatches()
    } catch {
      setError('Failed to submit meal intent. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  function handleClearSearch() {
    setLocationSearch('')
    setFilterCuisine('')
    setFilterWindow('')
  }

  function handlePostFirstHere() {
    if (locationSearch.trim()) {
      setLocationName(locationSearch.trim())
    }
    aliasInputRef.current?.focus()
    aliasInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  function handleOpenRoomForMatch(match: CoOrderMatch) {
    const matchedIntent = intents.find((item) => item.id === match.primary_intent_id)
    if (matchedIntent) {
      setActiveRoomIntent(matchedIntent)
      return
    }
    setActiveRoomIntent({
      id: match.primary_intent_id,
      student_alias: match.members[0] ?? 'Student',
      location_name: match.participants[0]?.location_name ?? 'Campus',
      campus_zone: match.participants[0]?.location_name ?? 'Campus',
      distance_from_restaurant_km: match.max_distance_km,
      cuisine: match.cuisine,
      dish_name: match.match_key === match.cuisine ? null : match.match_key,
      restaurant_name: match.restaurant_name,
      time_window: match.time_window,
      custom_budget: 180,
      budget_band: '₹180',
      max_members: match.max_members,
      members: match.members,
      messages: [],
      created_at: new Date().toISOString(),
    })
  }

  function handleRoomUpdated(updated: MealIntent) {
    setActiveRoomIntent(updated)
    setIntents((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item)),
    )
    void loadMatches()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Group Hub
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Search any campus location for open time slots, match within 10 km, and open a Co-Order Room.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600">
          <Info className="h-3.5 w-3.5 text-amber-500" />
          Simulated distance &amp; pricing • No live GPS or real orders
        </span>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMessage && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">
              Post a Co-Order Intent
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Enter your custom location, distance, budget, and room capacity to match nearby students.
            </p>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="student-alias"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Student Alias
                </label>
                <input
                  ref={aliasInputRef}
                  id="student-alias"
                  type="text"
                  maxLength={64}
                  placeholder="e.g., LateNightCoder_07"
                  value={studentAlias}
                  onChange={(event) => setStudentAlias(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100"
                  required
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="custom-location"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Custom Location
                </label>
                <input
                  id="custom-location"
                  type="text"
                  maxLength={120}
                  placeholder="e.g. Sector 14 PG, Near Gate 2"
                  value={locationName}
                  onChange={(event) => setLocationName(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100"
                  required
                />
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_LOCATIONS.map((spot) => {
                    const active = locationName.trim().toLowerCase() === spot.toLowerCase()
                    return (
                      <button
                        key={spot}
                        type="button"
                        onClick={() => setLocationName(spot)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                          active
                            ? 'border-orange-500 bg-orange-500 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700'
                        }`}
                      >
                        {spot}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="distance-km"
                    className="text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Distance from Restaurant
                  </label>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-800">
                    {distanceKm.toFixed(1)} km
                  </span>
                </div>
                <input
                  id="distance-km"
                  type="range"
                  min={0.5}
                  max={15}
                  step={0.1}
                  value={distanceKm}
                  onChange={(event) => setDistanceKm(Number(event.target.value))}
                  className="budget-slider h-2 w-full cursor-pointer rounded-lg bg-slate-200"
                />
                <div className="flex justify-between text-[11px] font-medium text-slate-400">
                  <span>0.5 km</span>
                  <span>10 km max</span>
                  <span>15 km</span>
                </div>
                <div
                  className={`inline-flex w-full items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                    withinRadius
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-amber-300 bg-amber-50 text-amber-800'
                  }`}
                >
                  <Navigation className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {withinRadius
                      ? 'Within 10km co-order zone'
                      : 'Outside 10km radius — solo order only'}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Max Members
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {MAX_MEMBER_OPTIONS.map((count) => {
                    const active = maxMembers === count
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setMaxMembers(count)}
                        className={`rounded-xl border py-2 text-xs font-bold transition ${
                          active
                            ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-orange-300 hover:bg-orange-50'
                        }`}
                      >
                        {count} Members
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
                <div>
                  <label
                    htmlFor="intent-cuisine"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Cuisine
                  </label>
                  <select
                    id="intent-cuisine"
                    value={cuisine}
                    onChange={(event) => setCuisine(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100"
                  >
                    {cuisineOptions.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="dish-name"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Specific Dish / Item{' '}
                    <span className="font-normal normal-case text-slate-400">
                      (optional)
                    </span>
                  </label>
                  <input
                    id="dish-name"
                    type="text"
                    maxLength={120}
                    placeholder="e.g. Paneer Butter Masala Thali"
                    value={dishName}
                    onChange={(event) => setDishName(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="time-window"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Time Window
                  </label>
                  <select
                    id="time-window"
                    value={timeWindow}
                    onChange={(event) => setTimeWindow(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100"
                  >
                    {TIME_WINDOWS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="custom-intent-budget"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Custom Budget (₹)
                  </label>
                  <input
                    id="custom-intent-budget"
                    type="number"
                    min={50}
                    max={5000}
                    step={1}
                    placeholder="180"
                    value={customBudgetInput}
                    onChange={(event) => setCustomBudgetInput(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Posting Intent...' : 'Post Co-Order Intent'}
              </button>
            </form>
          </div>
        </section>

        <section className="space-y-6 lg:col-span-8">
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={locationSearch}
                  onChange={(event) => setLocationSearch(event.target.value)}
                  placeholder="Search location (e.g. Hostel Block A, Main Gate, Sector 14)..."
                  aria-label="Search by location"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm font-medium text-slate-800 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100"
                />
              </div>

              <select
                value={filterCuisine}
                onChange={(event) => setFilterCuisine(event.target.value)}
                aria-label="Filter by cuisine"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-orange-400 focus:bg-white"
              >
                <option value="">All Cuisines</option>
                {cuisineOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>

              {hasActiveSearch && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="inline-flex shrink-0 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear Search
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
              <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Available Slots
                {locationSearch.trim() ? ` for "${locationSearch.trim()}"` : ''}:
              </span>

              <button
                type="button"
                onClick={() => setFilterWindow('')}
                className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                  filterWindow === ''
                    ? 'border-orange-500 bg-orange-500 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-orange-300 hover:bg-orange-50'
                }`}
              >
                All Slots
              </button>

              {availableSlotCounts.length === 0 && !loading ? (
                <span className="text-xs text-slate-400">
                  No open slots found
                </span>
              ) : (
                availableSlotCounts.map(({ time_window, count }) => {
                  const active = filterWindow === time_window
                  return (
                    <button
                      key={time_window}
                      type="button"
                      onClick={() =>
                        setFilterWindow((prev) =>
                          prev === time_window ? '' : time_window,
                        )
                      }
                      className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                        active
                          ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                          : 'border-amber-200 bg-amber-50 text-amber-800 hover:border-orange-300 hover:bg-orange-100'
                      }`}
                    >
                      {time_window} ({count})
                    </button>
                  )
                })
              )}
            </div>
          </div>

          {!loading && !error && intents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-500">
                <MapPin className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">
                No meal intents found
                {locationSearch.trim() ? ` for "${locationSearch.trim()}"` : ''}
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Be the first to start a co-order room at this location or clear your search filters.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={handlePostFirstHere}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-orange-600"
                >
                  <Send className="h-3.5 w-3.5" />
                  Post First Intent Here
                </button>
                {hasActiveSearch && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Clear Search
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <Users className="h-4 w-4 text-orange-500" />
                    Nearby Co-Order Matches (≤ 10 km)
                  </h3>
                  <span className="text-xs font-medium text-slate-500">
                    {coOrders.length} active match{coOrders.length === 1 ? '' : 'es'}
                  </span>
                </div>

                {loading ? (
                  <div className="grid grid-cols-1 gap-4">
                    {[1, 2].map((idx) => (
                      <div
                        key={idx}
                        className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white"
                      />
                    ))}
                  </div>
                ) : coOrders.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                    No 10 km co-order matches for this filter yet. Post a matching dish or cuisine within 10 km to unlock a shared room.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {coOrders.map((match) => {
                      const split = match.estimated_delivery_split
                      const primaryIntent = intents.find(
                        (item) => item.id === match.primary_intent_id,
                      )
                      const joinedCount = primaryIntent
                        ? primaryIntent.members.length
                        : match.members.length
                      const cap = primaryIntent
                        ? primaryIntent.max_members
                        : match.max_members
                      const isFull = joinedCount >= cap
                      return (
                        <article
                          key={match.match_key}
                          className="rounded-2xl border border-orange-200 bg-gradient-to-br from-white via-orange-50/40 to-amber-50/40 p-5 shadow-sm"
                        >
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                    isFull
                                      ? 'bg-red-100 text-red-700'
                                      : 'bg-orange-500 text-white'
                                  }`}
                                >
                                  {joinedCount} / {cap} joined
                                </span>
                                {isFull && (
                                  <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-red-700">
                                    Group Full
                                  </span>
                                )}
                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                                  {match.cuisine}
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                                  Max {match.max_distance_km.toFixed(1)} km
                                </span>
                              </div>

                              <h4 className="mt-2.5 text-lg font-bold text-slate-900">
                                {match.match_key}
                              </h4>
                              <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-600">
                                <span className="inline-flex items-center gap-1">
                                  <Store className="h-3.5 w-3.5 text-orange-500" />
                                  {match.restaurant_name}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                                  {match.time_window}
                                </span>
                              </p>
                            </div>

                            <div className="flex flex-col items-start gap-2 sm:items-end">
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                                Split demo delivery: ₹{split.per_person}/person (Save ₹{split.savings_per_person})
                              </span>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleOpenRoomForMatch(match)}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-orange-300 bg-white px-3.5 py-2 text-xs font-bold text-orange-600 shadow-sm transition hover:bg-orange-50"
                                >
                                  <DoorOpen className="h-3.5 w-3.5" />
                                  Open Room
                                </button>
                                <button
                                  type="button"
                                  disabled={isFull}
                                  onClick={() => handleOpenRoomForMatch(match)}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-300"
                                >
                                  <UserPlus className="h-3.5 w-3.5" />
                                  {isFull ? 'Group Full' : 'Join Co-Order'}
                                </button>
                              </div>
                            </div>
                          </div>

                          <div className="mt-4 flex flex-wrap gap-2">
                            {match.participants.map((participant, idx) => (
                              <div
                                key={`${participant.student_alias}-${idx}`}
                                className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs shadow-xs"
                              >
                                <span className="font-bold text-slate-900">
                                  {participant.student_alias}
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">
                                  <MapPin className="h-3 w-3 text-orange-500" />
                                  {participant.location_name}
                                </span>
                                <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700">
                                  {participant.distance_from_restaurant_km.toFixed(1)} km
                                </span>
                              </div>
                            ))}
                          </div>

                          <p className="mt-3 text-[11px] font-medium text-slate-500">
                            {match.note}
                          </p>
                        </article>
                      )
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <h3 className="text-base font-bold text-slate-900">
                    All Anonymous Student Intents ({intents.length})
                  </h3>
                  <span className="text-xs text-slate-500">
                    Simulated distance &amp; pricing • No live GPS or real orders
                  </span>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  {loading ? (
                    <div className="p-6 text-center text-sm text-slate-500">
                      Loading intents...
                    </div>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {intents.map((intent) => {
                        const inZone = intent.distance_from_restaurant_km <= 10
                        const isFull = intent.members.length >= intent.max_members
                        return (
                          <li
                            key={intent.id}
                            className="flex flex-col gap-3 px-4 py-3.5 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-bold text-slate-900">
                                  {intent.student_alias}
                                </span>
                                <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-700">
                                  {intent.dish_name || intent.cuisine}
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                    inZone
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-amber-50 text-amber-800'
                                  }`}
                                >
                                  {intent.distance_from_restaurant_km.toFixed(1)} km{' '}
                                  {inZone ? '• ≤10km' : '• Solo'}
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                    isFull
                                      ? 'bg-red-50 text-red-700'
                                      : 'bg-slate-100 text-slate-700'
                                  }`}
                                >
                                  {intent.members.length} / {intent.max_members} joined
                                  {isFull ? ' • Group Full' : ''}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                                  {intent.location_name}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Store className="h-3.5 w-3.5 text-slate-400" />
                                  {intent.restaurant_name}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                                  {intent.time_window}
                                </span>
                                <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                                  <Wallet className="h-3.5 w-3.5 text-orange-500" />
                                  ₹{intent.custom_budget}
                                </span>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              <span className="text-xs font-medium text-slate-400">
                                {formatRelativeTime(intent.created_at)}
                              </span>
                              <button
                                type="button"
                                onClick={() => setActiveRoomIntent(intent)}
                                className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-xs font-bold text-orange-700 transition hover:bg-orange-500 hover:text-white"
                              >
                                <DoorOpen className="h-3.5 w-3.5" />
                                Open Room
                              </button>
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {activeRoomIntent && (
        <CoOrderRoomModal
          intent={activeRoomIntent}
          onClose={() => setActiveRoomIntent(null)}
          onIntentUpdated={handleRoomUpdated}
        />
      )}
    </div>
  )
}
