import { getStoredAuthSession } from '@/lib/auth-api'
import { withListQuery } from '@/lib/list-query'
import { API_BASE_URL } from '@/lib/utils'
import type {
  AttendanceRecordItem,
  CreateLeaveValues,
  LeaveRequestItem,
  MarkAttendanceValues,
  UserAttendanceSummary,
} from '@/types/attendance'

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

async function requestAttendance<T>(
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
    throw new Error('Unable to reach Attendance API.')
  }

  let payload: ApiResponse<T> | null
  try {
    payload = (await response.json()) as ApiResponse<T>
  } catch {
    payload = null
  }

  if (!response.ok || !payload?.success || payload.data === undefined) {
    throw new Error(
      payload?.message || `Attendance request failed (${response.status}).`,
    )
  }

  return payload.data
}

export async function fetchAttendanceOverviewApi(
  month?: string,
  token?: string,
  query?: string,
): Promise<{
  records: AttendanceRecordItem[]
  leaves: LeaveRequestItem[]
  userSummaries: UserAttendanceSummary[]
}> {
  const params = new URLSearchParams(query)
  if (month) params.set('month', month)
  const qs = params.toString()
  return requestAttendance<{
    records: AttendanceRecordItem[]
    leaves: LeaveRequestItem[]
    userSummaries: UserAttendanceSummary[]
  }>(withListQuery('/api/attendance', qs), { method: 'GET' }, token)
}

export async function markAttendanceApi(
  values: MarkAttendanceValues,
  token?: string,
): Promise<AttendanceRecordItem> {
  const data = await requestAttendance<{ record: AttendanceRecordItem }>(
    '/api/attendance/mark',
    {
      method: 'POST',
      body: JSON.stringify(values),
    },
    token,
  )
  return data.record
}

export async function deleteAttendanceRecordApi(
  id: string,
  token?: string,
): Promise<void> {
  await requestAttendance<{ id: string }>(
    `/api/attendance/records/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    token,
  )
}

export async function createLeaveRequestApi(
  values: CreateLeaveValues,
  token?: string,
): Promise<LeaveRequestItem> {
  const data = await requestAttendance<{ leave: LeaveRequestItem }>(
    '/api/attendance/leaves',
    {
      method: 'POST',
      body: JSON.stringify(values),
    },
    token,
  )
  return data.leave
}

export async function approveLeaveRequestApi(
  id: string,
  reviewedBy: string,
  reviewNote?: string,
  token?: string,
): Promise<LeaveRequestItem> {
  const data = await requestAttendance<{ leave: LeaveRequestItem }>(
    `/api/attendance/leaves/${encodeURIComponent(id)}/approve`,
    {
      method: 'PATCH',
      body: JSON.stringify({ reviewedBy, reviewNote: reviewNote ?? '' }),
    },
    token,
  )
  return data.leave
}

export async function rejectLeaveRequestApi(
  id: string,
  reviewedBy: string,
  reviewNote?: string,
  token?: string,
): Promise<LeaveRequestItem> {
  const data = await requestAttendance<{ leave: LeaveRequestItem }>(
    `/api/attendance/leaves/${encodeURIComponent(id)}/reject`,
    {
      method: 'PATCH',
      body: JSON.stringify({ reviewedBy, reviewNote: reviewNote ?? '' }),
    },
    token,
  )
  return data.leave
}
