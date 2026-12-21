import axios from 'axios'
import type {
  DemandAnalyticsResponse,
  MealIntentCreatePayload,
  MealIntentMatchesResponse,
  RecommendationPayload,
  RecommendationsResponse,
} from './types'

const apiClient = axios.create({
  baseURL: 'http://127.0.0.1:8000',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

export async function fetchRecommendations(
  payload: RecommendationPayload,
): Promise<RecommendationsResponse> {
  const { data } = await apiClient.post<RecommendationsResponse>(
    '/api/v1/recommendations',
    payload,
  )
  return data
}

export async function createMealIntent(
  payload: MealIntentCreatePayload,
): Promise<{ intent: unknown; message: string; data_mode: string }> {
  const { data } = await apiClient.post('/api/v1/meal-intents', payload)
  return data
}

export async function fetchMealIntentMatches(params?: {
  campus_zone?: string
  cuisine?: string
  time_window?: string
}): Promise<MealIntentMatchesResponse> {
  const cleanParams: Record<string, string> = {}
  if (params?.campus_zone) cleanParams.campus_zone = params.campus_zone
  if (params?.cuisine) cleanParams.cuisine = params.cuisine
  if (params?.time_window) cleanParams.time_window = params.time_window

  const { data } = await apiClient.get<MealIntentMatchesResponse>(
    '/api/v1/meal-intents/matches',
    { params: cleanParams },
  )
  return data
}

export async function fetchDemandAnalytics(): Promise<DemandAnalyticsResponse> {
  const { data } = await apiClient.get<DemandAnalyticsResponse>(
    '/api/v1/analytics/demand',
  )
  return data
}
