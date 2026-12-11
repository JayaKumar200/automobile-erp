import { getStoredAuthSession } from '@/lib/auth-api'
import { withListQuery } from '@/lib/list-query'
import { API_BASE_URL } from '@/lib/utils'
import type { ErpUserFormValues, ErpUserRecord } from '@/types/users'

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

async function requestUsers<T>(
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
    throw new Error('Unable to reach Users API. Ensure backend is running.')
  }

  let payload: ApiResponse<T> | null
  try {
    payload = (await response.json()) as ApiResponse<T>
  } catch {
    payload = null
  }

  if (!response.ok || !payload?.success || payload.data === undefined) {
    throw new Error(
      payload?.message || `Users request failed (${response.status}).`,
    )
  }

  return payload.data
}

export async function fetchUsersApi(
  tokenOverride?: string,
  query?: string,
): Promise<ErpUserRecord[]> {
  const data = await requestUsers<{ users: ErpUserRecord[] }>(
    withListQuery('/api/users', query),
    { method: 'GET' },
    tokenOverride,
  )
  return data.users
}

export async function createUserApi(
  values: ErpUserFormValues,
  tokenOverride?: string,
): Promise<ErpUserRecord> {
  const data = await requestUsers<{ user: ErpUserRecord }>(
    '/api/users',
    {
      method: 'POST',
      body: JSON.stringify(values),
    },
    tokenOverride,
  )
  return data.user
}

export async function updateUserApi(
  id: string,
  values: ErpUserFormValues,
  tokenOverride?: string,
): Promise<ErpUserRecord> {
  const data = await requestUsers<{ user: ErpUserRecord }>(
    `/api/users/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(values),
    },
    tokenOverride,
  )
  return data.user
}

export async function deleteUserApi(
  id: string,
  tokenOverride?: string,
): Promise<void> {
  await requestUsers<{ id: string }>(
    `/api/users/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    tokenOverride,
  )
}

