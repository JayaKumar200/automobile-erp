import type { CustomerFormValues } from '@/types/crm'

export type CustomerFormErrors = Partial<Record<keyof CustomerFormValues, string>>

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MOBILE_10_REGEX = /^\d{10}$/
const PINCODE_6_REGEX = /^\d{6}$/

export function normalizeDigits(value: string): string {
  return value.replace(/\D/g, '')
}

export function validateCustomerField(
  field: keyof CustomerFormValues,
  value: string,
  values: CustomerFormValues,
): string | undefined {
  const trimmed = value.trim()

  switch (field) {
    case 'name':
      if (!trimmed) return 'Customer name is required.'
      if (trimmed.length < 2) return 'Customer name must be at least 2 characters.'
      return undefined

    case 'status':
      if (!trimmed) return 'Status is required.'
      return undefined

    case 'mobile': {
      const digits = normalizeDigits(trimmed)
      if (!digits) return 'Mobile number is required.'
      if (!MOBILE_10_REGEX.test(digits)) {
        return 'Enter a valid 10-digit mobile number.'
      }
      return undefined
    }

    case 'alternateMobile': {
      if (!trimmed) return undefined
      const digits = normalizeDigits(trimmed)
      if (!MOBILE_10_REGEX.test(digits)) {
        return 'Alternative number must be 10 digits.'
      }
      if (digits === normalizeDigits(values.mobile)) {
        return 'Alternative number must differ from primary mobile.'
      }
      return undefined
    }

    case 'email':
      if (!trimmed) return 'Email address is required.'
      if (!EMAIL_REGEX.test(trimmed)) {
        return 'Enter a valid email address.'
      }
      return undefined

    case 'gender':
      if (!trimmed) return 'Please select a gender.'
      return undefined

    case 'address':
      if (!trimmed) return 'Street address is required.'
      if (trimmed.length < 5) return 'Enter a complete street address (min 5 chars).'
      return undefined

    case 'city':
      if (!trimmed) return 'City is required.'
      if (trimmed.length < 2) return 'Enter a valid city name.'
      return undefined

    case 'country':
      if (!trimmed) return 'Country is required.'
      if (trimmed.length < 2) return 'Enter a valid country name.'
      return undefined

    case 'pincode': {
      const digits = normalizeDigits(trimmed)
      if (!digits) return 'Pincode is required.'
      if (!PINCODE_6_REGEX.test(digits)) {
        return 'Enter a valid 6-digit pincode.'
      }
      return undefined
    }

    case 'billingAddress':
      if (!trimmed) return 'Billing street address is required.'
      if (trimmed.length < 5) {
        return 'Enter a complete billing address (min 5 chars).'
      }
      return undefined

    case 'billingCity':
      if (!trimmed) return 'Billing city is required.'
      if (trimmed.length < 2) return 'Enter a valid billing city.'
      return undefined

    case 'billingCountry':
      if (!trimmed) return 'Billing country is required.'
      if (trimmed.length < 2) return 'Enter a valid billing country.'
      return undefined

    case 'billingPincode': {
      const digits = normalizeDigits(trimmed)
      if (!digits) return 'Billing pincode is required.'
      if (!PINCODE_6_REGEX.test(digits)) {
        return 'Enter a valid 6-digit billing pincode.'
      }
      return undefined
    }
  }
}

export function validateCustomerForm(values: CustomerFormValues): CustomerFormErrors {
  const errors: CustomerFormErrors = {}
  const fields: Array<keyof CustomerFormValues> = [
    'name',
    'status',
    'mobile',
    'alternateMobile',
    'email',
    'gender',
    'address',
    'city',
    'country',
    'pincode',
    'billingAddress',
    'billingCity',
    'billingCountry',
    'billingPincode',
  ]

  for (const field of fields) {
    const error = validateCustomerField(field, values[field] ?? '', values)
    if (error) {
      errors[field] = error
    }
  }

  return errors
}
