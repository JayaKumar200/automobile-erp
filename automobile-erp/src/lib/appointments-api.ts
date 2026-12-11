import { requestErpApi } from '@/lib/api-client'
import { withListQuery } from '@/lib/list-query'
import type {
  AppointmentRecord,
  AppointmentStatus,
  CreateAppointmentValues,
} from '@/types/appointments'
import type { CustomerRecord } from '@/types/crm'

export async function fetchAppointmentsApi(
  tokenOverride?: string,
  query?: string,
): Promise<AppointmentRecord[]> {
  const data = await requestErpApi<{ appointments: AppointmentRecord[] }>(
    withListQuery('/api/appointments', query),
    { method: 'GET' },
    tokenOverride,
    'Failed to load appointments',
  )
  return data.appointments
}

export async function createAppointmentApi(
  values: CreateAppointmentValues,
  tokenOverride?: string,
): Promise<AppointmentRecord> {
  const data = await requestErpApi<{ appointment: AppointmentRecord }>(
    '/api/appointments',
    {
      method: 'POST',
      body: JSON.stringify(values),
    },
    tokenOverride,
    'Failed to book appointment',
  )
  return data.appointment
}

export async function updateAppointmentStatusApi(
  id: string,
  status: AppointmentStatus,
  tokenOverride?: string,
): Promise<{
  appointment: AppointmentRecord
  updatedCustomer?: CustomerRecord
}> {
  return requestErpApi<{
    appointment: AppointmentRecord
    updatedCustomer?: CustomerRecord
  }>(
    `/api/appointments/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
    tokenOverride,
    'Failed to update appointment status',
  )
}

export async function deleteAppointmentApi(
  id: string,
  tokenOverride?: string,
): Promise<void> {
  await requestErpApi<{ id: string }>(
    `/api/appointments/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    tokenOverride,
    'Failed to delete appointment',
  )
}
