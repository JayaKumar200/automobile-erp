import { getStoredAuthSession } from '@/lib/auth-api'
import { withListQuery } from '@/lib/list-query'
import { API_BASE_URL } from '@/lib/utils'
import type {
  CreateStockRequestValues,
  StockRequestRecord,
} from '@/types/spare-parts'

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

async function requestStockApi<T>(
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
    throw new Error('Unable to reach Stock Requests API.')
  }

  let payload: ApiResponse<T> | null
  try {
    payload = (await response.json()) as ApiResponse<T>
  } catch {
    payload = null
  }

  if (!response.ok || !payload?.success || payload.data === undefined) {
    throw new Error(
      payload?.message ||
        `Stock request failed (${response.status}).`,
    )
  }

  return payload.data
}

export async function fetchStockRequestsApi(
  token?: string,
  query?: string,
): Promise<StockRequestRecord[]> {
  const data = await requestStockApi<{ stockRequests: StockRequestRecord[] }>(
    withListQuery('/api/stock-requests', query),
    { method: 'GET' },
    token,
  )
  return data.stockRequests
}

export async function createStockRequestApi(
  values: CreateStockRequestValues,
  token?: string,
): Promise<StockRequestRecord> {
  const data = await requestStockApi<{ stockRequest: StockRequestRecord }>(
    '/api/stock-requests',
    {
      method: 'POST',
      body: JSON.stringify({
        partId: values.partId,
        partName: values.partName.trim(),
        barcode: values.barcode.trim(),
        requestedQty: Math.max(1, Number(values.requestedQty) || 1),
        targetBranch: values.targetBranch.trim(),
        priority: values.priority,
        reason: values.reason.trim(),
        requestedBy: values.requestedBy.trim(),
      }),
    },
    token,
  )
  return data.stockRequest
}

export async function approveStockRequestApi(
  id: string,
  actorName: string,
  token?: string,
): Promise<StockRequestRecord> {
  const data = await requestStockApi<{ stockRequest: StockRequestRecord }>(
    `/api/stock-requests/${encodeURIComponent(id)}/approve`,
    { method: 'PATCH', body: JSON.stringify({ actorName }) },
    token,
  )
  return data.stockRequest
}

export async function rejectStockRequestApi(
  id: string,
  actorName: string,
  note?: string,
  token?: string,
): Promise<StockRequestRecord> {
  const data = await requestStockApi<{ stockRequest: StockRequestRecord }>(
    `/api/stock-requests/${encodeURIComponent(id)}/reject`,
    { method: 'PATCH', body: JSON.stringify({ actorName, note: note ?? '' }) },
    token,
  )
  return data.stockRequest
}

export async function markTransferredStockRequestApi(
  id: string,
  actorName: string,
  token?: string,
): Promise<StockRequestRecord> {
  const data = await requestStockApi<{ stockRequest: StockRequestRecord }>(
    `/api/stock-requests/${encodeURIComponent(id)}/transfer`,
    { method: 'PATCH', body: JSON.stringify({ actorName }) },
    token,
  )
  return data.stockRequest
}

export async function confirmIncomingStockApi(
  id: string,
  actorName: string,
  note?: string,
  token?: string,
): Promise<StockRequestRecord> {
  const data = await requestStockApi<{ stockRequest: StockRequestRecord }>(
    `/api/stock-requests/${encodeURIComponent(id)}/confirm`,
    { method: 'PATCH', body: JSON.stringify({ actorName, note: note ?? '' }) },
    token,
  )
  return data.stockRequest
}

export async function cancelIncomingStockApi(
  id: string,
  actorName: string,
  note?: string,
  token?: string,
): Promise<StockRequestRecord> {
  const data = await requestStockApi<{ stockRequest: StockRequestRecord }>(
    `/api/stock-requests/${encodeURIComponent(id)}/cancel`,
    { method: 'PATCH', body: JSON.stringify({ actorName, note: note ?? '' }) },
    token,
  )
  return data.stockRequest
}
