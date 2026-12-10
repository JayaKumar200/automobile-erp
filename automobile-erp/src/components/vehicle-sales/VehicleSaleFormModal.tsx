import { useMemo, useState, type FormEvent } from 'react'
import { AlertCircle } from 'lucide-react'
import {
  computeSalePricing,
  validateVehicleSaleField,
  validateVehicleSaleForm,
  type VehicleSaleFieldKey,
  type VehicleSaleFormErrors,
} from '@/components/vehicle-sales/vehicle-sale-validation'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { DatePicker } from '@/components/ui/date-picker'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSet,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { getTodayIso } from '@/lib/date-utils'
import type { CustomerRecord } from '@/types/crm'
import {
  VEHICLE_FINANCE_TYPES,
  VEHICLE_SALE_PAYMENT_STATUSES,
  VEHICLE_SALE_STAGES,
  type VehicleFinanceType,
  type VehicleSaleFormValues,
  type VehicleSaleItem,
  type VehicleSalePaymentStatus,
  type VehicleSaleStage,
} from '@/types/vehicle-sales'
import type { FuelType, TransmissionType } from '@/types/vehicles'

interface VehicleSaleFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialSale?: VehicleSaleItem | null
  suggestedDealNumber: string
  customers: CustomerRecord[]
  availableBranches: string[]
  salesExecutives: string[]
  defaultExecutiveName: string
  onSubmit: (values: VehicleSaleFormValues, existingId?: string) => Promise<void>
}

const NONE_SENTINEL = '__none__'
const FUEL_TYPES: FuelType[] = ['Petrol', 'Diesel', 'EV / Hybrid', 'CNG']
const TRANSMISSIONS: TransmissionType[] = ['Manual', 'Automatic']

function toNumStr(val: number): string {
  return val > 0 ? String(val) : ''
}

function buildInitialValues(
  initialSale: VehicleSaleItem | null | undefined,
  suggestedDealNumber: string,
  availableBranches: string[],
  defaultExecutiveName: string,
): VehicleSaleFormValues {
  if (initialSale) {
    return {
      dealNumber: initialSale.dealNumber,
      saleDate: initialSale.saleDate || getTodayIso(),
      expectedDeliveryDate: initialSale.expectedDeliveryDate,
      branchName: initialSale.branchName,
      salesExecutive: initialSale.salesExecutive,
      customerId: initialSale.customerId,
      customerName: initialSale.customerName,
      customerPhone: initialSale.customerPhone,
      customerEmail: initialSale.customerEmail,
      vehicleMake: initialSale.vehicleMake,
      vehicleModel: initialSale.vehicleModel,
      variant: initialSale.variant,
      color: initialSale.color,
      fuelType: initialSale.fuelType,
      transmission: initialSale.transmission,
      vin: initialSale.vin,
      engineNumber: initialSale.engineNumber,
      exShowroomPrice: toNumStr(initialSale.exShowroomPrice),
      rtoAndRoadTax: toNumStr(initialSale.rtoAndRoadTax),
      insuranceAmount: toNumStr(initialSale.insuranceAmount),
      accessoriesAmount: toNumStr(initialSale.accessoriesAmount),
      discountAmount: toNumStr(initialSale.discountAmount),
      bookingAmountPaid: toNumStr(initialSale.bookingAmountPaid),
      financeType: initialSale.financeType,
      financierName: initialSale.financierName,
      saleStage: initialSale.saleStage,
      paymentStatus: initialSale.paymentStatus,
      pdiCompleted: initialSale.pdiCompleted,
      rtoRegistered: initialSale.rtoRegistered,
      notes: initialSale.notes,
    }
  }

  return {
    dealNumber: suggestedDealNumber,
    saleDate: getTodayIso(),
    expectedDeliveryDate: '',
    branchName: availableBranches[0] ?? '',
    salesExecutive: defaultExecutiveName,
    customerId: '',
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    vehicleMake: '',
    vehicleModel: '',
    variant: '',
    color: '',
    fuelType: 'Petrol',
    transmission: 'Manual',
    vin: '',
    engineNumber: '',
    exShowroomPrice: '',
    rtoAndRoadTax: '',
    insuranceAmount: '',
    accessoriesAmount: '',
    discountAmount: '',
    bookingAmountPaid: '',
    financeType: 'Cash / Self',
    financierName: '',
    saleStage: 'Enquiry',
    paymentStatus: 'Unpaid',
    pdiCompleted: false,
    rtoRegistered: false,
    notes: '',
  }
}

export function VehicleSaleFormModal({
  open,
  onOpenChange,
  initialSale,
  suggestedDealNumber,
  customers,
  availableBranches,
  salesExecutives,
  defaultExecutiveName,
  onSubmit,
}: VehicleSaleFormModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-4xl"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {open && (
          <VehicleSaleFormBody
            key={initialSale?.id ?? `new-sale-${suggestedDealNumber}`}
            initialSale={initialSale}
            suggestedDealNumber={suggestedDealNumber}
            customers={customers}
            availableBranches={availableBranches}
            salesExecutives={salesExecutives}
            defaultExecutiveName={defaultExecutiveName}
            onClose={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function VehicleSaleFormBody({
  initialSale,
  suggestedDealNumber,
  customers,
  availableBranches,
  salesExecutives,
  defaultExecutiveName,
  onClose,
  onSubmit,
}: Omit<VehicleSaleFormModalProps, 'open' | 'onOpenChange'> & {
  onClose: () => void
}) {
  const isEditing = Boolean(initialSale)
  const [values, setValues] = useState<VehicleSaleFormValues>(() =>
    buildInitialValues(
      initialSale,
      suggestedDealNumber,
      availableBranches,
      defaultExecutiveName,
    ),
  )
  const [touched, setTouched] = useState<
    Partial<Record<VehicleSaleFieldKey, boolean>>
  >({})
  const [errors, setErrors] = useState<VehicleSaleFormErrors>({})
  const [submitting, setSubmitting] = useState(false)

  const pricing = useMemo(() => computeSalePricing(values), [values])

  const branchOptions = useMemo(() => {
    const set = new Set(availableBranches.filter(Boolean))
    if (values.branchName.trim()) set.add(values.branchName.trim())
    return Array.from(set)
  }, [availableBranches, values.branchName])

  const setFieldValue = <K extends keyof VehicleSaleFormValues>(
    field: K,
    nextVal: VehicleSaleFormValues[K],
  ) => {
    setValues((prev) => {
      const updated = { ...prev, [field]: nextVal }
      const key = field as VehicleSaleFieldKey
      if (touched[key]) {
        setErrors((errPrev) => ({
          ...errPrev,
          [key]: validateVehicleSaleField(key, String(nextVal ?? ''), updated),
        }))
      }
      return updated
    })
  }

  const handleFieldBlur = (field: VehicleSaleFieldKey) => {
    setTouched((prev) => ({ ...prev, [field]: true }))
    setErrors((prev) => ({
      ...prev,
      [field]: validateVehicleSaleField(
        field,
        String(values[field] ?? ''),
        values,
      ),
    }))
  }

  const handleSelectCustomer = (selectedId: string) => {
    if (selectedId === NONE_SENTINEL) {
      setValues((prev) => ({ ...prev, customerId: '' }))
      return
    }
    const found = customers.find((c) => c.id === selectedId)
    if (!found) return
    setValues((prev) => ({
      ...prev,
      customerId: found.id,
      customerName: found.name,
      customerPhone: found.mobile,
      customerEmail: found.email,
    }))
    setErrors((prev) => ({
      ...prev,
      customerName: undefined,
      customerPhone: undefined,
      customerEmail: undefined,
    }))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    setTouched({
      dealNumber: true,
      saleDate: true,
      expectedDeliveryDate: true,
      branchName: true,
      customerName: true,
      customerPhone: true,
      customerEmail: true,
      vehicleMake: true,
      vehicleModel: true,
      exShowroomPrice: true,
      discountAmount: true,
      bookingAmountPaid: true,
    })

    const nextErrors = validateVehicleSaleForm(values)
    if (Object.keys(nextErrors).length > 0) {
      setErrors({
        ...nextErrors,
        submit: 'Please fix the highlighted fields before saving.',
      })
      return
    }

    setSubmitting(true)
    setErrors({})
    try {
      await onSubmit(values, initialSale?.id)
      onClose()
    } catch (err) {
      setErrors({
        submit:
          err instanceof Error ? err.message : 'Unable to save vehicle sale.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {isEditing
            ? `Edit Vehicle Sale (${initialSale?.dealNumber})`
            : 'New Vehicle Sale & Booking'}
        </DialogTitle>
        <DialogDescription>
          Record showroom vehicle booking, VIN allotment, on-road pricing,
          finance details, and delivery checklist.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} noValidate>
        <FieldGroup className="gap-4">
          {errors.submit && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
            >
              <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
              <span>{errors.submit}</span>
            </div>
          )}

          {/* Deal Metadata Group */}
          <Card className="border-border/80 shadow-none">
            <CardHeader className="px-4 py-3">
              <CardTitle className="text-sm font-semibold">
                Deal &amp; Showroom Details
              </CardTitle>
            </CardHeader>
            <Separator />
            <CardContent className="p-4">
              <FieldSet>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                  <Field>
                    <FieldLabel htmlFor="vs-deal-no">Deal Number *</FieldLabel>
                    <Input
                      id="vs-deal-no"
                      value={values.dealNumber}
                      onChange={(e) =>
                        setFieldValue(
                          'dealNumber',
                          e.target.value.toUpperCase(),
                        )
                      }
                      onBlur={() => handleFieldBlur('dealNumber')}
                      placeholder="VS-26-1001"
                      className="font-mono font-semibold text-[#175441]"
                      aria-invalid={Boolean(errors.dealNumber)}
                    />
                    <FieldError>{errors.dealNumber}</FieldError>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="vs-sale-date">
                      Booking / Sale Date *
                    </FieldLabel>
                    <DatePicker
                      id="vs-sale-date"
                      value={values.saleDate}
                      onChange={(iso) => {
                        setTouched((p) => ({ ...p, saleDate: true }))
                        setFieldValue('saleDate', iso)
                        setErrors((prev) => ({
                          ...prev,
                          saleDate: validateVehicleSaleField(
                            'saleDate',
                            iso,
                            { ...values, saleDate: iso },
                          ),
                        }))
                      }}
                      onBlur={() => handleFieldBlur('saleDate')}
                      invalid={Boolean(errors.saleDate)}
                    />
                    <FieldError>{errors.saleDate}</FieldError>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="vs-delivery-date">
                      Expected Delivery
                    </FieldLabel>
                    <DatePicker
                      id="vs-delivery-date"
                      value={values.expectedDeliveryDate}
                      minDate={values.saleDate || undefined}
                      allowClear
                      onChange={(iso) => {
                        setTouched((p) => ({
                          ...p,
                          expectedDeliveryDate: true,
                        }))
                        setFieldValue('expectedDeliveryDate', iso)
                        setErrors((prev) => ({
                          ...prev,
                          expectedDeliveryDate: validateVehicleSaleField(
                            'expectedDeliveryDate',
                            iso,
                            values,
                          ),
                        }))
                      }}
                      onBlur={() => handleFieldBlur('expectedDeliveryDate')}
                      placeholder="Select delivery date"
                      invalid={Boolean(errors.expectedDeliveryDate)}
                    />
                    <FieldError>{errors.expectedDeliveryDate}</FieldError>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="vs-stage">Sale Stage</FieldLabel>
                    <Select
                      value={values.saleStage}
                      onValueChange={(val) =>
                        setFieldValue('saleStage', val as VehicleSaleStage)
                      }
                    >
                      <SelectTrigger id="vs-stage">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectLabel>Sales Pipeline Stage</SelectLabel>
                          {VEHICLE_SALE_STAGES.map((stage) => (
                            <SelectItem key={stage} value={stage}>
                              {stage}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="vs-branch">
                      Showroom / Branch *
                    </FieldLabel>
                    {branchOptions.length > 0 ? (
                      <Select
                        value={values.branchName || NONE_SENTINEL}
                        onValueChange={(val) => {
                          const next = val === NONE_SENTINEL ? '' : val
                          setTouched((p) => ({ ...p, branchName: true }))
                          setFieldValue('branchName', next)
                          setErrors((prev) => ({
                            ...prev,
                            branchName: validateVehicleSaleField(
                              'branchName',
                              next,
                              values,
                            ),
                          }))
                        }}
                      >
                        <SelectTrigger
                          id="vs-branch"
                          aria-invalid={Boolean(errors.branchName)}
                        >
                          <SelectValue placeholder="Select branch..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NONE_SENTINEL}>
                            Select branch...
                          </SelectItem>
                          {branchOptions.map((b) => (
                            <SelectItem key={b} value={b}>
                              {b}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        id="vs-branch"
                        value={values.branchName}
                        onChange={(e) =>
                          setFieldValue('branchName', e.target.value)
                        }
                        onBlur={() => handleFieldBlur('branchName')}
                        placeholder="Enter showroom / branch name"
                        aria-invalid={Boolean(errors.branchName)}
                      />
                    )}
                    <FieldError>{errors.branchName}</FieldError>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="vs-exec">Sales Executive</FieldLabel>
                    {salesExecutives.length > 0 ? (
                      <Select
                        value={values.salesExecutive || NONE_SENTINEL}
                        onValueChange={(val) =>
                          setFieldValue(
                            'salesExecutive',
                            val === NONE_SENTINEL ? '' : val,
                          )
                        }
                      >
                        <SelectTrigger id="vs-exec">
                          <SelectValue placeholder="Select executive..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NONE_SENTINEL}>
                            Unassigned
                          </SelectItem>
                          {salesExecutives.map((exec) => (
                            <SelectItem key={exec} value={exec}>
                              {exec}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        id="vs-exec"
                        value={values.salesExecutive}
                        onChange={(e) =>
                          setFieldValue('salesExecutive', e.target.value)
                        }
                        placeholder="Sales executive name"
                      />
                    )}
                  </Field>
                </div>
              </FieldSet>
            </CardContent>
          </Card>

          {/* Buyer Details Group */}
          <Card className="border-border/80 bg-muted/15 shadow-none">
            <CardHeader className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-sm font-semibold">
                  Buyer / Customer Information
                </CardTitle>
                <CardDescription className="text-xs">
                  Pick from CRM Customers or enter buyer details directly.
                </CardDescription>
              </div>
              {customers.length > 0 && (
                <Select
                  value={values.customerId || NONE_SENTINEL}
                  onValueChange={handleSelectCustomer}
                >
                  <SelectTrigger
                    aria-label="Prefill buyer from CRM"
                    className="h-9 w-[230px] text-xs"
                  >
                    <SelectValue placeholder="Select CRM Customer..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE_SENTINEL}>
                      Manual Buyer Entry
                    </SelectItem>
                    {customers.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} ({c.mobile})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </CardHeader>
            <Separator />
            <CardContent className="p-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <Field>
                  <FieldLabel htmlFor="vs-cust-name">Customer Name *</FieldLabel>
                  <Input
                    id="vs-cust-name"
                    value={values.customerName}
                    onChange={(e) =>
                      setFieldValue('customerName', e.target.value)
                    }
                    onBlur={() => handleFieldBlur('customerName')}
                    placeholder="Buyer full name"
                    aria-invalid={Boolean(errors.customerName)}
                  />
                  <FieldError>{errors.customerName}</FieldError>
                </Field>

                <Field>
                  <FieldLabel htmlFor="vs-cust-phone">Mobile Number *</FieldLabel>
                  <Input
                    id="vs-cust-phone"
                    value={values.customerPhone}
                    onChange={(e) =>
                      setFieldValue('customerPhone', e.target.value)
                    }
                    onBlur={() => handleFieldBlur('customerPhone')}
                    placeholder="+91 98XXXXXXXX"
                    aria-invalid={Boolean(errors.customerPhone)}
                  />
                  <FieldError>{errors.customerPhone}</FieldError>
                </Field>

                <Field>
                  <FieldLabel htmlFor="vs-cust-email">Email Address</FieldLabel>
                  <Input
                    id="vs-cust-email"
                    type="email"
                    value={values.customerEmail}
                    onChange={(e) =>
                      setFieldValue('customerEmail', e.target.value)
                    }
                    onBlur={() => handleFieldBlur('customerEmail')}
                    placeholder="buyer@email.com"
                    aria-invalid={Boolean(errors.customerEmail)}
                  />
                  <FieldError>{errors.customerEmail}</FieldError>
                </Field>
              </div>
            </CardContent>
          </Card>

          {/* Vehicle Specs & Allotment Group */}
          <Card className="border-border/80 shadow-none">
            <CardHeader className="px-4 py-3">
              <CardTitle className="text-sm font-semibold">
                Vehicle Specifications &amp; Allotment
              </CardTitle>
            </CardHeader>
            <Separator />
            <CardContent className="p-4">
              <FieldSet>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                  <Field>
                    <FieldLabel htmlFor="vs-make">Make / Brand *</FieldLabel>
                    <Input
                      id="vs-make"
                      value={values.vehicleMake}
                      onChange={(e) =>
                        setFieldValue('vehicleMake', e.target.value)
                      }
                      onBlur={() => handleFieldBlur('vehicleMake')}
                      placeholder="e.g. Hyundai"
                      aria-invalid={Boolean(errors.vehicleMake)}
                    />
                    <FieldError>{errors.vehicleMake}</FieldError>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="vs-model">Model *</FieldLabel>
                    <Input
                      id="vs-model"
                      value={values.vehicleModel}
                      onChange={(e) =>
                        setFieldValue('vehicleModel', e.target.value)
                      }
                      onBlur={() => handleFieldBlur('vehicleModel')}
                      placeholder="e.g. Creta"
                      aria-invalid={Boolean(errors.vehicleModel)}
                    />
                    <FieldError>{errors.vehicleModel}</FieldError>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="vs-variant">Variant / Trim</FieldLabel>
                    <Input
                      id="vs-variant"
                      value={values.variant}
                      onChange={(e) => setFieldValue('variant', e.target.value)}
                      placeholder="e.g. SX(O) Tech"
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="vs-color">Exterior Color</FieldLabel>
                    <Input
                      id="vs-color"
                      value={values.color}
                      onChange={(e) => setFieldValue('color', e.target.value)}
                      placeholder="e.g. Atlas White"
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="vs-fuel">Fuel Type</FieldLabel>
                    <Select
                      value={values.fuelType}
                      onValueChange={(val) =>
                        setFieldValue('fuelType', val as FuelType)
                      }
                    >
                      <SelectTrigger id="vs-fuel">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {FUEL_TYPES.map((ft) => (
                          <SelectItem key={ft} value={ft}>
                            {ft}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="vs-trans">Transmission</FieldLabel>
                    <Select
                      value={values.transmission}
                      onValueChange={(val) =>
                        setFieldValue('transmission', val as TransmissionType)
                      }
                    >
                      <SelectTrigger id="vs-trans">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TRANSMISSIONS.map((tr) => (
                          <SelectItem key={tr} value={tr}>
                            {tr}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="vs-vin">Chassis / VIN</FieldLabel>
                    <Input
                      id="vs-vin"
                      value={values.vin}
                      onChange={(e) =>
                        setFieldValue('vin', e.target.value.toUpperCase())
                      }
                      placeholder="17-char VIN (when allotted)"
                      className="font-mono uppercase"
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="vs-eng">Engine Number</FieldLabel>
                    <Input
                      id="vs-eng"
                      value={values.engineNumber}
                      onChange={(e) =>
                        setFieldValue(
                          'engineNumber',
                          e.target.value.toUpperCase(),
                        )
                      }
                      placeholder="Engine serial number"
                      className="font-mono uppercase"
                    />
                  </Field>
                </div>
              </FieldSet>
            </CardContent>
          </Card>

          {/* Pricing & Finance Breakdown */}
          <Card className="border-border/80 shadow-none">
            <CardHeader className="px-4 py-3">
              <CardTitle className="text-sm font-semibold">
                On-Road Pricing &amp; Finance
              </CardTitle>
            </CardHeader>
            <Separator />
            <CardContent className="p-4">
              <FieldSet>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  <Field>
                    <FieldLabel htmlFor="vs-ex">
                      Ex-Showroom Price (₹) *
                    </FieldLabel>
                    <Input
                      id="vs-ex"
                      type="number"
                      min={0}
                      value={values.exShowroomPrice}
                      onChange={(e) =>
                        setFieldValue('exShowroomPrice', e.target.value)
                      }
                      onBlur={() => handleFieldBlur('exShowroomPrice')}
                      placeholder="0"
                      className="tabular-nums"
                      aria-invalid={Boolean(errors.exShowroomPrice)}
                    />
                    <FieldError>{errors.exShowroomPrice}</FieldError>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="vs-rto">
                      RTO &amp; Road Tax (₹)
                    </FieldLabel>
                    <Input
                      id="vs-rto"
                      type="number"
                      min={0}
                      value={values.rtoAndRoadTax}
                      onChange={(e) =>
                        setFieldValue('rtoAndRoadTax', e.target.value)
                      }
                      placeholder="0"
                      className="tabular-nums"
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="vs-ins">Insurance (₹)</FieldLabel>
                    <Input
                      id="vs-ins"
                      type="number"
                      min={0}
                      value={values.insuranceAmount}
                      onChange={(e) =>
                        setFieldValue('insuranceAmount', e.target.value)
                      }
                      placeholder="0"
                      className="tabular-nums"
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="vs-acc">
                      Accessories &amp; Extended Warranty (₹)
                    </FieldLabel>
                    <Input
                      id="vs-acc"
                      type="number"
                      min={0}
                      value={values.accessoriesAmount}
                      onChange={(e) =>
                        setFieldValue('accessoriesAmount', e.target.value)
                      }
                      placeholder="0"
                      className="tabular-nums"
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="vs-disc">Discount (₹)</FieldLabel>
                    <Input
                      id="vs-disc"
                      type="number"
                      min={0}
                      value={values.discountAmount}
                      onChange={(e) =>
                        setFieldValue('discountAmount', e.target.value)
                      }
                      onBlur={() => handleFieldBlur('discountAmount')}
                      placeholder="0"
                      className="tabular-nums"
                      aria-invalid={Boolean(errors.discountAmount)}
                    />
                    <FieldError>{errors.discountAmount}</FieldError>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="vs-paid">
                      Booking / Down Payment Paid (₹)
                    </FieldLabel>
                    <Input
                      id="vs-paid"
                      type="number"
                      min={0}
                      value={values.bookingAmountPaid}
                      onChange={(e) =>
                        setFieldValue('bookingAmountPaid', e.target.value)
                      }
                      onBlur={() => handleFieldBlur('bookingAmountPaid')}
                      placeholder="0"
                      className="tabular-nums"
                      aria-invalid={Boolean(errors.bookingAmountPaid)}
                    />
                    <FieldError>{errors.bookingAmountPaid}</FieldError>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="vs-fin-type">Finance Mode</FieldLabel>
                    <Select
                      value={values.financeType}
                      onValueChange={(val) =>
                        setFieldValue('financeType', val as VehicleFinanceType)
                      }
                    >
                      <SelectTrigger id="vs-fin-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {VEHICLE_FINANCE_TYPES.map((ft) => (
                          <SelectItem key={ft} value={ft}>
                            {ft}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="vs-fin-bank">
                      Bank / Financier Name
                    </FieldLabel>
                    <Input
                      id="vs-fin-bank"
                      value={values.financierName}
                      onChange={(e) =>
                        setFieldValue('financierName', e.target.value)
                      }
                      placeholder="e.g. HDFC Auto Loan (if financed)"
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="vs-pay-status">
                      Payment Status
                    </FieldLabel>
                    <Select
                      value={values.paymentStatus}
                      onValueChange={(val) =>
                        setFieldValue(
                          'paymentStatus',
                          val as VehicleSalePaymentStatus,
                        )
                      }
                    >
                      <SelectTrigger id="vs-pay-status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {VEHICLE_SALE_PAYMENT_STATUSES.map((ps) => (
                          <SelectItem key={ps} value={ps}>
                            {ps}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                </div>

                <Separator className="my-2" />

                <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-muted/30 px-4 py-3 text-sm">
                  <div>
                    <span className="text-xs text-muted-foreground">
                      Computed On-Road Price
                    </span>
                    <div className="text-lg font-bold tabular-nums text-[#175441]">
                      ₹{pricing.onRoadPrice.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-muted-foreground">
                      Balance Due
                    </span>
                    <div className="text-base font-semibold tabular-nums text-foreground">
                      ₹{pricing.balanceDue.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                <Field>
                  <FieldLabel htmlFor="vs-notes">Deal Remarks &amp; Notes</FieldLabel>
                  <Textarea
                    id="vs-notes"
                    rows={2}
                    value={values.notes}
                    onChange={(e) => setFieldValue('notes', e.target.value)}
                    placeholder="Exchange vehicle details, special delivery instructions, loan approval status..."
                  />
                </Field>
              </FieldSet>
            </CardContent>
          </Card>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="bg-[#175441] text-white hover:bg-[#114233]"
            >
              {submitting && <Spinner className="mr-1.5 size-4" />}
              {isEditing ? 'Save Deal Changes' : 'Create Vehicle Sale'}
            </Button>
          </DialogFooter>
        </FieldGroup>
      </form>
    </>
  )
}
