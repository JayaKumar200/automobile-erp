export type SparePartCategory =
  | 'Braking System'
  | 'Engine Service'
  | 'Filters & Fluids'
  | 'EV Thermal'
  | 'Suspension'
  | 'Electrical'

export type StockHealthFilter = 'All' | 'Low Stock' | 'Optimal' | 'Overstock'

export type StockRequestStatus = 'Pending' | 'Approved' | 'Rejected' | 'Transferred'

export type IncomingStockStatus =
  | 'Pending Confirmation'
  | 'Confirmed'
  | 'Cancelled'

export interface SparePartRecord {
  id: string
  name: string
  sku: string
  barcode: string
  category: SparePartCategory
  brand: string
  binLocation: string
  availableCount: number
  minCount: number
  maxCount: number
  purchasingPrice: number
  sellingPrice: number
  lastUpdated: string
}

export interface SparePartFormValues {
  name: string
  sku: string
  barcode: string
  category: SparePartCategory
  brand: string
  binLocation: string
  availableCount: string
  minCount: string
  maxCount: string
  purchasingPrice: string
  sellingPrice: string
}

export interface StockAdjustmentValues {
  mode: 'add' | 'deduct'
  quantity: string
  minCount: string
  maxCount: string
  purchasingPrice: string
  sellingPrice: string
  reason: string
}

export interface StockTransferValues {
  requestId: string
  partId: string
  targetManager: string
  targetManagerEmail?: string
  targetBranch: string
  quantity: string
  note: string
}

export interface StockRequestRecord {
  id: string
  requestCode?: string
  requestedBy: string
  targetBranch: string
  partId: string
  partName: string
  barcode: string
  requestedQty: number
  priority: 'Urgent' | 'Standard'
  reason: string
  requestedAt: string
  status: StockRequestStatus
  incomingStatus?: IncomingStockStatus
  approvedBy?: string
  confirmedBy?: string
  actionNote?: string
  actionAt?: string
}

export interface CreateStockRequestValues {
  partId: string
  partName: string
  barcode: string
  requestedQty: string
  targetBranch: string
  priority: 'Urgent' | 'Standard'
  reason: string
  requestedBy: string
}

export type TransferStatus = 'Dispatched' | 'In Transit' | 'Received' | 'Rejected'

export type TransferManagerDecision = 'Pending' | 'Accepted' | 'Rejected'

export interface StockTransferRecord {
  id: string
  transferredAt: string
  partId: string
  partName: string
  barcode: string
  quantity: number
  targetManager: string
  targetManagerEmail?: string
  dispatchedBy?: string
  targetBranch: string
  requestId?: string
  note: string
  status: TransferStatus
  managerDecision?: TransferManagerDecision
  decidedBy?: string
  decidedAt?: string
  decisionNote?: string
}
