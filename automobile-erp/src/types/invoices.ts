export type InvoiceType =
  | 'Service Invoice'
  | 'Spare Parts Sale'
  | 'Vehicle Sale'
  | 'AMC / Insurance'

export type InvoicePaymentStatus = 'Paid' | 'Partial' | 'Pending' | 'Draft'

export type PaymentMethod =
  | 'UPI'
  | 'Card'
  | 'Bank Transfer'
  | 'Cash'
  | 'Cheque'

export interface InvoiceLineItem {
  id: string
  serviceName: string
  quantity: number
  unitPrice: number
  discountPct: number
  gstPct: number
}

export interface InvoiceRecord {
  id: string
  invoiceNumber: string
  sourceRef?: string
  invoiceType: InvoiceType
  invoiceDate: string
  branchName: string
  customerId: string
  customerName: string
  customerEmail: string
  customerGstin: string
  billingAddress: string
  vehicleNumber: string
  vehicleBrand: string
  vehicleModel: string
  items: InvoiceLineItem[]
  subtotal: number
  discountAmount: number
  gstAmount: number
  totalAmount: number
  paymentStatus: InvoicePaymentStatus
  paymentMethod: PaymentMethod
  paidAmount: number
}
