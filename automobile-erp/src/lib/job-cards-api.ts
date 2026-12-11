import { getStoredAuthSession } from '@/lib/auth-api'
import { API_BASE_URL } from '@/lib/utils'
import type {
  JobCardFormValues,
  JobCardItem,
  JobCardSummaryStats,
  JobCardWorkflowStatus,
} from '@/types/job-cards'

interface ApiResponse<T> {
  success: boolean
  message?: string
  data?: T
}

function getAuthHeaders(tokenOverride?: string): Record<string, string> {
  const token = tokenOverride || getStoredAuthSession()?.token || ''
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  tokenOverride?: string,
): Promise<{ data: T; message?: string }> {
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        ...getAuthHeaders(tokenOverride),
        ...(options.headers || {}),
      },
    })
  } catch {
    throw new Error(
      'Unable to reach Job Cards API. Ensure the backend server is running.',
    )
  }

  let payload: ApiResponse<T> | null
  try {
    payload = (await response.json()) as ApiResponse<T>
  } catch {
    payload = null
  }

  if (!response.ok || !payload?.success || payload.data === undefined) {
    if (response.status === 404 && !payload?.message) {
      throw new Error(
        'Job Cards API endpoint not found (404). Please ensure the backend server has been restarted with the latest routes.',
      )
    }
    throw new Error(
      payload?.message || `Request failed with status ${response.status}.`,
    )
  }

  return { data: payload.data, message: payload.message }
}

export async function fetchJobCardsApi(
  params?: {
    search?: string
    status?: string
    priority?: string
    branchName?: string
    page?: number
    limit?: number
  },
  token?: string,
): Promise<{
  jobCards: JobCardItem[]
  summary: JobCardSummaryStats
}> {
  const query = new URLSearchParams()
  if (params?.search) query.set('search', params.search)
  if (params?.status && params.status !== 'All') query.set('status', params.status)
  if (params?.priority && params.priority !== 'All') {
    query.set('priority', params.priority)
  }
  if (params?.branchName && params.branchName !== 'All') {
    query.set('branchName', params.branchName)
  }
  if (params?.page) query.set('page', String(params.page))
  query.set('limit', String(params?.limit ?? 100))

  const qs = query.toString()
  const { data } = await requestJson<{
    jobCards: JobCardItem[]
    summary: JobCardSummaryStats
  }>(`/api/job-cards${qs ? `?${qs}` : ''}`, { method: 'GET' }, token)

  return data
}

export async function fetchNextJobCardNumberApi(
  token?: string,
): Promise<string> {
  const { data } = await requestJson<{ jobCardNumber: string }>(
    '/api/job-cards/next-number',
    { method: 'GET' },
    token,
  )
  return data.jobCardNumber
}

function serializePayload(values: JobCardFormValues) {
  return {
    jobCardNumber: values.jobCardNumber.trim().toUpperCase(),
    customerId: values.customerId,
    customerName: values.customerName.trim(),
    customerPhone: values.customerPhone.trim(),
    customerEmail: values.customerEmail.trim().toLowerCase(),
    billingAddress: values.billingAddress.trim(),
    billingCity: values.billingCity.trim(),
    billingCountry: values.billingCountry.trim(),
    billingPincode: values.billingPincode.trim(),
    customerGstin: values.customerGstin.trim().toUpperCase(),
    vehicleId: values.vehicleId,
    vehicleRegNo: values.vehicleRegNo.trim().toUpperCase(),
    vehicleModel: values.vehicleModel.trim(),
    fuelType: values.fuelType,
    odometerKm: Math.max(0, Number(values.odometerKm) || 0),
    fuelLevel: values.fuelLevel,
    branchName: values.branchName.trim(),
    serviceBay: values.serviceBay.trim(),
    assignedTechnician: values.assignedTechnician.trim(),
    serviceAdvisor: values.serviceAdvisor.trim(),
    priority: values.priority,
    status: values.status,
    checkInDate: values.checkInDate,
    promisedDeliveryDate: values.promisedDeliveryDate,
    complaints: values.complaints.trim(),
    advisorNotes: values.advisorNotes.trim(),
    tasks: values.tasks.map((task) => ({
      title: task.title.trim(),
      category: task.category,
      partId: task.partId || '',
      quantity: Math.max(1, Number(task.quantity) || 1),
      unitCost: Math.max(0, Number(task.unitCost) || 0),
      completed: Boolean(task.completed),
    })),
    estimatedCost: values.estimatedCost,
  }
}

export async function createJobCardApi(
  values: JobCardFormValues,
  token?: string,
): Promise<{ jobCard: JobCardItem; message?: string }> {
  const { data, message } = await requestJson<{ jobCard: JobCardItem }>(
    '/api/job-cards',
    {
      method: 'POST',
      body: JSON.stringify(serializePayload(values)),
    },
    token,
  )
  return { jobCard: data.jobCard, message }
}

export async function updateJobCardApi(
  id: string,
  values: JobCardFormValues,
  token?: string,
): Promise<{ jobCard: JobCardItem; message?: string }> {
  const { data, message } = await requestJson<{ jobCard: JobCardItem }>(
    `/api/job-cards/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(serializePayload(values)),
    },
    token,
  )
  return { jobCard: data.jobCard, message }
}

export async function updateJobCardStatusApi(
  id: string,
  status: JobCardWorkflowStatus,
  token?: string,
): Promise<{ jobCard: JobCardItem; message?: string }> {
  const { data, message } = await requestJson<{ jobCard: JobCardItem }>(
    `/api/job-cards/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
    token,
  )
  return { jobCard: data.jobCard, message }
}

export async function deleteJobCardApi(
  id: string,
  token?: string,
): Promise<{ id: string; message?: string }> {
  const { data, message } = await requestJson<{ id: string }>(
    `/api/job-cards/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    token,
  )
  return { id: data.id, message }
}
