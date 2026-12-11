import { getStoredAuthSession } from '@/lib/auth-api'
import { withListQuery } from '@/lib/list-query'
import { API_BASE_URL } from '@/lib/utils'
import type {
  VehicleSaleFormValues,
  VehicleSaleItem,
  VehicleSaleStage,
} from '@/types/vehicle-sales'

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

async function requestSales<T>(
  path: string,
  options: RequestInit = {},
  tokenOverride?: string,
): Promise<{ data: T; message?: string }> {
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
      'Unable to reach Vehicle Sales API. Ensure the backend server is running.',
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
        'Vehicle Sales API endpoint not found (404). Please ensure the backend server has been restarted.',
      )
    }
    throw new Error(
      payload?.message || `Vehicle sales request failed (${response.status}).`,
    )
  }

  return { data: payload.data, message: payload.message }
}

function serializePayload(values: VehicleSaleFormValues) {
  return {
    dealNumber: values.dealNumber.trim().toUpperCase(),
    saleDate: values.saleDate,
    expectedDeliveryDate: values.expectedDeliveryDate,
    branchName: values.branchName.trim(),
    salesExecutive: values.salesExecutive.trim(),
    customerId: values.customerId,
    customerName: values.customerName.trim(),
    customerPhone: values.customerPhone.trim(),
    customerEmail: values.customerEmail.trim(),
    vehicleMake: values.vehicleMake.trim(),
    vehicleModel: values.vehicleModel.trim(),
    variant: values.variant.trim(),
    color: values.color.trim(),
    fuelType: values.fuelType,
    transmission: values.transmission,
    vin: values.vin.trim().toUpperCase(),
    engineNumber: values.engineNumber.trim().toUpperCase(),
    exShowroomPrice: Math.max(0, Number(values.exShowroomPrice) || 0),
    rtoAndRoadTax: Math.max(0, Number(values.rtoAndRoadTax) || 0),
    insuranceAmount: Math.max(0, Number(values.insuranceAmount) || 0),
    accessoriesAmount: Math.max(0, Number(values.accessoriesAmount) || 0),
    discountAmount: Math.max(0, Number(values.discountAmount) || 0),
    bookingAmountPaid: Math.max(0, Number(values.bookingAmountPaid) || 0),
    financeType: values.financeType,
    financierName: values.financierName.trim(),
    saleStage: values.saleStage,
    paymentStatus: values.paymentStatus,
    pdiCompleted: Boolean(values.pdiCompleted),
    rtoRegistered: Boolean(values.rtoRegistered),
    notes: values.notes.trim(),
  }
}

export async function fetchVehicleSalesApi(
  token?: string,
  query?: string,
): Promise<VehicleSaleItem[]> {
  const { data } = await requestSales<{ vehicleSales: VehicleSaleItem[] }>(
    withListQuery('/api/vehicle-sales', `limit=100${query ? `&${query}` : ''}`),
    { method: 'GET' },
    token,
  )
  return data.vehicleSales
}

export async function fetchNextDealNumberApi(
  token?: string,
): Promise<string> {
  const { data } = await requestSales<{ dealNumber: string }>(
    '/api/vehicle-sales/next-number',
    { method: 'GET' },
    token,
  )
  return data.dealNumber
}

export async function createVehicleSaleApi(
  values: VehicleSaleFormValues,
  token?: string,
): Promise<VehicleSaleItem> {
  const { data } = await requestSales<{ vehicleSale: VehicleSaleItem }>(
    '/api/vehicle-sales',
    {
      method: 'POST',
      body: JSON.stringify(serializePayload(values)),
    },
    token,
  )
  return data.vehicleSale
}

export async function updateVehicleSaleApi(
  id: string,
  values: VehicleSaleFormValues,
  token?: string,
): Promise<VehicleSaleItem> {
  const { data } = await requestSales<{ vehicleSale: VehicleSaleItem }>(
    `/api/vehicle-sales/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(serializePayload(values)),
    },
    token,
  )
  return data.vehicleSale
}

export async function updateVehicleSaleStageApi(
  id: string,
  saleStage: VehicleSaleStage,
  token?: string,
): Promise<VehicleSaleItem> {
  const { data } = await requestSales<{ vehicleSale: VehicleSaleItem }>(
    `/api/vehicle-sales/${encodeURIComponent(id)}/stage`,
    {
      method: 'PATCH',
      body: JSON.stringify({ saleStage }),
    },
    token,
  )
  return data.vehicleSale
}

export async function deleteVehicleSaleApi(
  id: string,
  token?: string,
): Promise<void> {
  await requestSales<{ id: string }>(
    `/api/vehicle-sales/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    token,
  )
}
