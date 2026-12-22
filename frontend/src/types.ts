export type TabKey = 'matcher' | 'groups'

export type DietaryOption = 'Any' | 'Veg' | 'Non-Veg'

export interface RecommendationPayload {
  max_budget: number
  preferred_cuisines: string[]
  dietary: string | null
  time_slot: string | null
  restaurant_name?: string | null
}

export interface ScoreBreakdown {
  cuisine_score: number
  budget_score: number
  dietary_score: number
  popularity_score: number
}

export interface MealRecommendation {
  id: string | number
  name: string
  restaurant_name: string
  cuisine: string
  price: number
  dietary: 'veg' | 'non-veg'
  time_slots: string[]
  rating: number
  popularity: number
  prep_time: number
  category: string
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

export interface MenuItem {
  id: string | number
  name: string
  restaurant_name: string
  cuisine: string
  price: number
  dietary: 'veg' | 'non-veg'
  time_slots: string[]
  rating: number
  popularity: number
  prep_time: number
  category: string
  is_demo: boolean
}

export interface MenuResponse {
  items: MenuItem[]
  count: number
  restaurants?: string[]
  cuisines?: string[]
  data_mode: string
}

export interface ChatMessage {
  sender: string
  text: string
  time: string
}

export interface MealIntent {
  id: string
  student_alias: string
  location_name: string
  campus_zone: string
  distance_from_restaurant_km: number
  cuisine: string
  dish_name: string | null
  restaurant_name: string
  time_window: string
  custom_budget: number
  budget_band?: string
  max_members: number
  members: string[]
  messages: ChatMessage[]
  created_at: string
}

export interface MealIntentCreatePayload {
  student_alias: string
  location_name: string
  campus_zone?: string
  distance_from_restaurant_km: number
  cuisine: string
  dish_name?: string | null
  restaurant_name?: string | null
  time_window: string
  custom_budget: number
  budget_band?: string
  max_members: number
}

export interface GroupSummaryItem {
  campus_zone: string
  cuisine: string
  time_window: string
  interested_count: number
  student_aliases: string[]
}

export interface CoOrderParticipant {
  student_alias: string
  location_name: string
  distance_from_restaurant_km: number
}

export interface EstimatedDeliverySplit {
  solo_fee: number
  per_person: number
  savings_per_person: number
}

export interface CoOrderMatch {
  primary_intent_id: string
  match_key: string
  cuisine: string
  time_window: string
  restaurant_name: string
  max_members: number
  members: string[]
  participants: CoOrderParticipant[]
  member_count: number
  max_distance_km: number
  estimated_delivery_split: EstimatedDeliverySplit
  note: string
}

export interface SharedCartItem {
  id: string | number
  name: string
  price: number
  dietary: 'veg' | 'non-veg'
  quantity: number
  added_by: string
}

export type PaymentMode = 'split' | 'full' | 'cod'

export interface AvailableSlotCount {
  time_window: string
  count: number
}

export interface MealIntentMatchesResponse {
  intents: MealIntent[]
  group_summary: GroupSummaryItem[]
  co_order_matches: CoOrderMatch[]
  available_slots?: string[]
  available_slot_counts?: AvailableSlotCount[]
  total_intents: number
  data_mode: string
}

export interface CartItem {
  id: string | number
  name: string
  cuisine: string
  price: number
  dietary: 'veg' | 'non-veg'
  prep_time: number
  quantity: number
}
