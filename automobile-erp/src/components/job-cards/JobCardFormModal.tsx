import { useMemo, useState, type FormEvent } from 'react'
import { AlertCircle, Plus, Trash2 } from 'lucide-react'
import {
  hasJobCardErrors,
  validateJobCardField,
  validateJobCardForm,
  validateJobCardTaskRow,
  type JobCardFieldKey,
  type JobCardFormErrors,
} from '@/components/job-cards/job-card-validation'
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
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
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
import { SERVICE_PRESETS } from '@/data/invoices-data'
import { getTodayIso } from '@/lib/date-utils'
import type { CustomerRecord } from '@/types/crm'
import {
  JOB_CARD_FUEL_LEVELS,
  JOB_CARD_PRIORITIES,
  JOB_CARD_STATUSES,
  JOB_CARD_TASK_CATEGORIES,
  type JobCardFormValues,
  type JobCardFuelLevel,
  type JobCardItem,
  type JobCardPriority,
  type JobCardTaskCategory,
  type JobCardTaskItem,
  type JobCardWorkflowStatus,
} from '@/types/job-cards'
import type { SparePartRecord } from '@/types/spare-parts'
import type { FuelType, VehicleRecord } from '@/types/vehicles'
import type {
  WorkshopBayItem,
  WorkshopTechnicianItem,
} from '@/types/workshop'

export interface AdvisorOption {
  name: string
  role: string
}

interface JobCardFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: JobCardItem | null
  suggestedJobCardNumber: string
  customers: CustomerRecord[]
  vehicles: VehicleRecord[]
  parts: SparePartRecord[]
  availableBranches: string[]
  workshopBays: WorkshopBayItem[]
  workshopTechnicians: WorkshopTechnicianItem[]
  advisorOptions: AdvisorOption[]
  defaultAdvisorName: string
  onOpenWorkshopSetup?: () => void
  onSubmit: (values: JobCardFormValues, existingId?: string) => Promise<void>
}

const NONE_SENTINEL = '__none__'
const FUEL_TYPES: FuelType[] = ['Petrol', 'Diesel', 'EV / Hybrid', 'CNG']

function normalizeRegNo(value: string): string {
  return value.replace(/[\s-]+/g, '').toUpperCase()
}

function createEmptyTask(): JobCardTaskItem {
  return {
    id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: '',
    category: 'Labour',
    partId: '',
    quantity: 1,
    unitCost: 0,
    completed: false,
  }
}

function buildInitialValues(
  initialData: JobCardItem | null | undefined,
  suggestedJobCardNumber: string,
  availableBranches: string[],
  defaultAdvisorName: string,
): JobCardFormValues {
  if (initialData) {
    return {
      jobCardNumber: initialData.jobCardNumber,
      customerId: initialData.customerId,
      customerName: initialData.customerName,
      customerPhone: initialData.customerPhone,
      customerEmail: initialData.customerEmail || '',
      billingAddress: initialData.billingAddress || '',
      billingCity: initialData.billingCity || '',
      billingCountry: initialData.billingCountry || '',
      billingPincode: initialData.billingPincode || '',
      customerGstin: initialData.customerGstin || '',
      vehicleId: initialData.vehicleId,
      vehicleRegNo: initialData.vehicleRegNo,
      vehicleModel: initialData.vehicleModel,
      fuelType: initialData.fuelType,
      odometerKm:
        initialData.odometerKm > 0 ? String(initialData.odometerKm) : '',
      fuelLevel: initialData.fuelLevel,
      branchName: initialData.branchName,
      serviceBay: initialData.serviceBay,
      assignedTechnician: initialData.assignedTechnician,
      serviceAdvisor: initialData.serviceAdvisor,
      priority: initialData.priority,
      status: initialData.status,
      checkInDate: initialData.checkInDate || getTodayIso(),
      promisedDeliveryDate: initialData.promisedDeliveryDate,
      complaints: initialData.complaints,
      advisorNotes: initialData.advisorNotes,
      tasks:
        initialData.tasks.length > 0
          ? initialData.tasks.map((t) => ({ ...t }))
          : [createEmptyTask()],
      estimatedCost: initialData.estimatedCost,
    }
  }

  return {
    jobCardNumber: suggestedJobCardNumber,
    customerId: '',
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    billingAddress: '',
    billingCity: '',
    billingCountry: '',
    billingPincode: '',
    customerGstin: '',
    vehicleId: '',
    vehicleRegNo: '',
    vehicleModel: '',
    fuelType: 'Petrol',
    odometerKm: '',
    fuelLevel: '50%',
    branchName: availableBranches[0] || '',
    serviceBay: '',
    assignedTechnician: '',
    serviceAdvisor: defaultAdvisorName || '',
    priority: 'Normal',
    status: 'Pending Approval',
    checkInDate: getTodayIso(),
    promisedDeliveryDate: '',
    complaints: '',
    advisorNotes: '',
    tasks: [createEmptyTask()],
    estimatedCost: 0,
  }
}

export function JobCardFormModal({
  open,
  onOpenChange,
  initialData,
  suggestedJobCardNumber,
  customers,
  vehicles,
  parts,
  availableBranches,
  workshopBays,
  workshopTechnicians,
  advisorOptions,
  defaultAdvisorName,
  onOpenWorkshopSetup,
  onSubmit,
}: JobCardFormModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-4xl"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {open && (
          <JobCardFormBody
            key={initialData?.id ?? 'new-job-card'}
            initialData={initialData}
            suggestedJobCardNumber={suggestedJobCardNumber}
            customers={customers}
            vehicles={vehicles}
            parts={parts}
            availableBranches={availableBranches}
            workshopBays={workshopBays}
            workshopTechnicians={workshopTechnicians}
            advisorOptions={advisorOptions}
            defaultAdvisorName={defaultAdvisorName}
            onOpenWorkshopSetup={onOpenWorkshopSetup}
            onClose={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

interface JobCardFormBodyProps
  extends Omit<JobCardFormModalProps, 'open' | 'onOpenChange'> {
  onClose: () => void
}

function JobCardFormBody({
  initialData,
  suggestedJobCardNumber,
  customers,
  vehicles,
  parts,
  availableBranches,
  workshopBays,
  workshopTechnicians,
  advisorOptions,
  defaultAdvisorName,
  onOpenWorkshopSetup,
  onClose,
  onSubmit,
}: JobCardFormBodyProps) {
  const isEditing = Boolean(initialData)
  const [values, setValues] = useState<JobCardFormValues>(() =>
    buildInitialValues(
      initialData,
      suggestedJobCardNumber,
      availableBranches,
      defaultAdvisorName,
    ),
  )
  const [touched, setTouched] = useState<Partial<Record<JobCardFieldKey, boolean>>>(
    {},
  )
  const [errors, setErrors] = useState<JobCardFormErrors>({})
  const [presetPickerValue, setPresetPickerValue] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const estimatedCost = useMemo(() => {
    return values.tasks.reduce(
      (sum, t) =>
        sum +
        Math.max(1, Number(t.quantity) || 1) *
          Math.max(0, Number(t.unitCost) || 0),
      0,
    )
  }, [values.tasks])

  const branchOptions = useMemo(() => {
    const set = new Set(availableBranches.filter(Boolean))
    if (values.branchName.trim()) set.add(values.branchName.trim())
    return Array.from(set)
  }, [availableBranches, values.branchName])

  const setFieldValue = <K extends keyof JobCardFormValues>(
    field: K,
    nextVal: JobCardFormValues[K],
  ) => {
    setValues((prev) => {
      const updated = { ...prev, [field]: nextVal }
      const key = field as JobCardFieldKey
      if (touched[key]) {
        const fieldErr = validateJobCardField(
          key,
          String(nextVal ?? ''),
          updated,
        )
        setErrors((errPrev) => ({
          ...errPrev,
          [key]: fieldErr,
          ...(key === 'checkInDate' && touched.promisedDeliveryDate
            ? {
                promisedDeliveryDate: validateJobCardField(
                  'promisedDeliveryDate',
                  updated.promisedDeliveryDate,
                  updated,
                ),
              }
            : {}),
        }))
      }
      return updated
    })
  }

  const handleFieldBlur = (field: JobCardFieldKey) => {
    setTouched((prev) => ({ ...prev, [field]: true }))
    const err = validateJobCardField(
      field,
      String(values[field] ?? ''),
      values,
    )
    setErrors((prev) => ({ ...prev, [field]: err }))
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
      billingAddress: found.billingAddress,
      billingCity: found.billingCity,
      billingCountry: found.billingCountry,
      billingPincode: found.billingPincode,
      customerGstin: found.gstin ?? '',
    }))
    setErrors((prev) => ({
      ...prev,
      customerName: undefined,
      customerPhone: undefined,
      customerEmail: undefined,
    }))
  }

  const handleSelectVehicle = (selectedId: string) => {
    if (selectedId === NONE_SENTINEL) {
      setValues((prev) => ({ ...prev, vehicleId: '' }))
      return
    }
    const found = vehicles.find((v) => v.id === selectedId)
    if (!found) return
    const linkedCustomer = customers.find(
      (c) =>
        (found.ownerPhone &&
          c.mobile.replace(/\D/g, '') === found.ownerPhone.replace(/\D/g, '')) ||
        c.name.trim().toLowerCase() === found.ownerName.trim().toLowerCase(),
    )
    setValues((prev) => ({
      ...prev,
      vehicleId: found.id,
      vehicleRegNo: found.regNo,
      vehicleModel: found.model,
      fuelType: found.fuelType,
      odometerKm: String(found.odometerKm || ''),
      customerId: prev.customerId || linkedCustomer?.id || '',
      customerName: prev.customerName.trim()
        ? prev.customerName
        : found.ownerName,
      customerPhone: prev.customerPhone.trim()
        ? prev.customerPhone
        : found.ownerPhone,
      customerEmail:
        prev.customerEmail.trim() ||
        linkedCustomer?.email ||
        found.ownerEmail ||
        '',
      billingAddress:
        prev.billingAddress.trim() ||
        linkedCustomer?.billingAddress ||
        found.billingAddress ||
        '',
      billingCity:
        prev.billingCity.trim() ||
        linkedCustomer?.billingCity ||
        found.billingCity ||
        '',
      billingCountry:
        prev.billingCountry.trim() ||
        linkedCustomer?.billingCountry ||
        found.billingCountry ||
        '',
      billingPincode:
        prev.billingPincode.trim() ||
        linkedCustomer?.billingPincode ||
        found.billingPincode ||
        '',
      customerGstin:
        prev.customerGstin.trim() ||
        linkedCustomer?.gstin ||
        found.customerGstin ||
        '',
    }))
    setErrors((prev) => ({
      ...prev,
      vehicleRegNo: undefined,
      vehicleModel: undefined,
      ...(found.ownerName ? { customerName: undefined } : {}),
      ...(found.ownerPhone ? { customerPhone: undefined } : {}),
    }))
  }

  const matchedRegisteredVehicle = useMemo(() => {
    const target = normalizeRegNo(values.vehicleRegNo)
    if (target.length < 5) return null
    return vehicles.find((v) => normalizeRegNo(v.regNo) === target) ?? null
  }, [vehicles, values.vehicleRegNo])

  const handleRegNoChange = (rawInput: string) => {
    const upper = rawInput.toUpperCase()
    const normalized = normalizeRegNo(upper)
    const matched =
      normalized.length >= 5
        ? (vehicles.find((v) => normalizeRegNo(v.regNo) === normalized) ?? null)
        : null

    if (matched) {
      const linkedCustomer = customers.find(
        (c) =>
          (matched.ownerPhone &&
            c.mobile.replace(/\D/g, '') ===
              matched.ownerPhone.replace(/\D/g, '')) ||
          c.name.trim().toLowerCase() === matched.ownerName.trim().toLowerCase(),
      )
      setValues((prev) => ({
        ...prev,
        vehicleId: matched.id,
        vehicleRegNo: upper,
        vehicleModel: matched.model,
        fuelType: matched.fuelType,
        odometerKm: String(matched.odometerKm || ''),
        customerId: linkedCustomer?.id || prev.customerId,
        customerName: matched.ownerName || prev.customerName,
        customerPhone: matched.ownerPhone || prev.customerPhone,
        customerEmail:
          linkedCustomer?.email || matched.ownerEmail || prev.customerEmail,
        billingAddress:
          linkedCustomer?.billingAddress ||
          matched.billingAddress ||
          prev.billingAddress,
        billingCity:
          linkedCustomer?.billingCity ||
          matched.billingCity ||
          prev.billingCity,
        billingCountry:
          linkedCustomer?.billingCountry ||
          matched.billingCountry ||
          prev.billingCountry,
        billingPincode:
          linkedCustomer?.billingPincode ||
          matched.billingPincode ||
          prev.billingPincode,
        customerGstin:
          linkedCustomer?.gstin ||
          matched.customerGstin ||
          prev.customerGstin,
      }))
      setErrors((prev) => ({
        ...prev,
        vehicleRegNo: undefined,
        vehicleModel: undefined,
        ...(matched.ownerName ? { customerName: undefined } : {}),
        ...(matched.ownerPhone ? { customerPhone: undefined } : {}),
      }))
      return
    }

    setValues((prev) => ({
      ...prev,
      vehicleId: '',
      vehicleRegNo: upper,
    }))
    if (touched.vehicleRegNo) {
      setErrors((prev) => ({
        ...prev,
        vehicleRegNo: validateJobCardField('vehicleRegNo', upper, values),
      }))
    }
  }

  const updateTaskRow = (
    taskId: string,
    patch: Partial<JobCardTaskItem>,
  ) => {
    setValues((prev) => {
      const nextTasks = prev.tasks.map((item) =>
        item.id === taskId ? { ...item, ...patch } : item,
      )
      const changed = nextTasks.find((t) => t.id === taskId)
      if (changed && errors.tasks?.[taskId]) {
        const rowErr = validateJobCardTaskRow(changed)
        setErrors((errPrev) => {
          const nextTaskErrs = { ...(errPrev.tasks ?? {}) }
          if (rowErr) nextTaskErrs[taskId] = rowErr
          else delete nextTaskErrs[taskId]
          return { ...errPrev, tasks: nextTaskErrs }
        })
      }
      return { ...prev, tasks: nextTasks }
    })
  }

  const handleSelectSparePartForTask = (taskId: string, partId: string) => {
    if (partId === NONE_SENTINEL) {
      updateTaskRow(taskId, { partId: '' })
      return
    }
    const part = parts.find((p) => p.id === partId)
    if (!part) return
    updateTaskRow(taskId, {
      partId: part.id,
      title: part.name,
      category: 'Spare Part',
      unitCost: part.sellingPrice,
    })
  }

  const handleAddPresetTask = (presetName: string) => {
    setPresetPickerValue('')
    const preset = SERVICE_PRESETS.find((p) => p.name === presetName)
    if (!preset) return
    setValues((prev) => ({
      ...prev,
      tasks: [
        ...prev.tasks.filter((t) => t.title.trim() !== ''),
        {
          id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: preset.name,
          category: 'Labour',
          partId: '',
          quantity: 1,
          unitCost: preset.unitPrice,
          completed: false,
        },
      ],
    }))
  }

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault()

    const allTouched: Partial<Record<JobCardFieldKey, boolean>> = {
      jobCardNumber: true,
      checkInDate: true,
      promisedDeliveryDate: true,
      customerName: true,
      customerPhone: true,
      customerEmail: true,
      branchName: true,
      vehicleRegNo: true,
      vehicleModel: true,
      odometerKm: true,
      complaints: true,
    }
    setTouched(allTouched)

    const validationErrors = validateJobCardForm({
      ...values,
      estimatedCost,
    })

    if (hasJobCardErrors(validationErrors)) {
      setErrors({
        ...validationErrors,
        submit: 'Please review the highlighted fields before submitting.',
      })
      return
    }

    setSubmitting(true)
    setErrors({})

    try {
      const cleanTasks = values.tasks.filter((t) => t.title.trim() !== '')
      await onSubmit(
        {
          ...values,
          jobCardNumber: values.jobCardNumber.trim().toUpperCase(),
          customerName: values.customerName.trim(),
          customerPhone: values.customerPhone.trim(),
          customerEmail: values.customerEmail.trim().toLowerCase(),
          billingAddress: values.billingAddress.trim(),
          billingCity: values.billingCity.trim(),
          billingCountry: values.billingCountry.trim(),
          billingPincode: values.billingPincode.trim(),
          customerGstin: values.customerGstin.trim().toUpperCase(),
          vehicleRegNo: values.vehicleRegNo.trim().toUpperCase(),
          vehicleModel: values.vehicleModel.trim(),
          branchName: values.branchName.trim(),
          serviceBay: values.serviceBay.trim(),
          assignedTechnician: values.assignedTechnician.trim(),
          serviceAdvisor: values.serviceAdvisor.trim(),
          complaints: values.complaints.trim(),
          advisorNotes: values.advisorNotes.trim(),
          tasks: cleanTasks,
          estimatedCost,
        },
        initialData?.id,
      )
      onClose()
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        submit:
          err instanceof Error ? err.message : 'Unable to save job card.',
      }))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {isEditing
            ? `Edit Job Card (${initialData?.jobCardNumber})`
            : 'Create Workshop Job Card'}
        </DialogTitle>
        <DialogDescription>
          Record vehicle check-in details, customer complaints, bay assignment,
          and service/spare part estimates.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleFormSubmit} noValidate>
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

          {/* Group 1: Job Card Intake Metadata */}
          <Card className="border-border/80 shadow-none">
            <CardHeader className="px-4 py-3">
              <CardTitle className="text-sm font-semibold">
                Job Card Intake Details
              </CardTitle>
              <CardDescription className="text-xs">
                Reference number, check-in schedule, and priority level.
              </CardDescription>
            </CardHeader>
            <Separator />
            <CardContent className="p-4">
              <FieldSet>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                  <Field>
                    <FieldLabel htmlFor="jc-number">
                      Job Card Number *
                    </FieldLabel>
                    <Input
                      id="jc-number"
                      value={values.jobCardNumber}
                      onChange={(e) =>
                        setFieldValue(
                          'jobCardNumber',
                          e.target.value.toUpperCase(),
                        )
                      }
                      onBlur={() => handleFieldBlur('jobCardNumber')}
                      placeholder="JC-26-1001"
                      className="font-mono font-semibold text-[#175441]"
                      aria-invalid={Boolean(errors.jobCardNumber)}
                    />
                    <FieldError>{errors.jobCardNumber}</FieldError>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="jc-checkin">
                      Check-In Date *
                    </FieldLabel>
                    <DatePicker
                      id="jc-checkin"
                      value={values.checkInDate}
                      onChange={(nextIso) => {
                        setTouched((prev) => ({ ...prev, checkInDate: true }))
                        setFieldValue('checkInDate', nextIso)
                        setErrors((prev) => ({
                          ...prev,
                          checkInDate: validateJobCardField(
                            'checkInDate',
                            nextIso,
                            { checkInDate: nextIso },
                          ),
                          ...(values.promisedDeliveryDate
                            ? {
                                promisedDeliveryDate: validateJobCardField(
                                  'promisedDeliveryDate',
                                  values.promisedDeliveryDate,
                                  { checkInDate: nextIso },
                                ),
                              }
                            : {}),
                        }))
                      }}
                      onBlur={() => handleFieldBlur('checkInDate')}
                      placeholder="Select check-in date"
                      invalid={Boolean(errors.checkInDate)}
                    />
                    <FieldError>{errors.checkInDate}</FieldError>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="jc-delivery">
                      Promised Delivery
                    </FieldLabel>
                    <DatePicker
                      id="jc-delivery"
                      value={values.promisedDeliveryDate}
                      minDate={values.checkInDate || undefined}
                      allowClear
                      onChange={(nextIso) => {
                        setTouched((prev) => ({
                          ...prev,
                          promisedDeliveryDate: true,
                        }))
                        setFieldValue('promisedDeliveryDate', nextIso)
                        setErrors((prev) => ({
                          ...prev,
                          promisedDeliveryDate: validateJobCardField(
                            'promisedDeliveryDate',
                            nextIso,
                            values,
                          ),
                        }))
                      }}
                      onBlur={() => handleFieldBlur('promisedDeliveryDate')}
                      placeholder="Select delivery date"
                      invalid={Boolean(errors.promisedDeliveryDate)}
                    />
                    <FieldError>{errors.promisedDeliveryDate}</FieldError>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="jc-priority">Priority</FieldLabel>
                    <Select
                      value={values.priority}
                      onValueChange={(val) =>
                        setFieldValue('priority', val as JobCardPriority)
                      }
                    >
                      <SelectTrigger id="jc-priority">
                        <SelectValue placeholder="Select priority" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectLabel>Priority Level</SelectLabel>
                          {JOB_CARD_PRIORITIES.map((p) => (
                            <SelectItem key={p} value={p}>
                              {p}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
              </FieldSet>
            </CardContent>
          </Card>

          {/* Group 2: Customer & Vehicle Details */}
          <Card className="border-border/80 bg-muted/15 shadow-none">
            <CardHeader className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-sm font-semibold">
                  Customer &amp; Vehicle Details
                </CardTitle>
                <CardDescription className="text-xs">
                  Select from CRM/Vehicles to prefill or enter details manually.
                </CardDescription>
              </div>

              {(customers.length > 0 || vehicles.length > 0) && (
                <div className="flex flex-wrap gap-2">
                  {customers.length > 0 && (
                    <Select
                      value={values.customerId || NONE_SENTINEL}
                      onValueChange={handleSelectCustomer}
                    >
                      <SelectTrigger
                        aria-label="Prefill from existing customer"
                        className="h-9 w-[210px] text-xs"
                      >
                        <SelectValue placeholder="Select CRM Customer..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectLabel>CRM Customers</SelectLabel>
                          <SelectItem value={NONE_SENTINEL}>
                            Manual Customer Entry
                          </SelectItem>
                          {customers.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name} ({c.mobile})
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  )}

                  {vehicles.length > 0 && (
                    <Select
                      value={values.vehicleId || NONE_SENTINEL}
                      onValueChange={handleSelectVehicle}
                    >
                      <SelectTrigger
                        aria-label="Prefill from registered vehicle"
                        className="h-9 w-[210px] text-xs"
                      >
                        <SelectValue placeholder="Select Registered Vehicle..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectLabel>Registered Vehicles</SelectLabel>
                          <SelectItem value={NONE_SENTINEL}>
                            Manual Vehicle Entry
                          </SelectItem>
                          {vehicles.map((v) => (
                            <SelectItem key={v.id} value={v.id}>
                              {v.regNo} · {v.model}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  )}
                </div>
              )}
            </CardHeader>
            <Separator />
            <CardContent className="p-4">
              <FieldSet>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  <Field>
                    <FieldLabel htmlFor="jc-customer-name">
                      Owner / Customer Name *
                    </FieldLabel>
                    <Input
                      id="jc-customer-name"
                      value={values.customerName}
                      onChange={(e) =>
                        setFieldValue('customerName', e.target.value)
                      }
                      onBlur={() => handleFieldBlur('customerName')}
                      placeholder="Enter customer full name"
                      aria-invalid={Boolean(errors.customerName)}
                    />
                    <FieldError>{errors.customerName}</FieldError>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="jc-customer-phone">
                      Owner Phone *
                    </FieldLabel>
                    <Input
                      id="jc-customer-phone"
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
                    <FieldLabel htmlFor="jc-owner-email">Owner Email</FieldLabel>
                    <Input
                      id="jc-owner-email"
                      type="email"
                      value={values.customerEmail}
                      onChange={(e) =>
                        setFieldValue('customerEmail', e.target.value)
                      }
                      onBlur={() => handleFieldBlur('customerEmail')}
                      placeholder="owner@example.com"
                      aria-invalid={Boolean(errors.customerEmail)}
                    />
                    <FieldError>{errors.customerEmail}</FieldError>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="jc-branch">
                      Service Center / Branch *
                    </FieldLabel>
                    {branchOptions.length > 0 ? (
                      <Select
                        value={values.branchName || NONE_SENTINEL}
                        onValueChange={(val) => {
                          const next = val === NONE_SENTINEL ? '' : val
                          setTouched((prev) => ({ ...prev, branchName: true }))
                          setFieldValue('branchName', next)
                          setErrors((prev) => ({
                            ...prev,
                            branchName: validateJobCardField(
                              'branchName',
                              next,
                              values,
                            ),
                          }))
                        }}
                      >
                        <SelectTrigger
                          id="jc-branch"
                          aria-invalid={Boolean(errors.branchName)}
                        >
                          <SelectValue placeholder="Select branch..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectLabel>Service Centers</SelectLabel>
                            <SelectItem value={NONE_SENTINEL}>
                              Select branch...
                            </SelectItem>
                            {branchOptions.map((b) => (
                              <SelectItem key={b} value={b}>
                                {b}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        id="jc-branch"
                        value={values.branchName}
                        onChange={(e) =>
                          setFieldValue('branchName', e.target.value)
                        }
                        onBlur={() => handleFieldBlur('branchName')}
                        placeholder="Enter branch / hub name"
                        aria-invalid={Boolean(errors.branchName)}
                      />
                    )}
                    <FieldError>{errors.branchName}</FieldError>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="jc-reg">
                      Vehicle Registration No *
                    </FieldLabel>
                    <Input
                      id="jc-reg"
                      value={values.vehicleRegNo}
                      onChange={(e) => handleRegNoChange(e.target.value)}
                      onBlur={() => {
                        if (matchedRegisteredVehicle) {
                          setValues((prev) => ({
                            ...prev,
                            vehicleRegNo: matchedRegisteredVehicle.regNo,
                          }))
                        }
                        handleFieldBlur('vehicleRegNo')
                      }}
                      placeholder="MH-12-AB-1234"
                      className="font-mono uppercase"
                      aria-invalid={Boolean(errors.vehicleRegNo)}
                    />
                    <FieldError>{errors.vehicleRegNo}</FieldError>
                    {matchedRegisteredVehicle ? (
                      <FieldDescription className="font-medium text-emerald-700">
                        Matched vehicle: {matchedRegisteredVehicle.model} &bull;{' '}
                        {matchedRegisteredVehicle.ownerName}
                      </FieldDescription>
                    ) : (
                      normalizeRegNo(values.vehicleRegNo).length >= 5 && (
                        <FieldDescription>
                          New registration number (not in Vehicle Management).
                        </FieldDescription>
                      )
                    )}
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="jc-model">
                      Vehicle Make &amp; Model *
                    </FieldLabel>
                    <Input
                      id="jc-model"
                      value={values.vehicleModel}
                      onChange={(e) =>
                        setFieldValue('vehicleModel', e.target.value)
                      }
                      onBlur={() => handleFieldBlur('vehicleModel')}
                      placeholder="e.g. Hyundai Creta SX"
                      aria-invalid={Boolean(errors.vehicleModel)}
                    />
                    <FieldError>{errors.vehicleModel}</FieldError>
                  </Field>

                  <div className="grid grid-cols-3 gap-2">
                    <Field>
                      <FieldLabel htmlFor="jc-fuel-type">Fuel</FieldLabel>
                      <Select
                        value={values.fuelType}
                        onValueChange={(val) =>
                          setFieldValue('fuelType', val as FuelType)
                        }
                      >
                        <SelectTrigger id="jc-fuel-type" className="px-2.5 text-xs">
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
                      <FieldLabel htmlFor="jc-odo">Odometer</FieldLabel>
                      <Input
                        id="jc-odo"
                        type="number"
                        min={0}
                        value={values.odometerKm}
                        onChange={(e) =>
                          setFieldValue('odometerKm', e.target.value)
                        }
                        onBlur={() => handleFieldBlur('odometerKm')}
                        placeholder="km"
                        aria-invalid={Boolean(errors.odometerKm)}
                      />
                    </Field>

                    <Field>
                      <FieldLabel htmlFor="jc-fuel-lvl">Level</FieldLabel>
                      <Select
                        value={values.fuelLevel}
                        onValueChange={(val) =>
                          setFieldValue('fuelLevel', val as JobCardFuelLevel)
                        }
                      >
                        <SelectTrigger id="jc-fuel-lvl" className="px-2.5 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {JOB_CARD_FUEL_LEVELS.map((lvl) => (
                            <SelectItem key={lvl} value={lvl}>
                              {lvl}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>
                </div>
                <div className="space-y-3 rounded-lg border border-border/70 bg-background p-3">
                  <div>
                    <h3 className="text-sm font-semibold">Billing Address</h3>
                    <p className="text-xs text-muted-foreground">
                      Optional customer billing details for invoices and records.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Field className="sm:col-span-2 lg:col-span-2">
                      <FieldLabel htmlFor="jc-billing-address">
                        Address
                      </FieldLabel>
                      <Input
                        id="jc-billing-address"
                        value={values.billingAddress}
                        onChange={(e) =>
                          setFieldValue('billingAddress', e.target.value)
                        }
                        placeholder="Street address"
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="jc-billing-city">City</FieldLabel>
                      <Input
                        id="jc-billing-city"
                        value={values.billingCity}
                        onChange={(e) =>
                          setFieldValue('billingCity', e.target.value)
                        }
                        placeholder="City"
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="jc-billing-country">Country</FieldLabel>
                      <Input
                        id="jc-billing-country"
                        value={values.billingCountry}
                        onChange={(e) =>
                          setFieldValue('billingCountry', e.target.value)
                        }
                        placeholder="Country"
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="jc-billing-pincode">
                        Postal Code
                      </FieldLabel>
                      <Input
                        id="jc-billing-pincode"
                        value={values.billingPincode}
                        onChange={(e) =>
                          setFieldValue('billingPincode', e.target.value)
                        }
                        placeholder="Postal code"
                      />
                    </Field>
                    <Field className="sm:col-span-2">
                      <FieldLabel htmlFor="jc-customer-gstin">GSTIN</FieldLabel>
                      <Input
                        id="jc-customer-gstin"
                        value={values.customerGstin}
                        onChange={(e) =>
                          setFieldValue(
                            'customerGstin',
                            e.target.value.toUpperCase(),
                          )
                        }
                        placeholder="GST registration number"
                        className="uppercase"
                      />
                    </Field>
                  </div>
                </div>
                {errors.odometerKm && (
                  <FieldError>{errors.odometerKm}</FieldError>
                )}
              </FieldSet>
            </CardContent>
          </Card>

          {/* Group 3: Workshop Bay, Technician & Workflow Status */}
          <Card className="border-border/80 shadow-none">
            <CardHeader className="px-4 py-3">
              <CardTitle className="text-sm font-semibold">
                Bay Assignment &amp; Workshop Team
              </CardTitle>
              <CardDescription className="text-xs">
                Assign service bay, lead technician, advisor, and stage.
              </CardDescription>
            </CardHeader>
            <Separator />
            <CardContent className="p-4">
              <FieldSet>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                  <Field>
                    <FieldLabel htmlFor="jc-bay">Service Bay</FieldLabel>
                    {workshopBays.length > 0 ? (
                      <Select
                        value={values.serviceBay || NONE_SENTINEL}
                        onValueChange={(val) =>
                          setFieldValue(
                            'serviceBay',
                            val === NONE_SENTINEL ? '' : val,
                          )
                        }
                      >
                        <SelectTrigger id="jc-bay">
                          <SelectValue placeholder="Select bay..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectLabel>Configured Service Bays</SelectLabel>
                            <SelectItem value={NONE_SENTINEL}>
                              Unassigned
                            </SelectItem>
                            {workshopBays.map((bay) => (
                              <SelectItem key={bay.id} value={bay.name}>
                                {bay.name} &middot; {bay.bayType}
                                {bay.status !== 'Active'
                                  ? ` (${bay.status})`
                                  : ''}
                              </SelectItem>
                            ))}
                            {values.serviceBay &&
                              !workshopBays.some(
                                (b) => b.name === values.serviceBay,
                              ) && (
                                <SelectItem value={values.serviceBay}>
                                  {values.serviceBay}
                                </SelectItem>
                              )}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    ) : (
                      <>
                        <Input
                          id="jc-bay"
                          value={values.serviceBay}
                          onChange={(e) =>
                            setFieldValue('serviceBay', e.target.value)
                          }
                          placeholder="e.g. Bay 03"
                        />
                        {onOpenWorkshopSetup && (
                          <FieldDescription>
                            No saved bays yet.{' '}
                            <Button
                              type="button"
                              variant="link"
                              onClick={() => {
                                onClose()
                                onOpenWorkshopSetup()
                              }}
                              className="h-auto p-0 text-xs text-[#175441]"
                            >
                              Add in Settings
                            </Button>
                          </FieldDescription>
                        )}
                      </>
                    )}
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="jc-tech">
                      Assigned Technician
                    </FieldLabel>
                    {workshopTechnicians.length > 0 ? (
                      <Select
                        value={values.assignedTechnician || NONE_SENTINEL}
                        onValueChange={(val) =>
                          setFieldValue(
                            'assignedTechnician',
                            val === NONE_SENTINEL ? '' : val,
                          )
                        }
                      >
                        <SelectTrigger id="jc-tech">
                          <SelectValue placeholder="Select technician..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectLabel>Workshop Technicians</SelectLabel>
                            <SelectItem value={NONE_SENTINEL}>
                              Unassigned
                            </SelectItem>
                            {workshopTechnicians.map((tech) => (
                              <SelectItem key={tech.id} value={tech.name}>
                                {tech.name} &middot; {tech.specialization} (
                                {tech.status})
                              </SelectItem>
                            ))}
                            {values.assignedTechnician &&
                              !workshopTechnicians.some(
                                (t) => t.name === values.assignedTechnician,
                              ) && (
                                <SelectItem value={values.assignedTechnician}>
                                  {values.assignedTechnician}
                                </SelectItem>
                              )}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    ) : (
                      <>
                        <Input
                          id="jc-tech"
                          value={values.assignedTechnician}
                          onChange={(e) =>
                            setFieldValue('assignedTechnician', e.target.value)
                          }
                          placeholder="Technician name"
                        />
                        {onOpenWorkshopSetup && (
                          <FieldDescription>
                            No mechanics saved yet.{' '}
                            <Button
                              type="button"
                              variant="link"
                              onClick={() => {
                                onClose()
                                onOpenWorkshopSetup()
                              }}
                              className="h-auto p-0 text-xs text-[#175441]"
                            >
                              Add in Settings
                            </Button>
                          </FieldDescription>
                        )}
                      </>
                    )}
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="jc-advisor">
                      Service Advisor
                    </FieldLabel>
                    {advisorOptions.length > 0 ? (
                      <Select
                        value={values.serviceAdvisor || NONE_SENTINEL}
                        onValueChange={(val) =>
                          setFieldValue(
                            'serviceAdvisor',
                            val === NONE_SENTINEL ? '' : val,
                          )
                        }
                      >
                        <SelectTrigger id="jc-advisor">
                          <SelectValue placeholder="Select advisor..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectLabel>ERP Service Advisors</SelectLabel>
                            <SelectItem value={NONE_SENTINEL}>
                              Unassigned
                            </SelectItem>
                            {advisorOptions.map((adv) => (
                              <SelectItem key={adv.name} value={adv.name}>
                                {adv.name} ({adv.role})
                              </SelectItem>
                            ))}
                            {values.serviceAdvisor &&
                              !advisorOptions.some(
                                (a) => a.name === values.serviceAdvisor,
                              ) && (
                                <SelectItem value={values.serviceAdvisor}>
                                  {values.serviceAdvisor}
                                </SelectItem>
                              )}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        id="jc-advisor"
                        value={values.serviceAdvisor}
                        onChange={(e) =>
                          setFieldValue('serviceAdvisor', e.target.value)
                        }
                        placeholder="Advisor name"
                      />
                    )}
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="jc-status">Workflow Status</FieldLabel>
                    <Select
                      value={values.status}
                      onValueChange={(val) =>
                        setFieldValue('status', val as JobCardWorkflowStatus)
                      }
                    >
                      <SelectTrigger id="jc-status">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectLabel>Workflow Stage</SelectLabel>
                          {JOB_CARD_STATUSES.map((s) => (
                            <SelectItem key={s} value={s}>
                              {s}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
              </FieldSet>
            </CardContent>
          </Card>

          {/* Group 4: Complaints & Inspection Notes */}
          <Card className="border-border/80 shadow-none">
            <CardHeader className="px-4 py-3">
              <CardTitle className="text-sm font-semibold">
                Complaints &amp; Inspection Notes
              </CardTitle>
            </CardHeader>
            <Separator />
            <CardContent className="p-4">
              <FieldSet>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="jc-complaints">
                      Customer Complaints / Requested Work *
                    </FieldLabel>
                    <Textarea
                      id="jc-complaints"
                      rows={3}
                      value={values.complaints}
                      onChange={(e) =>
                        setFieldValue('complaints', e.target.value)
                      }
                      onBlur={() => handleFieldBlur('complaints')}
                      placeholder="Describe vehicle issues, vibrations, periodic service scope, etc."
                      aria-invalid={Boolean(errors.complaints)}
                    />
                    <FieldError>{errors.complaints}</FieldError>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="jc-notes">
                      Advisor Inspection Notes
                    </FieldLabel>
                    <Textarea
                      id="jc-notes"
                      rows={3}
                      value={values.advisorNotes}
                      onChange={(e) =>
                        setFieldValue('advisorNotes', e.target.value)
                      }
                      placeholder="Pre-service visual inspection, scratches, valuables removed, remarks..."
                    />
                  </Field>
                </div>
              </FieldSet>
            </CardContent>
          </Card>

          {/* Group 5: Labour & Spare Parts Checklist */}
          <Card className="border-border/80 shadow-none">
            <CardHeader className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-sm font-semibold">
                  Service Tasks &amp; Parts Estimate
                </CardTitle>
                <CardDescription className="text-xs">
                  Add labour jobs, inspections, or spare parts for workshop tracking.
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={presetPickerValue || NONE_SENTINEL}
                  onValueChange={(val) => {
                    if (val !== NONE_SENTINEL) handleAddPresetTask(val)
                  }}
                >
                  <SelectTrigger
                    aria-label="Quick add preset service"
                    className="h-9 w-[230px] text-xs"
                  >
                    <SelectValue placeholder="+ Quick Add Service Preset..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectLabel>Service Presets</SelectLabel>
                      <SelectItem value={NONE_SENTINEL}>
                        + Quick Add Service Preset...
                      </SelectItem>
                      {SERVICE_PRESETS.map((preset) => (
                        <SelectItem key={preset.name} value={preset.name}>
                          {preset.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setValues((prev) => ({
                      ...prev,
                      tasks: [...prev.tasks, createEmptyTask()],
                    }))
                  }
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  Add Task Row
                </Button>
              </div>
            </CardHeader>
            <Separator />
            <CardContent className="p-4">
              <FieldLegend className="sr-only">
                Service Tasks and Parts
              </FieldLegend>

              <div
                className={
                  parts.length > 0
                    ? 'mb-2 hidden items-center gap-2.5 px-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground md:grid md:grid-cols-[1.35fr_120px_150px_72px_125px_100px_36px]'
                    : 'mb-2 hidden items-center gap-2.5 px-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground md:grid md:grid-cols-[1.5fr_130px_76px_130px_104px_36px]'
                }
              >
                <span>Task / Part Description</span>
                <span>Category</span>
                {parts.length > 0 && <span>Linked Part</span>}
                <span>Qty</span>
                <span>Unit Amount (₹)</span>
                <span className="text-right">Line Total</span>
                <span className="sr-only">Remove</span>
              </div>

              <div className="flex flex-col gap-2.5">
                {values.tasks.map((task) => {
                  const rowError = errors.tasks?.[task.id]
                  const lineTotal =
                    Math.max(1, Number(task.quantity) || 1) *
                    Math.max(0, Number(task.unitCost) || 0)
                  return (
                    <div
                      key={task.id}
                      className="flex flex-col gap-1.5 rounded-lg border border-border/70 bg-card p-3 md:p-2.5"
                    >
                      <div
                        className={
                          parts.length > 0
                            ? 'grid grid-cols-1 items-center gap-2.5 md:grid-cols-[1.35fr_120px_150px_72px_125px_100px_36px]'
                            : 'grid grid-cols-1 items-center gap-2.5 md:grid-cols-[1.5fr_130px_76px_130px_104px_36px]'
                        }
                      >
                        <div>
                          <span className="mb-1 block text-xs font-medium text-muted-foreground md:hidden">
                            Task / Part Description
                          </span>
                          <Input
                            aria-label="Task or part title"
                            value={task.title}
                            onChange={(e) =>
                              updateTaskRow(task.id, { title: e.target.value })
                            }
                            placeholder="Task description or part name"
                            className="h-9 text-sm"
                            aria-invalid={Boolean(rowError)}
                          />
                        </div>

                        <div>
                          <span className="mb-1 block text-xs font-medium text-muted-foreground md:hidden">
                            Category
                          </span>
                          <Select
                            value={task.category}
                            onValueChange={(val) =>
                              updateTaskRow(task.id, {
                                category: val as JobCardTaskCategory,
                              })
                            }
                          >
                            <SelectTrigger
                              aria-label="Task category"
                              className="h-9 text-sm"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {JOB_CARD_TASK_CATEGORIES.map((cat) => (
                                <SelectItem key={cat} value={cat}>
                                  {cat}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        {parts.length > 0 && (
                          <div>
                            <span className="mb-1 block text-xs font-medium text-muted-foreground md:hidden">
                              Linked Part
                            </span>
                            <Select
                              value={task.partId || NONE_SENTINEL}
                              onValueChange={(val) =>
                                handleSelectSparePartForTask(task.id, val)
                              }
                            >
                              <SelectTrigger
                                aria-label="Link spare part"
                                className="h-9 text-sm"
                              >
                                <SelectValue placeholder="Link part (opt)" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value={NONE_SENTINEL}>
                                  No Linked Part
                                </SelectItem>
                                {parts.map((part) => (
                                  <SelectItem key={part.id} value={part.id}>
                                    {part.name} (₹{part.sellingPrice})
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}

                        <div>
                          <span className="mb-1 block text-xs font-medium text-muted-foreground md:hidden">
                            Qty
                          </span>
                          <Input
                            type="number"
                            min={1}
                            aria-label="Quantity"
                            value={task.quantity}
                            onChange={(e) =>
                              updateTaskRow(task.id, {
                                quantity: Math.max(
                                  1,
                                  Number(e.target.value) || 1,
                                ),
                              })
                            }
                            className="h-9 px-2.5 text-sm tabular-nums"
                          />
                        </div>

                        <div>
                          <span className="mb-1 block text-xs font-medium text-muted-foreground md:hidden">
                            Unit Amount (₹)
                          </span>
                          <div className="relative">
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm font-medium text-muted-foreground"
                            >
                              ₹
                            </span>
                            <Input
                              type="number"
                              min={0}
                              step="any"
                              aria-label="Unit cost in INR"
                              value={task.unitCost === 0 ? '' : task.unitCost}
                              onChange={(e) => {
                                const raw = e.target.value
                                updateTaskRow(task.id, {
                                  unitCost:
                                    raw === ''
                                      ? 0
                                      : Math.max(0, Number(raw) || 0),
                                })
                              }}
                              placeholder="0"
                              className="h-9 pl-6 pr-2.5 text-sm tabular-nums"
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between md:justify-end">
                          <span className="text-xs font-medium text-muted-foreground md:hidden">
                            Line Total
                          </span>
                          <span className="text-sm font-semibold tabular-nums text-foreground">
                            ₹{lineTotal.toLocaleString('en-IN')}
                          </span>
                        </div>

                        <div className="flex items-center justify-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              setValues((prev) => ({
                                ...prev,
                                tasks:
                                  prev.tasks.length > 1
                                    ? prev.tasks.filter(
                                        (item) => item.id !== task.id,
                                      )
                                    : [createEmptyTask()],
                              }))
                            }
                            aria-label="Remove task row"
                            className="size-8 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </div>
                      <FieldError>{rowError}</FieldError>
                    </div>
                  )
                })}
              </div>

              <Separator className="my-3" />

              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-muted-foreground">
                  Estimated Job Total
                </span>
                <span className="text-base font-bold tabular-nums text-[#175441]">
                  ₹{estimatedCost.toLocaleString('en-IN')}
                </span>
              </div>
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
              {isEditing ? 'Save Changes' : 'Create Job Card'}
            </Button>
          </DialogFooter>
        </FieldGroup>
      </form>
    </>
  )
}
