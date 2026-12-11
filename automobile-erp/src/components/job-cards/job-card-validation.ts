import type { JobCardFormValues, JobCardTaskItem } from '@/types/job-cards'

export type JobCardFieldKey =
  | 'jobCardNumber'
  | 'checkInDate'
  | 'promisedDeliveryDate'
  | 'customerName'
  | 'customerPhone'
  | 'customerEmail'
  | 'branchName'
  | 'vehicleRegNo'
  | 'vehicleModel'
  | 'odometerKm'
  | 'complaints'

export type JobCardFormErrors = Partial<Record<JobCardFieldKey, string>> & {
  tasks?: Record<string, string>
  submit?: string
}

const JOB_CARD_NUMBER_REGEX = /^[A-Z0-9-]{4,24}$/
const REG_NO_REGEX = /^[A-Z0-9-\s]{5,20}$/

export function normalizePhoneDigits(value: string): string {
  return value.replace(/\D/g, '')
}

export function validateJobCardField(
  field: JobCardFieldKey,
  value: string,
  values: Pick<JobCardFormValues, 'checkInDate'>,
): string | undefined {
  const trimmed = value.trim()

  switch (field) {
    case 'jobCardNumber': {
      const upper = trimmed.toUpperCase()
      if (!upper) return 'Job card number is required.'
      if (!JOB_CARD_NUMBER_REGEX.test(upper)) {
        return 'Use 4–24 uppercase letters, numbers, or hyphens (e.g. JC-26-1001).'
      }
      return undefined
    }

    case 'checkInDate':
      if (!trimmed) return 'Check-in date is required.'
      return undefined

    case 'promisedDeliveryDate':
      if (!trimmed) return undefined
      if (values.checkInDate && trimmed < values.checkInDate) {
        return 'Promised delivery cannot be earlier than check-in date.'
      }
      return undefined

    case 'customerName':
      if (!trimmed) return 'Customer name is required.'
      if (trimmed.length < 2) {
        return 'Customer name must be at least 2 characters.'
      }
      return undefined

    case 'customerPhone': {
      const digits = normalizePhoneDigits(trimmed)
      if (!digits) return 'Customer phone number is required.'
      if (digits.length < 10 || digits.length > 15) {
        return 'Enter a valid 10 to 15 digit phone number.'
      }
      return undefined
    }

    case 'customerEmail':
      if (!trimmed) return undefined
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        return 'Enter a valid owner email address.'
      }
      return undefined

    case 'branchName':
      if (!trimmed) return 'Service center / branch is required.'
      if (trimmed.length < 2) return 'Enter a valid branch name.'
      return undefined

    case 'vehicleRegNo': {
      const upper = trimmed.toUpperCase()
      if (!upper) return 'Vehicle registration number is required.'
      if (!REG_NO_REGEX.test(upper)) {
        return 'Enter a valid registration number (e.g. MH-12-AB-1234).'
      }
      return undefined
    }

    case 'vehicleModel':
      if (!trimmed) return 'Vehicle make & model is required.'
      if (trimmed.length < 2) {
        return 'Vehicle model must be at least 2 characters.'
      }
      return undefined

    case 'odometerKm': {
      if (!trimmed) return undefined
      const numeric = Number(trimmed)
      if (!Number.isFinite(numeric) || numeric < 0 || !Number.isInteger(numeric)) {
        return 'Odometer must be a whole non-negative number.'
      }
      if (numeric > 2_000_000) {
        return 'Odometer reading cannot exceed 2,000,000 km.'
      }
      return undefined
    }

    case 'complaints':
      if (!trimmed) return 'Customer complaints or service request is required.'
      if (trimmed.length < 5) {
        return 'Enter at least 5 characters describing the issue or service.'
      }
      return undefined
  }
}

export function validateJobCardTaskRow(task: JobCardTaskItem): string | undefined {
  const hasTitle = Boolean(task.title.trim())
  const hasCostOrPart = Number(task.unitCost) > 0 || Boolean(task.partId)

  if (!hasTitle && hasCostOrPart) {
    return 'Enter a task title for this line item or remove the row.'
  }
  if (hasTitle && task.title.trim().length < 2) {
    return 'Task description must be at least 2 characters.'
  }
  if (hasTitle && (!Number.isFinite(task.quantity) || task.quantity < 1)) {
    return 'Quantity must be at least 1.'
  }
  if (hasTitle && (!Number.isFinite(task.unitCost) || task.unitCost < 0)) {
    return 'Unit cost cannot be negative.'
  }
  return undefined
}

export function validateJobCardForm(
  values: JobCardFormValues,
): JobCardFormErrors {
  const errors: JobCardFormErrors = {}

  const fields: Array<{ key: JobCardFieldKey; value: string }> = [
    { key: 'jobCardNumber', value: values.jobCardNumber },
    { key: 'checkInDate', value: values.checkInDate },
    { key: 'promisedDeliveryDate', value: values.promisedDeliveryDate },
    { key: 'customerName', value: values.customerName },
    { key: 'customerPhone', value: values.customerPhone },
    { key: 'customerEmail', value: values.customerEmail },
    { key: 'branchName', value: values.branchName },
    { key: 'vehicleRegNo', value: values.vehicleRegNo },
    { key: 'vehicleModel', value: values.vehicleModel },
    { key: 'odometerKm', value: values.odometerKm },
    { key: 'complaints', value: values.complaints },
  ]

  for (const item of fields) {
    const err = validateJobCardField(item.key, item.value, values)
    if (err) {
      errors[item.key] = err
    }
  }

  const taskErrors: Record<string, string> = {}
  for (const task of values.tasks) {
    const err = validateJobCardTaskRow(task)
    if (err) {
      taskErrors[task.id] = err
    }
  }
  if (Object.keys(taskErrors).length > 0) {
    errors.tasks = taskErrors
  }

  return errors
}

export function hasJobCardErrors(errors: JobCardFormErrors): boolean {
  return (
    Boolean(errors.jobCardNumber) ||
    Boolean(errors.checkInDate) ||
    Boolean(errors.promisedDeliveryDate) ||
    Boolean(errors.customerName) ||
    Boolean(errors.customerPhone) ||
    Boolean(errors.customerEmail) ||
    Boolean(errors.branchName) ||
    Boolean(errors.vehicleRegNo) ||
    Boolean(errors.vehicleModel) ||
    Boolean(errors.odometerKm) ||
    Boolean(errors.complaints) ||
    Boolean(errors.tasks && Object.keys(errors.tasks).length > 0)
  )
}
