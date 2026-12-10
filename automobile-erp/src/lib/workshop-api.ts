import { getStoredAuthSession } from '@/lib/auth-api'
import type {
  WorkshopBayFormValues,
  WorkshopBayItem,
  WorkshopTechnicianFormValues,
  WorkshopTechnicianItem,
} from '@/types/workshop'

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
).replace(/\/+$/, '')

interface ApiResponse<T> {
  success: boolean
  message?: string
  data?: T
}

function getHeaders(tokenOverride?: string): Record<string, string> {
  const token = tokenOverride || getStoredAuthSession()?.token || ''
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

async function requestWorkshop<T>(
  path: string,
  options: RequestInit = {},
  tokenOverride?: string,
): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        ...getHeaders(tokenOverride),
        ...(options.headers || {}),
      },
    })
  } catch {
    throw new Error(
      'Unable to reach Workshop API. Ensure the backend server is running.',
    )
  }

  let payload: ApiResponse<T> | null
  try {
    payload = (await response.json()) as ApiResponse<T>
  } catch {
    payload = null
  }

  if (!response.ok || !payload?.success || payload.data === undefined) {
    if (response.status === 404) {
      throw new Error(
        'Workshop API endpoint not found (404). Please ensure the backend server has been restarted with the latest routes.',
      )
    }
    throw new Error(
      payload?.message || `Workshop request failed (${response.status}).`,
    )
  }

  return payload.data
}

export async function fetchWorkshopOverviewApi(token?: string): Promise<{
  bays: WorkshopBayItem[]
  technicians: WorkshopTechnicianItem[]
}> {
  return requestWorkshop<{
    bays: WorkshopBayItem[]
    technicians: WorkshopTechnicianItem[]
  }>('/api/workshop', { method: 'GET' }, token)
}

export async function createWorkshopBayApi(
  values: WorkshopBayFormValues,
  token?: string,
): Promise<WorkshopBayItem> {
  const data = await requestWorkshop<{ bay: WorkshopBayItem }>(
    '/api/workshop/bays',
    {
      method: 'POST',
      body: JSON.stringify(values),
    },
    token,
  )
  return data.bay
}

export async function updateWorkshopBayApi(
  id: string,
  values: WorkshopBayFormValues,
  token?: string,
): Promise<WorkshopBayItem> {
  const data = await requestWorkshop<{ bay: WorkshopBayItem }>(
    `/api/workshop/bays/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(values),
    },
    token,
  )
  return data.bay
}

export async function deleteWorkshopBayApi(
  id: string,
  token?: string,
): Promise<void> {
  await requestWorkshop<{ id: string }>(
    `/api/workshop/bays/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    token,
  )
}

export async function createWorkshopTechnicianApi(
  values: WorkshopTechnicianFormValues,
  token?: string,
): Promise<WorkshopTechnicianItem> {
  const data = await requestWorkshop<{ technician: WorkshopTechnicianItem }>(
    '/api/workshop/technicians',
    {
      method: 'POST',
      body: JSON.stringify(values),
    },
    token,
  )
  return data.technician
}

export async function updateWorkshopTechnicianApi(
  id: string,
  values: WorkshopTechnicianFormValues,
  token?: string,
): Promise<WorkshopTechnicianItem> {
  const data = await requestWorkshop<{ technician: WorkshopTechnicianItem }>(
    `/api/workshop/technicians/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(values),
    },
    token,
  )
  return data.technician
}

export async function deleteWorkshopTechnicianApi(
  id: string,
  token?: string,
): Promise<void> {
  await requestWorkshop<{ id: string }>(
    `/api/workshop/technicians/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    token,
  )
}
