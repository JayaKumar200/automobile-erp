import { getStoredAuthSession } from '@/lib/auth-api'
import { withListQuery } from '@/lib/list-query'
import { API_BASE_URL } from '@/lib/utils'
import type { ErpNotificationItem } from '@/types/notifications'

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

async function requestNotifications<T>(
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
    throw new Error('Unable to reach Notifications API.')
  }

  let payload: ApiResponse<T> | null
  try {
    payload = (await response.json()) as ApiResponse<T>
  } catch {
    payload = null
  }

  if (!response.ok || !payload?.success) {
    throw new Error(
      payload?.message ||
        `Notifications request failed (${response.status}).`,
    )
  }

  return (payload.data ?? {}) as T
}

export async function fetchNotificationsApi(
  token?: string,
  query?: string,
): Promise<{ notifications: ErpNotificationItem[]; unreadCount: number }> {
  return requestNotifications<{
    notifications: ErpNotificationItem[]
    unreadCount: number
  }>(withListQuery('/api/notifications', query), { method: 'GET' }, token)
}

export async function markNotificationReadApi(
  id: string,
  token?: string,
): Promise<ErpNotificationItem> {
  const data = await requestNotifications<{ notification: ErpNotificationItem }>(
    `/api/notifications/${encodeURIComponent(id)}/read`,
    { method: 'PATCH' },
    token,
  )
  return data.notification
}

export async function markAllNotificationsReadApi(
  token?: string,
): Promise<void> {
  await requestNotifications('/api/notifications/read-all', { method: 'PATCH' }, token)
}

export async function deleteNotificationApi(
  id: string,
  token?: string,
): Promise<void> {
  await requestNotifications(
    `/api/notifications/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    token,
  )
}
