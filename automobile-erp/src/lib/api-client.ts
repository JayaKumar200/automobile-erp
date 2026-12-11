import { getStoredAuthSession } from '@/lib/auth-api'
import { API_BASE_URL } from '@/lib/utils'

interface ApiResponse<T> {
  success: boolean
  message?: string
  data?: T
}

export async function requestErpApi<T>(
  path: string,
  options: RequestInit = {},
  tokenOverride?: string,
  fallbackError = 'API request failed.',
): Promise<T> {
  const token = tokenOverride || getStoredAuthSession()?.token || ''
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    })
  } catch {
    throw new Error('Unable to reach backend API. Ensure the server is running.')
  }

  let payload: ApiResponse<T> | null
  try {
    payload = (await response.json()) as ApiResponse<T>
  } catch {
    payload = null
  }

  if (!response.ok || !payload?.success || payload.data === undefined) {
    throw new Error(
      payload?.message || `${fallbackError} (${response.status}).`,
    )
  }

  return payload.data
}
