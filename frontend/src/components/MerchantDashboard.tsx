import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  Award,
  BarChart3,
  Clock,
  Info,
  Lightbulb,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  Utensils,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { fetchDemandAnalytics } from '../api'
import type { DemandAnalyticsResponse } from '../types'

const CUISINE_COLORS = ['#ea580c', '#f97316', '#fb923c', '#f59e0b', '#fbbf24']

const DEFAULT_MODEL_NOTE =
  'Illustrative baseline computed using a 3-day moving average with ±12% lower and upper uncertainty bounds on synthetic demo demand data.'

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  return `${parts[2]}/${parts[1]}`
}

export function MerchantDashboard() {
  const [data, setData] = useState<DemandAnalyticsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadAnalytics = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetchDemandAnalytics()
      setData(response)
    } catch {
      setError(
        'Could not load demand analytics from http://127.0.0.1:8000. Verify the FastAPI server is running.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchDemandAnalytics()
      .then((response) => {
        if (!active) return
        setData(response)
        setError(null)
      })
      .catch(() => {
        if (!active) return
        setError(
          'Could not load demand analytics from http://127.0.0.1:8000. Verify the FastAPI server is running.',
        )
      })
      .finally(() => {
        if (!active) return
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const totalDemand = data
    ? data.demand_by_slot.reduce((sum, item) => sum + item.demand_count, 0)
    : 0
  const peakSlot = data
    ? data.demand_by_slot.reduce(
        (best, item) => (item.demand_count > best.demand_count ? item : best),
        data.demand_by_slot[0],
      )
    : null
  const topCuisine = data?.demand_by_cuisine[0] ?? null
  const latestTrend = data
    ? data.daily_trend_and_forecast[data.daily_trend_and_forecast.length - 1]
    : null

  const chartTrend = (data?.daily_trend_and_forecast ?? []).map((point) => ({
    ...point,
    shortDate: formatShortDate(point.date),
  }))

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Merchant Dashboard
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Synthetic 14-day demand patterns across time slots, cuisines, and baseline forecasts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {data && (
            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
              Source: {data.source_type}
            </span>
          )}
          <button
            type="button"
            onClick={() => void loadAnalytics()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadAnalytics()}
            className="shrink-0 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      )}

      {loading && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            <div className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          </div>
          <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        </div>
      )}

      {!loading && !error && data && (
        <>
          <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-gradient-to-r from-orange-50 via-amber-50 to-white p-4 shadow-sm">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-sm">
              <Lightbulb className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-orange-700">
                Actionable Insight
              </p>
              <p className="mt-0.5 text-sm font-medium text-slate-800">
                {data.actionable_insight}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
                <span>14-Day Total Demand</span>
                <BarChart3 className="h-4 w-4 text-orange-500" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                {totalDemand.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-slate-500">Synthetic order intents</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
                <span>Peak Time Slot</span>
                <Clock className="h-4 w-4 text-orange-500" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                {peakSlot?.time_slot ?? '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {peakSlot ? `${peakSlot.demand_count.toLocaleString()} total units` : 'No data'}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
                <span>Top Cuisine</span>
                <Utensils className="h-4 w-4 text-orange-500" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                {topCuisine?.cuisine ?? '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {topCuisine
                  ? `${topCuisine.demand_count.toLocaleString()} total units`
                  : 'No data'}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
                <span>Latest Forecast</span>
                <TrendingUp className="h-4 w-4 text-orange-500" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                {latestTrend ? latestTrend.forecast_baseline.toFixed(1) : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {latestTrend
                  ? `Range: ${latestTrend.lower_bound.toFixed(0)} – ${latestTrend.upper_bound.toFixed(0)}`
                  : 'No data'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4">
                <h3 className="text-base font-bold text-slate-900">
                  Peak Demand by Time Slot
                </h3>
                <p className="text-xs text-slate-500">
                  Aggregate 14-day demand highlighting lunch, dinner, and late-night spikes
                </p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart
                    data={data.demand_by_slot}
                    margin={{ top: 8, right: 12, left: -8, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="time_slot"
                      tick={{ fill: '#475569', fontSize: 12 }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#64748b', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '12px',
                        boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="demand_count"
                      name="Demand Count"
                      fill="#f97316"
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4">
                <h3 className="text-base font-bold text-slate-900">
                  Top Cuisines
                </h3>
                <p className="text-xs text-slate-500">
                  Ranked total demand per cuisine over the last 14 days
                </p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart
                    data={data.demand_by_cuisine}
                    layout="vertical"
                    margin={{ top: 8, right: 20, left: 20, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis
                      type="number"
                      tick={{ fill: '#64748b', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="cuisine"
                      width={96}
                      tick={{ fill: '#475569', fontSize: 12 }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '12px',
                        boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="demand_count" name="Demand Count" radius={[0, 8, 8, 0]}>
                      {data.demand_by_cuisine.map((entry, idx) => (
                        <Cell
                          key={entry.cuisine}
                          fill={CUISINE_COLORS[idx % CUISINE_COLORS.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  14-Day Actual Demand vs. 3-Day Moving Average Forecast
                </h3>
                <p className="text-xs text-slate-500">
                  Daily total demand compared with baseline trend and ±12% uncertainty bounds
                </p>
              </div>
            </div>

            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <ComposedChart
                  data={chartTrend}
                  margin={{ top: 10, right: 20, left: -4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="shortDate"
                    tick={{ fill: '#475569', fontSize: 12 }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#64748b', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    domain={['auto', 'auto']}
                  />
                  <Tooltip
                    labelFormatter={(label) => `Date: ${label}`}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '12px',
                      boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <Line
                    type="monotone"
                    dataKey="upper_bound"
                    name="Upper Bound (+12%)"
                    stroke="#f59e0b"
                    strokeWidth={1.75}
                    strokeDasharray="5 5"
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="lower_bound"
                    name="Lower Bound (-12%)"
                    stroke="#94a3b8"
                    strokeWidth={1.75}
                    strokeDasharray="5 5"
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="forecast_baseline"
                    name="3-Day Moving Avg"
                    stroke="#0f172a"
                    strokeWidth={2.5}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="actual_demand"
                    name="Actual Demand"
                    stroke="#f97316"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: '#f97316', strokeWidth: 0 }}
                    activeDot={{ r: 5.5, fill: '#ea580c' }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <span className="font-bold">Illustrative Baseline: </span>
                <span>{data.model_note ?? DEFAULT_MODEL_NOTE}</span>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Model Card &amp; Evaluation
                  </h3>
                  <p className="text-xs text-slate-500">
                    {data.model_evaluation.split_description}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <Award className="h-3.5 w-3.5" />
                Winner: {data.model_evaluation.baseline_winner}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Data Source
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {data.source_type}
                </p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Evaluation Split
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {data.model_evaluation.split_description}
                </p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Naive Last-Day MAE
                </p>
                <p className="mt-1 text-lg font-extrabold text-slate-900">
                  {data.model_evaluation.naive_last_day_mae.toFixed(2)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  3-Day Moving Avg MAE
                </p>
                <p className="mt-1 text-lg font-extrabold text-orange-600">
                  {data.model_evaluation.moving_avg_3d_mae.toFixed(2)}
                </p>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
