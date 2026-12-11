import { requestErpApi } from '@/lib/api-client'
import { withListQuery } from '@/lib/list-query'
import type {
  SparePartFormValues,
  SparePartRecord,
  StockAdjustmentValues,
  StockTransferRecord,
  StockTransferValues,
  TransferManagerDecision,
  TransferStatus,
} from '@/types/spare-parts'

export async function fetchPartsApi(
  tokenOverride?: string,
  query?: string,
): Promise<SparePartRecord[]> {
  const data = await requestErpApi<{ parts: SparePartRecord[] }>(
    withListQuery('/api/inventory/parts', query),
    { method: 'GET' },
    tokenOverride,
    'Failed to load spare parts',
  )
  return data.parts
}

export async function createPartApi(
  values: SparePartFormValues,
  tokenOverride?: string,
): Promise<SparePartRecord> {
  const data = await requestErpApi<{ part: SparePartRecord }>(
    '/api/inventory/parts',
    {
      method: 'POST',
      body: JSON.stringify(values),
    },
    tokenOverride,
    'Failed to create spare part',
  )
  return data.part
}

export async function adjustPartApi(
  id: string,
  values: StockAdjustmentValues,
  tokenOverride?: string,
): Promise<SparePartRecord> {
  const data = await requestErpApi<{ part: SparePartRecord }>(
    `/api/inventory/parts/${encodeURIComponent(id)}/adjust`,
    {
      method: 'PATCH',
      body: JSON.stringify(values),
    },
    tokenOverride,
    'Failed to adjust stock',
  )
  return data.part
}

export async function fetchTransfersApi(
  tokenOverride?: string,
  query?: string,
): Promise<StockTransferRecord[]> {
  const data = await requestErpApi<{ transfers: StockTransferRecord[] }>(
    withListQuery('/api/inventory/stock-transfers', query),
    { method: 'GET' },
    tokenOverride,
    'Failed to load stock transfers',
  )
  return data.transfers
}

export async function createTransferApi(
  values: StockTransferValues,
  tokenOverride?: string,
): Promise<{ transfer: StockTransferRecord; part?: SparePartRecord }> {
  return requestErpApi<{ transfer: StockTransferRecord; part?: SparePartRecord }>(
    '/api/inventory/stock-transfers',
    {
      method: 'POST',
      body: JSON.stringify(values),
    },
    tokenOverride,
    'Failed to create stock transfer',
  )
}

export async function updateTransferStatusApi(
  id: string,
  status: TransferStatus,
  tokenOverride?: string,
): Promise<StockTransferRecord> {
  const data = await requestErpApi<{ transfer: StockTransferRecord }>(
    `/api/inventory/stock-transfers/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
    tokenOverride,
    'Failed to update transfer status',
  )
  return data.transfer
}

export async function respondTransferApi(
  id: string,
  decision: Exclude<TransferManagerDecision, 'Pending'>,
  actorName: string,
  note?: string,
  tokenOverride?: string,
): Promise<{ transfer: StockTransferRecord; part?: SparePartRecord }> {
  return requestErpApi<{ transfer: StockTransferRecord; part?: SparePartRecord }>(
    `/api/inventory/stock-transfers/${encodeURIComponent(id)}/respond`,
    {
      method: 'PATCH',
      body: JSON.stringify({ decision, actorName, note: note ?? '' }),
    },
    tokenOverride,
    'Failed to respond to stock transfer',
  )
}
