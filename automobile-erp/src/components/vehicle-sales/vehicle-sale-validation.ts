import type { VehicleSaleFormValues } from '@/types/vehicle-sales'

export type VehicleSaleFieldKey =
  | 'dealNumber'
  | 'saleDate'
  | 'expectedDeliveryDate'
  | 'branchName'
  | 'customerName'
  | 'customerPhone'
  | 'customerEmail'
  | 'vehicleMake'
  | 'vehicleModel'
  | 'exShowroomPrice'
  | 'discountAmount'
  | 'bookingAmountPaid'

export type VehicleSaleFormErrors = Partial<
  Record<VehicleSaleFieldKey, string>
> & {
  submit?: string
}

const DEAL_NUMBER_REGEX = /^[A-Z0-9-]{4,24}$/
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function computeSalePricing(values: Pick<
  VehicleSaleFormValues,
  | 'exShowroomPrice'
  | 'rtoAndRoadTax'
  | 'insuranceAmount'
  | 'accessoriesAmount'
  | 'discountAmount'
  | 'bookingAmountPaid'
>) {
  const exShowroom = Math.max(0, Number(values.exShowroomPrice) || 0)
  const rto = Math.max(0, Number(values.rtoAndRoadTax) || 0)
  const insurance = Math.max(0, Number(values.insuranceAmount) || 0)
  const accessories = Math.max(0, Number(values.accessoriesAmount) || 0)
  const discount = Math.max(0, Number(values.discountAmount) || 0)
  const paid = Math.max(0, Number(values.bookingAmountPaid) || 0)

  const gross = exShowroom + rto + insurance + accessories
  const onRoadPrice = Math.max(0, gross - discount)
  const balanceDue = Math.max(0, onRoadPrice - paid)

  return {
    exShowroom,
    rto,
    insurance,
    accessories,
    discount,
    gross,
    onRoadPrice,
    paid,
    balanceDue,
  }
}

export function validateVehicleSaleField(
  field: VehicleSaleFieldKey,
  value: string,
  values: VehicleSaleFormValues,
): string | undefined {
  const trimmed = value.trim()

  switch (field) {
    case 'dealNumber': {
      const upper = trimmed.toUpperCase()
      if (!upper) return 'Deal number is required.'
      if (!DEAL_NUMBER_REGEX.test(upper)) {
        return 'Use 4–24 uppercase letters, numbers, or hyphens (e.g. VS-26-1001).'
      }
      return undefined
    }

    case 'saleDate':
      if (!trimmed) return 'Booking / sale date is required.'
      return undefined

    case 'expectedDeliveryDate':
      if (!trimmed) return undefined
      if (values.saleDate && trimmed < values.saleDate) {
        return 'Expected delivery cannot be earlier than booking date.'
      }
      return undefined

    case 'branchName':
      if (!trimmed) return 'Showroom / branch name is required.'
      if (trimmed.length < 2) return 'Enter a valid branch name.'
      return undefined

    case 'customerName':
      if (!trimmed) return 'Customer name is required.'
      if (trimmed.length < 2) {
        return 'Customer name must be at least 2 characters.'
      }
      return undefined

    case 'customerPhone': {
      const digits = trimmed.replace(/\D/g, '')
      if (!digits) return 'Customer phone number is required.'
      if (digits.length < 10 || digits.length > 15) {
        return 'Enter a valid 10 to 15 digit phone number.'
      }
      return undefined
    }

    case 'customerEmail':
      if (!trimmed) return undefined
      if (!EMAIL_REGEX.test(trimmed)) {
        return 'Enter a valid email address.'
      }
      return undefined

    case 'vehicleMake':
      if (!trimmed) return 'Vehicle make / brand is required.'
      return undefined

    case 'vehicleModel':
      if (!trimmed) return 'Vehicle model is required.'
      return undefined

    case 'exShowroomPrice': {
      const num = Number(trimmed)
      if (!trimmed || !Number.isFinite(num) || num <= 0) {
        return 'Enter a valid Ex-Showroom price greater than 0.'
      }
      return undefined
    }

    case 'discountAmount': {
      if (!trimmed) return undefined
      const num = Number(trimmed)
      if (!Number.isFinite(num) || num < 0) {
        return 'Discount cannot be negative.'
      }
      const { gross } = computeSalePricing(values)
      if (gross > 0 && num > gross) {
        return 'Discount cannot exceed gross total.'
      }
      return undefined
    }

    case 'bookingAmountPaid': {
      if (!trimmed) return undefined
      const num = Number(trimmed)
      if (!Number.isFinite(num) || num < 0) {
        return 'Paid amount cannot be negative.'
      }
      return undefined
    }
  }
}

export function validateVehicleSaleForm(
  values: VehicleSaleFormValues,
): VehicleSaleFormErrors {
  const errors: VehicleSaleFormErrors = {}
  const keys: VehicleSaleFieldKey[] = [
    'dealNumber',
    'saleDate',
    'expectedDeliveryDate',
    'branchName',
    'customerName',
    'customerPhone',
    'customerEmail',
    'vehicleMake',
    'vehicleModel',
    'exShowroomPrice',
    'discountAmount',
    'bookingAmountPaid',
  ]

  for (const key of keys) {
    const err = validateVehicleSaleField(key, values[key], values)
    if (err) errors[key] = err
  }

  return errors
}
