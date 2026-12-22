export type TabKey = 'matcher' | 'groups' | 'dashboard'

export type DietaryOption = 'Any' | 'Veg' | 'Non-Veg'

export interface RecommendationPayload {
  max_budget: number
  preferred_cuisines: string[]
  dietary: string | null
  time_slot: string | null
}

export interface ScoreBreakdown {
  cuisine_score: number
  budget_score: number
  dietary_score: number
  popularity_score: number
}

export interface MealRecommendation {
  id: string
  name: string
  cuisine: string
  price: number
  dietary: 'veg' | 'non-veg'
  time_slots: string[]
  rating: number
  popularity: number
  prep_time: number
  is_demo: boolean
  match_score: number
  match_percent: number
  explanation: string
  score_breakdown: ScoreBreakdown
}

export interface RecommendationsResponse {
  recommendations: MealRecommendation[]
  count: number
  data_mode: string
}

export interface MealIntent {
  id: string
  student_alias: string
  campus_zone: string
  cuisine: string
  time_window: string
  budget_band: string
  created_at: string
}

export interface MealIntentCreatePayload {
  student_alias: string
  campus_zone: string
  cuisine: string
  time_window: string
  budget_band: string
}

export interface GroupSummaryItem {
  campus_zone: string
  cuisine: string
  time_window: string
  interested_count: number
  student_aliases: string[]
}

export interface MealIntentMatchesResponse {
  intents: MealIntent[]
  group_summary: GroupSummaryItem[]
  total_intents: number
  data_mode: string
}

export interface DemandBySlotItem {
  time_slot: string
  demand_count: number
}

export interface DemandByCuisineItem {
  cuisine: string
  demand_count: number
}

export interface DailyTrendPoint {
  date: string
  actual_demand: number
  forecast_baseline: number
  lower_bound: number
  upper_bound: number
}

export interface ModelEvaluation {
  split_description: string
  naive_last_day_mae: number
  moving_avg_3d_mae: number
  baseline_winner: string
}

export interface DemandAnalyticsResponse {
  demand_by_slot: DemandBySlotItem[]
  demand_by_cuisine: DemandByCuisineItem[]
  daily_trend_and_forecast: DailyTrendPoint[]
  source_type: string
  model_note?: string
  model_evaluation: ModelEvaluation
  actionable_insight: string
}
