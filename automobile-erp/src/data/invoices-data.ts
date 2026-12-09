import type { InvoiceLineItem, InvoiceRecord } from '@/types/invoices'

export const SERVICE_PRESETS: Array<{
  name: string
  unitPrice: number
  gstPct: number
}> = [
  { name: 'Periodic Maintenance Service', unitPrice: 0, gstPct: 18 },
  { name: 'Synthetic Engine Oil & Filter Change', unitPrice: 0, gstPct: 18 },
  { name: 'Brake Pad Replacement', unitPrice: 0, gstPct: 28 },
  { name: 'Wheel Alignment & Balancing', unitPrice: 0, gstPct: 18 },
  { name: 'AC Cooling Inspection & Gas Refill', unitPrice: 0, gstPct: 18 },
  { name: 'EV Thermal Coolant Service', unitPrice: 0, gstPct: 18 },
  { name: 'OBD Diagnostics & Sensor Calibration', unitPrice: 0, gstPct: 18 },
]

export function calculateLineItemTotals(item: InvoiceLineItem) {
  const gross = item.quantity * item.unitPrice
  const discountAmount = (gross * item.discountPct) / 100
  const taxable = Math.max(0, gross - discountAmount)
  const gstAmount = (taxable * item.gstPct) / 100
  const total = taxable + gstAmount
  return { gross, discountAmount, taxable, gstAmount, total }
}

export function calculateInvoiceSummary(items: InvoiceLineItem[]) {
  return items.reduce(
    (acc, item) => {
      const line = calculateLineItemTotals(item)
      return {
        subtotal: acc.subtotal + line.gross,
        discountAmount: acc.discountAmount + line.discountAmount,
        taxableAmount: acc.taxableAmount + line.taxable,
        gstAmount: acc.gstAmount + line.gstAmount,
        totalAmount: acc.totalAmount + line.total,
      }
    },
    {
      subtotal: 0,
      discountAmount: 0,
      taxableAmount: 0,
      gstAmount: 0,
      totalAmount: 0,
    },
  )
}

export const INITIAL_INVOICES: InvoiceRecord[] = []
