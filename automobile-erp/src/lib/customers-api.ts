import { requestErpApi } from '@/lib/api-client'
import { withListQuery } from '@/lib/list-query'
import type {
  CustomerFormValues,
  CustomerRecord,
  LeadStatus,
} from '@/types/crm'

export async function fetchCustomersApi(
  tokenOverride?: string,
  query?: string,
): Promise<CustomerRecord[]> {
  const data = await requestErpApi<{ customers: CustomerRecord[] }>(
    withListQuery('/api/customers', query),
    { method: 'GET' },
    tokenOverride,
    'Failed to load customers',
  )
  return data.customers
}

export async function createCustomerApi(
  values: CustomerFormValues,
  tokenOverride?: string,
): Promise<CustomerRecord> {
  const data = await requestErpApi<{ customer: CustomerRecord }>(
    '/api/customers',
    {
      method: 'POST',
      body: JSON.stringify(values),
    },
    tokenOverride,
    'Failed to create customer',
  )
  return data.customer
}

export async function updateCustomerApi(
  id: string,
  values: Partial<CustomerFormValues>,
  tokenOverride?: string,
): Promise<CustomerRecord> {
  const data = await requestErpApi<{ customer: CustomerRecord }>(
    `/api/customers/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(values),
    },
    tokenOverride,
    'Failed to update customer',
  )
  return data.customer
}

export async function updateCustomerLeadStatusApi(
  id: string,
  leadStatus: LeadStatus,
  tokenOverride?: string,
): Promise<CustomerRecord> {
  const data = await requestErpApi<{ customer: CustomerRecord }>(
    `/api/customers/${encodeURIComponent(id)}/lead-status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ leadStatus }),
    },
    tokenOverride,
    'Failed to update lead status',
  )
  return data.customer
}

export async function deleteCustomerApi(
  id: string,
  tokenOverride?: string,
): Promise<void> {
  await requestErpApi<{ id: string }>(
    `/api/customers/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    tokenOverride,
    'Failed to delete customer',
  )
}
