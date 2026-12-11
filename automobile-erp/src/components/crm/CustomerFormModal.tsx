import { useState } from 'react'
import { AlertCircle, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SelectField } from '@/components/ui/select-field'
import { Spinner } from '@/components/ui/spinner'
import {
  normalizeDigits,
  validateCustomerField,
  validateCustomerForm,
  type CustomerFormErrors,
} from '@/components/crm/customer-validation'
import type {
  CustomerFormValues,
  CustomerGender,
  CustomerRecord,
  CustomerStatus,
} from '@/types/crm'

interface CustomerFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Pass an existing customer to prefill for Edit mode; omit/null for Add mode. */
  initialCustomer?: CustomerRecord | null
  onSubmitCustomer: (
    values: CustomerFormValues,
    existingId?: string,
  ) => void | Promise<void>
}

const EMPTY_FORM: CustomerFormValues = {
  name: '',
  status: 'Active',
  mobile: '',
  alternateMobile: '',
  email: '',
  gender: '',
  address: '',
  city: '',
  country: 'India',
  pincode: '',
  billingAddress: '',
  billingCity: '',
  billingCountry: 'India',
  billingPincode: '',
}

function toFormValues(customer?: CustomerRecord | null): CustomerFormValues {
  if (!customer) return { ...EMPTY_FORM }
  return {
    name: customer.name,
    status: customer.status,
    mobile: customer.mobile,
    alternateMobile: customer.alternateMobile,
    email: customer.email,
    gender: customer.gender,
    address: customer.address,
    city: customer.city,
    country: customer.country,
    pincode: customer.pincode,
    billingAddress: customer.billingAddress,
    billingCity: customer.billingCity,
    billingCountry: customer.billingCountry,
    billingPincode: customer.billingPincode,
  }
}

export function CustomerFormModal({
  open,
  onOpenChange,
  initialCustomer,
  onSubmitCustomer,
}: CustomerFormModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open && (
          <CustomerFormBody
            key={initialCustomer?.id ?? 'new-customer'}
            initialCustomer={initialCustomer}
            onClose={() => onOpenChange(false)}
            onSubmitCustomer={onSubmitCustomer}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

interface CustomerFormBodyProps {
  initialCustomer?: CustomerRecord | null
  onClose: () => void
  onSubmitCustomer: (
    values: CustomerFormValues,
    existingId?: string,
  ) => void | Promise<void>
}

function CustomerFormBody({
  initialCustomer,
  onClose,
  onSubmitCustomer,
}: CustomerFormBodyProps) {
  const isEditMode = Boolean(initialCustomer)
  const [values, setValues] = useState<CustomerFormValues>(() =>
    toFormValues(initialCustomer),
  )
  const [touched, setTouched] = useState<
    Partial<Record<keyof CustomerFormValues, boolean>>
  >({})
  const [errors, setErrors] = useState<CustomerFormErrors>({})
  const [submitAttemptError, setSubmitAttemptError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const handleFieldChange = <K extends keyof CustomerFormValues>(
    field: K,
    nextValue: CustomerFormValues[K],
  ) => {
    const nextValues = { ...values, [field]: nextValue }
    setValues(nextValues)
    setSubmitAttemptError('')

    if (touched[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: validateCustomerField(field, String(nextValue), nextValues),
      }))
    }
  }

  const handleFieldBlur = (field: keyof CustomerFormValues) => {
    setTouched((prev) => ({ ...prev, [field]: true }))
    setErrors((prev) => ({
      ...prev,
      [field]: validateCustomerField(field, values[field] ?? '', values),
    }))
  }

  const handleCopyAddressToBilling = () => {
    const nextValues: CustomerFormValues = {
      ...values,
      billingAddress: values.address,
      billingCity: values.city,
      billingCountry: values.country,
      billingPincode: values.pincode,
    }
    setValues(nextValues)
    setSubmitAttemptError('')
    setTouched((prev) => ({
      ...prev,
      billingAddress: true,
      billingCity: true,
      billingCountry: true,
      billingPincode: true,
    }))
    setErrors((prev) => ({
      ...prev,
      billingAddress: validateCustomerField(
        'billingAddress',
        nextValues.billingAddress,
        nextValues,
      ),
      billingCity: validateCustomerField(
        'billingCity',
        nextValues.billingCity,
        nextValues,
      ),
      billingCountry: validateCustomerField(
        'billingCountry',
        nextValues.billingCountry,
        nextValues,
      ),
      billingPincode: validateCustomerField(
        'billingPincode',
        nextValues.billingPincode,
        nextValues,
      ),
    }))
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const formErrors = validateCustomerForm(values)
    setTouched({
      name: true,
      status: true,
      mobile: true,
      alternateMobile: true,
      email: true,
      gender: true,
      address: true,
      city: true,
      country: true,
      pincode: true,
      billingAddress: true,
      billingCity: true,
      billingCountry: true,
      billingPincode: true,
    })
    setErrors(formErrors)

    if (Object.keys(formErrors).length > 0) {
      setSubmitAttemptError(
        'Please complete all mandatory customer and billing address fields before submitting.',
      )
      return
    }

    setSubmitAttemptError('')
    setIsSaving(true)
    const sanitizedValues: CustomerFormValues = {
      name: values.name.trim(),
      status: values.status,
      mobile: normalizeDigits(values.mobile),
      alternateMobile: normalizeDigits(values.alternateMobile),
      email: values.email.trim(),
      gender: values.gender as CustomerGender,
      address: values.address.trim(),
      city: values.city.trim(),
      country: values.country.trim(),
      pincode: normalizeDigits(values.pincode),
      billingAddress: values.billingAddress.trim(),
      billingCity: values.billingCity.trim(),
      billingCountry: values.billingCountry.trim(),
      billingPincode: normalizeDigits(values.billingPincode),
    }

    try {
      await onSubmitCustomer(sanitizedValues, initialCustomer?.id)
      onClose()
    } catch (err) {
      setSubmitAttemptError(
        err instanceof Error ? err.message : 'Failed to save customer.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {isEditMode
            ? `Edit Customer (${initialCustomer?.id})`
            : 'Add New Customer'}
        </DialogTitle>
        <DialogDescription>
          {isEditMode
            ? 'Update customer profile, contact numbers, address, and billing address.'
            : 'Register a customer profile with mandatory contact, address, and billing address details.'}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
        {submitAttemptError && (
          <p
            role="alert"
            className="flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
          >
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>{submitAttemptError}</span>
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Customer Name */}
          <div className="space-y-1.5">
            <Label htmlFor="cust-name">
              Customer Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="cust-name"
              placeholder="e.g. Rohan Kulkarni"
              value={values.name}
              onChange={(e) => handleFieldChange('name', e.target.value)}
              onBlur={() => handleFieldBlur('name')}
              aria-invalid={Boolean(errors.name)}
              disabled={isSaving}
            />
            {errors.name && <FieldError message={errors.name} />}
          </div>

          {/* Status */}
          <div className="space-y-1.5">
            <Label htmlFor="cust-status">
              Status <span className="text-destructive">*</span>
            </Label>
            <SelectField
              id="cust-status"
              value={values.status}
              onChange={(e) =>
                handleFieldChange('status', e.target.value as CustomerStatus)
              }
              onBlur={() => handleFieldBlur('status')}
              aria-invalid={Boolean(errors.status)}
              disabled={isSaving}
            >
              <option value="Active">Active</option>
              <option value="VIP">VIP</option>
              <option value="Inactive">Inactive</option>
            </SelectField>
            {errors.status && <FieldError message={errors.status} />}
          </div>

          {/* Mobile Number */}
          <div className="space-y-1.5">
            <Label htmlFor="cust-mobile">
              Mobile Number <span className="text-destructive">*</span>
            </Label>
            <Input
              id="cust-mobile"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="10-digit mobile number"
              value={values.mobile}
              onChange={(e) =>
                handleFieldChange('mobile', normalizeDigits(e.target.value))
              }
              onBlur={() => handleFieldBlur('mobile')}
              aria-invalid={Boolean(errors.mobile)}
              disabled={isSaving}
            />
            {errors.mobile && <FieldError message={errors.mobile} />}
          </div>

          {/* Alternative Number */}
          <div className="space-y-1.5">
            <Label htmlFor="cust-alt-mobile">Alternative Number</Label>
            <Input
              id="cust-alt-mobile"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="Optional 10-digit number"
              value={values.alternateMobile}
              onChange={(e) =>
                handleFieldChange(
                  'alternateMobile',
                  normalizeDigits(e.target.value),
                )
              }
              onBlur={() => handleFieldBlur('alternateMobile')}
              aria-invalid={Boolean(errors.alternateMobile)}
              disabled={isSaving}
            />
            {errors.alternateMobile && (
              <FieldError message={errors.alternateMobile} />
            )}
          </div>

          {/* Email Address */}
          <div className="space-y-1.5">
            <Label htmlFor="cust-email">
              Email Address <span className="text-destructive">*</span>
            </Label>
            <Input
              id="cust-email"
              type="email"
              placeholder="customer@example.in"
              value={values.email}
              onChange={(e) => handleFieldChange('email', e.target.value)}
              onBlur={() => handleFieldBlur('email')}
              aria-invalid={Boolean(errors.email)}
              disabled={isSaving}
            />
            {errors.email && <FieldError message={errors.email} />}
          </div>

          {/* Gender */}
          <div className="space-y-1.5">
            <Label htmlFor="cust-gender">
              Gender <span className="text-destructive">*</span>
            </Label>
            <SelectField
              id="cust-gender"
              value={values.gender}
              onChange={(e) =>
                handleFieldChange('gender', e.target.value as CustomerGender | '')
              }
              onBlur={() => handleFieldBlur('gender')}
              aria-invalid={Boolean(errors.gender)}
              disabled={isSaving}
            >
              <option value="">Select gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </SelectField>
            {errors.gender && <FieldError message={errors.gender} />}
          </div>
        </div>

        {/* Address Information */}
        <div className="space-y-3.5 rounded-lg border border-border/80 bg-muted/25 p-4">
          <p className="text-xs font-semibold text-foreground">
            Address Information <span className="text-destructive">*</span>
          </p>

          <div className="space-y-1.5">
            <Label htmlFor="cust-address">
              Street Address <span className="text-destructive">*</span>
            </Label>
            <Input
              id="cust-address"
              placeholder="House / Building, Street, Locality"
              value={values.address}
              onChange={(e) => handleFieldChange('address', e.target.value)}
              onBlur={() => handleFieldBlur('address')}
              aria-invalid={Boolean(errors.address)}
              disabled={isSaving}
            />
            {errors.address && <FieldError message={errors.address} />}
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="cust-city">
                City <span className="text-destructive">*</span>
              </Label>
              <Input
                id="cust-city"
                placeholder="e.g. Pune"
                value={values.city}
                onChange={(e) => handleFieldChange('city', e.target.value)}
                onBlur={() => handleFieldBlur('city')}
                aria-invalid={Boolean(errors.city)}
                disabled={isSaving}
              />
              {errors.city && <FieldError message={errors.city} />}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cust-country">
                Country <span className="text-destructive">*</span>
              </Label>
              <Input
                id="cust-country"
                placeholder="e.g. India"
                value={values.country}
                onChange={(e) => handleFieldChange('country', e.target.value)}
                onBlur={() => handleFieldBlur('country')}
                aria-invalid={Boolean(errors.country)}
                disabled={isSaving}
              />
              {errors.country && <FieldError message={errors.country} />}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cust-pincode">
                Pincode <span className="text-destructive">*</span>
              </Label>
              <Input
                id="cust-pincode"
                inputMode="numeric"
                maxLength={6}
                placeholder="6-digit pincode"
                value={values.pincode}
                onChange={(e) =>
                  handleFieldChange('pincode', normalizeDigits(e.target.value))
                }
                onBlur={() => handleFieldBlur('pincode')}
                aria-invalid={Boolean(errors.pincode)}
                disabled={isSaving}
              />
              {errors.pincode && <FieldError message={errors.pincode} />}
            </div>
          </div>
        </div>

        {/* Mandatory Billing Address Section */}
        <div className="space-y-3.5 rounded-lg border border-border/80 bg-muted/25 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-foreground">
              Billing Address <span className="text-destructive">*</span>
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSaving}
              onClick={handleCopyAddressToBilling}
              className="h-7 gap-1.5 px-2.5 text-xs"
            >
              <Copy className="size-3" aria-hidden="true" />
              Same as Address
            </Button>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cust-billing-address">
              Billing Street Address <span className="text-destructive">*</span>
            </Label>
            <Input
              id="cust-billing-address"
              placeholder="Billing office / building, street, locality"
              value={values.billingAddress}
              onChange={(e) => handleFieldChange('billingAddress', e.target.value)}
              onBlur={() => handleFieldBlur('billingAddress')}
              aria-invalid={Boolean(errors.billingAddress)}
              disabled={isSaving}
            />
            {errors.billingAddress && (
              <FieldError message={errors.billingAddress} />
            )}
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="cust-billing-city">
                Billing City <span className="text-destructive">*</span>
              </Label>
              <Input
                id="cust-billing-city"
                placeholder="e.g. Pune"
                value={values.billingCity}
                onChange={(e) => handleFieldChange('billingCity', e.target.value)}
                onBlur={() => handleFieldBlur('billingCity')}
                aria-invalid={Boolean(errors.billingCity)}
                disabled={isSaving}
              />
              {errors.billingCity && <FieldError message={errors.billingCity} />}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cust-billing-country">
                Billing Country <span className="text-destructive">*</span>
              </Label>
              <Input
                id="cust-billing-country"
                placeholder="e.g. India"
                value={values.billingCountry}
                onChange={(e) => handleFieldChange('billingCountry', e.target.value)}
                onBlur={() => handleFieldBlur('billingCountry')}
                aria-invalid={Boolean(errors.billingCountry)}
                disabled={isSaving}
              />
              {errors.billingCountry && (
                <FieldError message={errors.billingCountry} />
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cust-billing-pincode">
                Billing Pincode <span className="text-destructive">*</span>
              </Label>
              <Input
                id="cust-billing-pincode"
                inputMode="numeric"
                maxLength={6}
                placeholder="6-digit pincode"
                value={values.billingPincode}
                onChange={(e) =>
                  handleFieldChange(
                    'billingPincode',
                    normalizeDigits(e.target.value),
                  )
                }
                onBlur={() => handleFieldBlur('billingPincode')}
                aria-invalid={Boolean(errors.billingPincode)}
                disabled={isSaving}
              />
              {errors.billingPincode && (
                <FieldError message={errors.billingPincode} />
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isSaving}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSaving}
            className="bg-[#175441] text-white hover:bg-[#114233]"
          >
            {isSaving ? (
              <>
                <Spinner />
                <span>{isEditMode ? 'Updating...' : 'Saving...'}</span>
              </>
            ) : isEditMode ? (
              'Update Customer'
            ) : (
              'Save Customer'
            )}
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}

function FieldError({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="flex items-center gap-1.5 text-xs font-medium text-destructive"
    >
      <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  )
}
