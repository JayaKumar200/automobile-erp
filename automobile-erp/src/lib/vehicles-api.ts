import { requestErpApi } from '@/lib/api-client'
import { withListQuery } from '@/lib/list-query'
import type { VehicleRecord } from '@/types/vehicles'

export async function fetchVehiclesApi(
  tokenOverride?: string,
  query?: string,
): Promise<VehicleRecord[]> {
  const data = await requestErpApi<{ vehicles: VehicleRecord[] }>(
    withListQuery('/api/vehicles', query),
    { method: 'GET' },
    tokenOverride,
    'Failed to load vehicles',
  )
  return data.vehicles
}

export async function createVehicleApi(
  vehicle: Omit<VehicleRecord, 'id'>,
  tokenOverride?: string,
): Promise<VehicleRecord> {
  const data = await requestErpApi<{ vehicle: VehicleRecord }>(
    '/api/vehicles',
    {
      method: 'POST',
      body: JSON.stringify(vehicle),
    },
    tokenOverride,
    'Failed to register vehicle',
  )
  return data.vehicle
}

export async function updateVehicleApi(
  id: string,
  updates: Partial<VehicleRecord>,
  tokenOverride?: string,
): Promise<VehicleRecord> {
  const data = await requestErpApi<{ vehicle: VehicleRecord }>(
    `/api/vehicles/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(updates),
    },
    tokenOverride,
    'Failed to update vehicle',
  )
  return data.vehicle
}

export async function deleteVehicleApi(
  id: string,
  tokenOverride?: string,
): Promise<void> {
  await requestErpApi<{ id: string }>(
    `/api/vehicles/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    tokenOverride,
    'Failed to delete vehicle',
  )
}
