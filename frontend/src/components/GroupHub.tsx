import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Info,
  MapPin,
  Send,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react'
import { createMealIntent, fetchMealIntentMatches } from '../api'
import type { GroupSummaryItem, MealIntent } from '../types'

const CAMPUS_ZONES = [
  'Hostel Block A',
  'Hostel Block B',
  'Academic Block',
  'Library / Academic Block',
  'Main Gate PG',
]
const CUISINES = ['North Indian', 'South Indian', 'Chinese', 'Mughlai', 'Fast Food']
const TIME_WINDOWS = ['Breakfast', 'Lunch', 'Evening', 'Dinner', 'Late Night']
const BUDGET_BANDS = ['Under 100', '100-150', '151-250']
const SIM_ALIAS_PREFIXES = [
  'SnackBuddy',
  'CampusFoodie',
  'HostelMate',
  'QuizRunner',
  'MidnightPal',
  'MealMate',
]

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
  const [studentAlias, setStudentAlias] = useState('')
  const [campusZone, setCampusZone] = useState(CAMPUS_ZONES[0])
  const [cuisine, setCuisine] = useState(CUISINES[0])
  const [timeWindow, setTimeWindow] = useState('Dinner')
  const [budgetBand, setBudgetBand] = useState('100-150')

  const [filterZone, setFilterZone] = useState('')
  const [filterCuisine, setFilterCuisine] = useState('')
  const [filterWindow, setFilterWindow] = useState('')

  const [groups, setGroups] = useState<GroupSummaryItem[]>([])
  const [intents, setIntents] = useState<MealIntent[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [joiningKey, setJoiningKey] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const loadMatches = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchMealIntentMatches({
        campus_zone: filterZone || undefined,
        cuisine: filterCuisine || undefined,
        time_window: filterWindow || undefined,
      })
      setGroups(data.group_summary)
      setIntents(data.intents)
    } catch {
      setError(
        'Unable to load group meal matches from http://127.0.0.1:8000. Ensure the backend server is running.',
      )
    } finally {
      setLoading(false)
    }
  }, [filterZone, filterCuisine, filterWindow])

  useEffect(() => {
    let active = true
    fetchMealIntentMatches({
      campus_zone: filterZone || undefined,
      cuisine: filterCuisine || undefined,
      time_window: filterWindow || undefined,
    })
      .then((data) => {
        if (!active) return
        setGroups(data.group_summary)
        setIntents(data.intents)
        setError(null)
      })
      .catch(() => {
        if (!active) return
        setError(
          'Unable to load group meal matches from http://127.0.0.1:8000. Ensure the backend server is running.',
        )
      })
      .finally(() => {
        if (!active) return
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [filterZone, filterCuisine, filterWindow])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedAlias = studentAlias.trim()
    if (!trimmedAlias) {
      setError('Please enter an anonymous student alias before posting.')
      return
    }

    setSubmitting(true)
    setError(null)
    setSuccessMessage(null)
    try {
      await createMealIntent({
        student_alias: trimmedAlias,
        campus_zone: campusZone,
        cuisine,
        time_window: timeWindow,
        budget_band: budgetBand,
      })
      setStudentAlias('')
      setSuccessMessage(
        `Posted intent for ${trimmedAlias} (${cuisine} • ${campusZone} • ${timeWindow}).`,
      )
      await loadMatches()
    } catch {
      setError('Failed to submit meal intent. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSimulateJoin(group: GroupSummaryItem) {
    const groupKey = `${group.campus_zone}-${group.cuisine}-${group.time_window}`
    const prefix =
      SIM_ALIAS_PREFIXES[Math.floor(Math.random() * SIM_ALIAS_PREFIXES.length)]
    const alias = `${prefix}_${Math.floor(10 + Math.random() * 89)}`

    setJoiningKey(groupKey)
    setError(null)
    setSuccessMessage(null)
    try {
      await createMealIntent({
        student_alias: alias,
        campus_zone: group.campus_zone,
        cuisine: group.cuisine,
        time_window: group.time_window,
        budget_band: '100-150',
      })
      setSuccessMessage(
        `${alias} joined ${group.cuisine} • ${group.campus_zone} • ${group.time_window}.`,
      )
      await loadMatches()
    } catch {
      setError('Failed to simulate a student join. Please try again.')
    } finally {
      setJoiningKey(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Group Hub
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Discover nearby students with matching meal plans to coordinate split delivery fees.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600">
          <Info className="h-3.5 w-3.5 text-amber-500" />
          Simulated coordination only — no auto-ordering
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
              Post a Meal Intent
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Share your anonymous plan so compatible campus groups appear instantly.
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

              <div>
                <label
                  htmlFor="campus-zone"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Campus Zone
                </label>
                <select
                  id="campus-zone"
                  value={campusZone}
                  onChange={(event) => setCampusZone(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100"
                >
                  {CAMPUS_ZONES.map((zone) => (
                    <option key={zone} value={zone}>
                      {zone}
                    </option>
                  ))}
                </select>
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
                    {CUISINES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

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
              </div>

              <div>
                <label
                  htmlFor="budget-band"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Budget Band (₹)
                </label>
                <select
                  id="budget-band"
                  value={budgetBand}
                  onChange={(event) => setBudgetBand(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100"
                >
                  {BUDGET_BANDS.map((band) => (
                    <option key={band} value={band}>
                      {band}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Posting Intent...' : 'Post Group Intent'}
              </button>
            </form>
          </div>
        </section>

        <section className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={filterZone}
                onChange={(event) => setFilterZone(event.target.value)}
                aria-label="Filter by campus zone"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-orange-400 focus:bg-white"
              >
                <option value="">All Campus Zones</option>
                {CAMPUS_ZONES.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone}
                  </option>
                ))}
              </select>

              <select
                value={filterCuisine}
                onChange={(event) => setFilterCuisine(event.target.value)}
                aria-label="Filter by cuisine"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-orange-400 focus:bg-white"
              >
                <option value="">All Cuisines</option>
                {CUISINES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>

              <select
                value={filterWindow}
                onChange={(event) => setFilterWindow(event.target.value)}
                aria-label="Filter by time window"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-orange-400 focus:bg-white"
              >
                <option value="">All Time Windows</option>
                {TIME_WINDOWS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Users className="h-4 w-4 text-orange-500" />
                Compatible Groups
              </h3>
              <span className="text-xs font-medium text-slate-500">
                {groups.length} active group{groups.length === 1 ? '' : 's'}
              </span>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white"
                  />
                ))}
              </div>
            ) : groups.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                No compatible groups match the current filters yet. Post an intent to start one.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {groups.map((group) => {
                  const groupKey = `${group.campus_zone}-${group.cuisine}-${group.time_window}`
                  const isJoining = joiningKey === groupKey
                  const isCluster = group.interested_count >= 2
                  const studentLabel =
                    group.interested_count === 1 ? 'student' : 'students'
                  return (
                    <article
                      key={groupKey}
                      className={`flex flex-col justify-between rounded-2xl border p-4 shadow-sm transition ${
                        isCluster
                          ? 'border-orange-200 bg-gradient-to-br from-orange-50/70 to-amber-50/50'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              isCluster
                                ? 'bg-orange-500 text-white'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {group.interested_count} {studentLabel} interested
                          </span>
                          {isCluster && (
                            <span className="text-[11px] font-semibold text-orange-700">
                              Ready to group
                            </span>
                          )}
                        </div>

                        <p className="mt-2.5 text-sm font-semibold text-slate-900">
                          {group.interested_count} {studentLabel} interested •{' '}
                          {group.cuisine} • {group.campus_zone} •{' '}
                          {group.time_window}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {group.student_aliases.map((alias, idx) => (
                            <span
                              key={`${alias}-${idx}`}
                              className="rounded-md border border-slate-200/80 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600"
                            >
                              {alias}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-4 flex justify-end border-t border-slate-200/60 pt-3">
                        <button
                          type="button"
                          disabled={isJoining}
                          onClick={() => void handleSimulateJoin(group)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-orange-300 bg-white px-3 py-1.5 text-xs font-semibold text-orange-600 shadow-sm transition hover:bg-orange-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          {isJoining ? 'Joining...' : 'Simulate Student Join'}
                        </button>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Anonymous Student Intents ({intents.length})
              </h3>
              <span className="text-xs text-slate-500">
                Simulated coordination only — no auto-ordering
              </span>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {loading ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  Loading intents...
                </div>
              ) : intents.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  No individual intents found for the selected filters.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {intents.map((intent) => (
                    <li
                      key={intent.id}
                      className="flex flex-col gap-2 px-4 py-3.5 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {intent.student_alias}
                          </span>
                          <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-700">
                            {intent.cuisine}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" />
                            {intent.campus_zone}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            {intent.time_window}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Wallet className="h-3.5 w-3.5 text-slate-400" />
                            ₹{intent.budget_band}
                          </span>
                        </div>
                      </div>
                      <span className="shrink-0 text-xs font-medium text-slate-400">
                        {formatRelativeTime(intent.created_at)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
