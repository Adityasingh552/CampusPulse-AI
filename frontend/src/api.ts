import axios from 'axios'
import type {
  ChatMessage,
  MealIntent,
  MealIntentCreatePayload,
  MealIntentMatchesResponse,
  MenuResponse,
  RecommendationPayload,
  RecommendationsResponse,
} from './types'

export const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

const apiClient = axios.create({
  baseURL: API_BASE,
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
  location_search?: string
  campus_zone?: string
  cuisine?: string
  time_window?: string
}): Promise<MealIntentMatchesResponse> {
  const cleanParams: Record<string, string> = {}
  if (params?.location_search) cleanParams.location_search = params.location_search
  if (params?.campus_zone) cleanParams.campus_zone = params.campus_zone
  if (params?.cuisine) cleanParams.cuisine = params.cuisine
  if (params?.time_window) cleanParams.time_window = params.time_window

  const { data } = await apiClient.get<MealIntentMatchesResponse>(
    '/api/v1/meal-intents/matches',
    { params: cleanParams },
  )
  return data
}

export async function fetchMenu(params?: {
  restaurant_name?: string
  cuisine?: string
}): Promise<MenuResponse> {
  const cleanParams: Record<string, string> = {}
  if (params?.restaurant_name) cleanParams.restaurant_name = params.restaurant_name
  if (params?.cuisine) cleanParams.cuisine = params.cuisine

  const { data } = await apiClient.get<MenuResponse>('/api/v1/menu', {
    params: cleanParams,
  })
  return data
}

export async function joinMealIntent(
  intentId: string,
  studentAlias: string,
): Promise<{ intent: MealIntent; data_mode: string }> {
  const { data } = await apiClient.post<{ intent: MealIntent; data_mode: string }>(
    `/api/v1/meal-intents/${intentId}/join`,
    { student_alias: studentAlias },
  )
  return data
}

export async function sendMealIntentChat(
  intentId: string,
  sender: string,
  text: string,
): Promise<{ messages: ChatMessage[]; intent_id: string; data_mode: string }> {
  const { data } = await apiClient.post<{
    messages: ChatMessage[]
    intent_id: string
    data_mode: string
  }>(`/api/v1/meal-intents/${intentId}/chat`, { sender, text })
  return data
}
