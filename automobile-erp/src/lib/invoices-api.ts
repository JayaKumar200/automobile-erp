import { requestErpApi } from '@/lib/api-client'
import { withListQuery } from '@/lib/list-query'
import type { InvoiceRecord } from '@/types/invoices'

export async function fetchInvoicesApi(
  tokenOverride?: string,
  query?: string,
): Promise<InvoiceRecord[]> {
  const data = await requestErpApi<{ invoices: InvoiceRecord[] }>(
    withListQuery('/api/invoices', query),
    { method: 'GET' },
    tokenOverride,
    'Failed to load invoices',
  )
  return data.invoices
}

export async function saveInvoiceApi(
  invoice: InvoiceRecord,
  tokenOverride?: string,
): Promise<InvoiceRecord> {
  const data = await requestErpApi<{ invoice: InvoiceRecord }>(
    '/api/invoices',
    {
      method: 'POST',
      body: JSON.stringify(invoice),
    },
    tokenOverride,
    'Failed to save invoice',
  )
  return data.invoice
}

export async function deleteInvoiceApi(
  id: string,
  tokenOverride?: string,
): Promise<void> {
  await requestErpApi<{ id: string }>(
    `/api/invoices/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    tokenOverride,
    'Failed to delete invoice',
  )
}
