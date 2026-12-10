import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { AlertCircle, Plus, Trash2 } from 'lucide-react'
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

interface JobCardFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData?: JobCardItem | null
  suggestedJobCardNumber: string
  customers: CustomerRecord[]
  vehicles: VehicleRecord[]
  parts: SparePartRecord[]
  availableBranches: string[]
  technicianSuggestions: string[]
  defaultAdvisorName: string
  onSubmit: (values: JobCardFormValues, existingId?: string) => Promise<void>
}

interface FieldErrors {
  jobCardNumber?: string
  customerName?: string
  customerPhone?: string
  vehicleRegNo?: string
  vehicleModel?: string
  branchName?: string
  checkInDate?: string
  complaints?: string
  submit?: string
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

export function JobCardFormModal({
  open,
  onOpenChange,
  initialData,
  suggestedJobCardNumber,
  customers,
  vehicles,
  parts,
  availableBranches,
  technicianSuggestions,
  defaultAdvisorName,
  onSubmit,
}: JobCardFormModalProps) {
  const isEditing = Boolean(initialData)

  const [jobCardNumber, setJobCardNumber] = useState('')
  const [customerId, setCustomerId] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [vehicleId, setVehicleId] = useState('')
  const [vehicleRegNo, setVehicleRegNo] = useState('')
  const [vehicleModel, setVehicleModel] = useState('')
  const [fuelType, setFuelType] = useState<FuelType>('Petrol')
  const [odometerKm, setOdometerKm] = useState('')
  const [fuelLevel, setFuelLevel] = useState<JobCardFuelLevel>('50%')
  const [branchName, setBranchName] = useState('')
  const [serviceBay, setServiceBay] = useState('')
  const [assignedTechnician, setAssignedTechnician] = useState('')
  const [serviceAdvisor, setServiceAdvisor] = useState('')
  const [priority, setPriority] = useState<JobCardPriority>('Normal')
  const [status, setStatus] = useState<JobCardWorkflowStatus>('Pending Approval')
  const [checkInDate, setCheckInDate] = useState(getTodayIso())
  const [promisedDeliveryDate, setPromisedDeliveryDate] = useState('')
  const [complaints, setComplaints] = useState('')
  const [advisorNotes, setAdvisorNotes] = useState('')
  const [tasks, setTasks] = useState<JobCardTaskItem[]>([])

  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    setErrors({})

    if (initialData) {
      setJobCardNumber(initialData.jobCardNumber)
      setCustomerId(initialData.customerId)
      setCustomerName(initialData.customerName)
      setCustomerPhone(initialData.customerPhone)
      setVehicleId(initialData.vehicleId)
      setVehicleRegNo(initialData.vehicleRegNo)
      setVehicleModel(initialData.vehicleModel)
      setFuelType(initialData.fuelType)
      setOdometerKm(String(initialData.odometerKm || ''))
      setFuelLevel(initialData.fuelLevel)
      setBranchName(initialData.branchName)
      setServiceBay(initialData.serviceBay)
      setAssignedTechnician(initialData.assignedTechnician)
      setServiceAdvisor(initialData.serviceAdvisor)
      setPriority(initialData.priority)
      setStatus(initialData.status)
      setCheckInDate(initialData.checkInDate || getTodayIso())
      setPromisedDeliveryDate(initialData.promisedDeliveryDate)
      setComplaints(initialData.complaints)
      setAdvisorNotes(initialData.advisorNotes)
      setTasks(
        initialData.tasks.length > 0
          ? initialData.tasks.map((t) => ({ ...t }))
          : [createEmptyTask()],
      )
      return
    }

    setJobCardNumber(suggestedJobCardNumber)
    setCustomerId('')
    setCustomerName('')
    setCustomerPhone('')
    setVehicleId('')
    setVehicleRegNo('')
    setVehicleModel('')
    setFuelType('Petrol')
    setOdometerKm('')
    setFuelLevel('50%')
    setBranchName(availableBranches[0] || '')
    setServiceBay('')
    setAssignedTechnician('')
    setServiceAdvisor(defaultAdvisorName || '')
    setPriority('Normal')
    setStatus('Pending Approval')
    setCheckInDate(getTodayIso())
    setPromisedDeliveryDate('')
    setComplaints('')
    setAdvisorNotes('')
    setTasks([createEmptyTask()])
  }, [
    open,
    initialData,
    suggestedJobCardNumber,
    availableBranches,
    defaultAdvisorName,
  ])

  const estimatedCost = useMemo(() => {
    return tasks.reduce(
      (sum, t) =>
        t.title.trim()
          ? sum + Math.max(1, Number(t.quantity) || 1) * (Number(t.unitCost) || 0)
          : sum,
      0,
    )
  }, [tasks])

  const handleSelectCustomer = (selectedId: string) => {
    setCustomerId(selectedId)
    const found = customers.find((c) => c.id === selectedId)
    if (!found) return
    setCustomerName(found.name)
    setCustomerPhone(found.mobile)
    setErrors((prev) => ({
      ...prev,
      customerName: undefined,
      customerPhone: undefined,
    }))
  }

  const handleSelectVehicle = (selectedId: string) => {
    setVehicleId(selectedId)
    const found = vehicles.find((v) => v.id === selectedId)
    if (!found) return
    setVehicleRegNo(found.regNo)
    setVehicleModel(found.model)
    setFuelType(found.fuelType)
    setOdometerKm(String(found.odometerKm || ''))
    if (!customerName.trim() && found.ownerName) {
      setCustomerName(found.ownerName)
    }
    if (!customerPhone.trim() && found.ownerPhone) {
      setCustomerPhone(found.ownerPhone)
    }
    setErrors((prev) => ({
      ...prev,
      vehicleRegNo: undefined,
      vehicleModel: undefined,
    }))
  }

  const handleTaskChange = (
    taskId: string,
    patch: Partial<JobCardTaskItem>,
  ) => {
    setTasks((prev) =>
      prev.map((item) => (item.id === taskId ? { ...item, ...patch } : item)),
    )
  }

  const handleSelectSparePartForTask = (taskId: string, partId: string) => {
    const part = parts.find((p) => p.id === partId)
    if (!part) {
      handleTaskChange(taskId, { partId: '' })
      return
    }
    handleTaskChange(taskId, {
      partId: part.id,
      title: part.name,
      category: 'Spare Part',
      unitCost: part.sellingPrice,
    })
  }

  const handleAddPresetTask = (presetName: string) => {
    if (!presetName) return
    const preset = SERVICE_PRESETS.find((p) => p.name === presetName)
    if (!preset) return
    setTasks((prev) => [
      ...prev.filter((t) => t.title.trim() !== ''),
      {
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: preset.name,
        category: 'Labour',
        partId: '',
        quantity: 1,
        unitCost: preset.unitPrice,
        completed: false,
      },
    ])
  }

  const validate = (): boolean => {
    const next: FieldErrors = {}
    if (!jobCardNumber.trim()) next.jobCardNumber = 'Job card number is required.'
    if (!customerName.trim()) next.customerName = 'Customer name is required.'
    if (!customerPhone.trim()) next.customerPhone = 'Customer phone is required.'
    if (!vehicleRegNo.trim()) {
      next.vehicleRegNo = 'Vehicle registration number is required.'
    }
    if (!vehicleModel.trim()) next.vehicleModel = 'Vehicle model is required.'
    if (!branchName.trim()) next.branchName = 'Branch name is required.'
    if (!checkInDate.trim()) next.checkInDate = 'Check-in date is required.'
    if (!complaints.trim()) {
      next.complaints = 'Please enter customer complaints or service request.'
    }

    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setSubmitting(true)
    setErrors((prev) => ({ ...prev, submit: undefined }))

    try {
      const cleanTasks = tasks.filter((t) => t.title.trim() !== '')
      await onSubmit(
        {
          jobCardNumber: jobCardNumber.trim().toUpperCase(),
          customerId,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          vehicleId,
          vehicleRegNo: vehicleRegNo.trim().toUpperCase(),
          vehicleModel: vehicleModel.trim(),
          fuelType,
          odometerKm,
          fuelLevel,
          branchName: branchName.trim(),
          serviceBay: serviceBay.trim(),
          assignedTechnician: assignedTechnician.trim(),
          serviceAdvisor: serviceAdvisor.trim(),
          priority,
          status,
          checkInDate,
          promisedDeliveryDate,
          complaints: complaints.trim(),
          advisorNotes: advisorNotes.trim(),
          tasks: cleanTasks,
          estimatedCost,
        },
        initialData?.id,
      )
      onOpenChange(false)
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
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

        <form onSubmit={handleFormSubmit} className="flex flex-col gap-5" noValidate>
          {errors.submit && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
              <span>{errors.submit}</span>
            </div>
          )}

          {/* Section 1: Job Card Metadata */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="jc-number">Job Card Number *</Label>
              <Input
                id="jc-number"
                value={jobCardNumber}
                onChange={(e) => setJobCardNumber(e.target.value.toUpperCase())}
                placeholder="JC-26-1001"
                aria-invalid={Boolean(errors.jobCardNumber)}
              />
              {errors.jobCardNumber && (
                <p className="text-xs text-destructive">{errors.jobCardNumber}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="jc-checkin">Check-In Date *</Label>
              <Input
                id="jc-checkin"
                type="date"
                value={checkInDate}
                onChange={(e) => setCheckInDate(e.target.value)}
                aria-invalid={Boolean(errors.checkInDate)}
              />
              {errors.checkInDate && (
                <p className="text-xs text-destructive">{errors.checkInDate}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="jc-delivery">Promised Delivery</Label>
              <Input
                id="jc-delivery"
                type="date"
                value={promisedDeliveryDate}
                onChange={(e) => setPromisedDeliveryDate(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="jc-priority">Priority</Label>
              <SelectField
                id="jc-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as JobCardPriority)}
              >
                {JOB_CARD_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </SelectField>
            </div>
          </div>

          {/* Section 2: Customer & Vehicle Selection */}
          <div className="rounded-lg border border-border/80 bg-muted/20 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-foreground">
                Customer &amp; Vehicle Details
              </h3>
              <div className="flex flex-wrap gap-2">
                {customers.length > 0 && (
                  <SelectField
                    aria-label="Prefill from existing customer"
                    value={customerId}
                    onChange={(e) => handleSelectCustomer(e.target.value)}
                    className="h-8 text-xs"
                  >
                    <option value="">Select CRM Customer...</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.mobile})
                      </option>
                    ))}
                  </SelectField>
                )}

                {vehicles.length > 0 && (
                  <SelectField
                    aria-label="Prefill from registered vehicle"
                    value={vehicleId}
                    onChange={(e) => handleSelectVehicle(e.target.value)}
                    className="h-8 text-xs"
                  >
                    <option value="">Select Registered Vehicle...</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.regNo} · {v.model}
                      </option>
                    ))}
                  </SelectField>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="jc-customer-name">Customer Name *</Label>
                <Input
                  id="jc-customer-name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter customer full name"
                  aria-invalid={Boolean(errors.customerName)}
                />
                {errors.customerName && (
                  <p className="text-xs text-destructive">{errors.customerName}</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="jc-customer-phone">Customer Phone *</Label>
                <Input
                  id="jc-customer-phone"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  aria-invalid={Boolean(errors.customerPhone)}
                />
                {errors.customerPhone && (
                  <p className="text-xs text-destructive">{errors.customerPhone}</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="jc-branch">Service Center / Branch *</Label>
                {availableBranches.length > 0 ? (
                  <SelectField
                    id="jc-branch"
                    value={branchName}
                    onChange={(e) => setBranchName(e.target.value)}
                    aria-invalid={Boolean(errors.branchName)}
                  >
                    <option value="">Select branch...</option>
                    {availableBranches.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </SelectField>
                ) : (
                  <Input
                    id="jc-branch"
                    value={branchName}
                    onChange={(e) => setBranchName(e.target.value)}
                    placeholder="Enter branch / hub name"
                    aria-invalid={Boolean(errors.branchName)}
                  />
                )}
                {errors.branchName && (
                  <p className="text-xs text-destructive">{errors.branchName}</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="jc-reg">Vehicle Registration No *</Label>
                <Input
                  id="jc-reg"
                  value={vehicleRegNo}
                  onChange={(e) => setVehicleRegNo(e.target.value.toUpperCase())}
                  placeholder="MH-12-AB-1234"
                  aria-invalid={Boolean(errors.vehicleRegNo)}
                />
                {errors.vehicleRegNo && (
                  <p className="text-xs text-destructive">{errors.vehicleRegNo}</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="jc-model">Vehicle Make &amp; Model *</Label>
                <Input
                  id="jc-model"
                  value={vehicleModel}
                  onChange={(e) => setVehicleModel(e.target.value)}
                  placeholder="e.g. Hyundai Creta SX"
                  aria-invalid={Boolean(errors.vehicleModel)}
                />
                {errors.vehicleModel && (
                  <p className="text-xs text-destructive">{errors.vehicleModel}</p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="jc-fuel-type">Fuel</Label>
                  <SelectField
                    id="jc-fuel-type"
                    value={fuelType}
                    onChange={(e) => setFuelType(e.target.value as FuelType)}
                  >
                    <option value="Petrol">Petrol</option>
                    <option value="Diesel">Diesel</option>
                    <option value="EV / Hybrid">EV / Hybrid</option>
                    <option value="CNG">CNG</option>
                  </SelectField>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="jc-odo">Odometer</Label>
                  <Input
                    id="jc-odo"
                    type="number"
                    min={0}
                    value={odometerKm}
                    onChange={(e) => setOdometerKm(e.target.value)}
                    placeholder="km"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="jc-fuel-lvl">Level</Label>
                  <SelectField
                    id="jc-fuel-lvl"
                    value={fuelLevel}
                    onChange={(e) =>
                      setFuelLevel(e.target.value as JobCardFuelLevel)
                    }
                  >
                    {JOB_CARD_FUEL_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </SelectField>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Workshop Bay, Technician & Status */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="jc-bay">Service Bay</Label>
              <Input
                id="jc-bay"
                value={serviceBay}
                onChange={(e) => setServiceBay(e.target.value)}
                placeholder="e.g. Bay 03"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="jc-tech">Assigned Technician</Label>
              <Input
                id="jc-tech"
                list="jc-technician-list"
                value={assignedTechnician}
                onChange={(e) => setAssignedTechnician(e.target.value)}
                placeholder="Technician name"
              />
              {technicianSuggestions.length > 0 && (
                <datalist id="jc-technician-list">
                  {technicianSuggestions.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="jc-advisor">Service Advisor</Label>
              <Input
                id="jc-advisor"
                value={serviceAdvisor}
                onChange={(e) => setServiceAdvisor(e.target.value)}
                placeholder="Advisor name"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="jc-status">Workflow Status</Label>
              <SelectField
                id="jc-status"
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as JobCardWorkflowStatus)
                }
              >
                {JOB_CARD_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </SelectField>
            </div>
          </div>

          {/* Section 4: Complaints & Notes */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="jc-complaints">
                Customer Complaints / Requested Work *
              </Label>
              <textarea
                id="jc-complaints"
                rows={3}
                value={complaints}
                onChange={(e) => setComplaints(e.target.value)}
                placeholder="Describe vehicle issues, vibrations, periodic service scope, etc."
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              {errors.complaints && (
                <p className="text-xs text-destructive">{errors.complaints}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="jc-notes">Advisor Inspection Notes</Label>
              <textarea
                id="jc-notes"
                rows={3}
                value={advisorNotes}
                onChange={(e) => setAdvisorNotes(e.target.value)}
                placeholder="Pre-service visual inspection, scratches, valuables removed, remarks..."
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </div>

          {/* Section 5: Labour & Spare Parts Checklist */}
          <div className="rounded-lg border border-border/80 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Service Tasks &amp; Parts Estimate
                </h3>
                <p className="text-xs text-muted-foreground">
                  Add labour jobs, inspections, or spare parts for workshop tracking.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <SelectField
                  aria-label="Quick add preset service"
                  value=""
                  onChange={(e) => handleAddPresetTask(e.target.value)}
                  className="h-8 text-xs"
                >
                  <option value="">+ Quick Add Service Preset...</option>
                  {SERVICE_PRESETS.map((preset) => (
                    <option key={preset.name} value={preset.name}>
                      {preset.name}
                    </option>
                  ))}
                </SelectField>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setTasks((prev) => [...prev, createEmptyTask()])}
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  Add Task Row
                </Button>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  className="grid grid-cols-1 items-center gap-2 rounded-md border border-border/70 bg-card p-2.5 sm:grid-cols-12"
                >
                  <div className="sm:col-span-4">
                    <Input
                      aria-label="Task or part title"
                      value={task.title}
                      onChange={(e) =>
                        handleTaskChange(task.id, { title: e.target.value })
                      }
                      placeholder="Task description or part name"
                      className="h-8 text-xs"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <SelectField
                      aria-label="Task category"
                      value={task.category}
                      onChange={(e) =>
                        handleTaskChange(task.id, {
                          category: e.target.value as JobCardTaskCategory,
                        })
                      }
                      className="h-8 text-xs"
                    >
                      {JOB_CARD_TASK_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </SelectField>
                  </div>

                  <div className="sm:col-span-2">
                    {parts.length > 0 ? (
                      <SelectField
                        aria-label="Link spare part"
                        value={task.partId || ''}
                        onChange={(e) =>
                          handleSelectSparePartForTask(task.id, e.target.value)
                        }
                        className="h-8 text-xs"
                      >
                        <option value="">Link part (opt)</option>
                        {parts.map((part) => (
                          <option key={part.id} value={part.id}>
                            {part.name} (₹{part.sellingPrice})
                          </option>
                        ))}
                      </SelectField>
                    ) : (
                      <Input
                        type="number"
                        min={1}
                        aria-label="Quantity"
                        value={task.quantity}
                        onChange={(e) =>
                          handleTaskChange(task.id, {
                            quantity: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        placeholder="Qty"
                        className="h-8 text-xs"
                      />
                    )}
                  </div>

                  {parts.length > 0 && (
                    <div className="sm:col-span-1">
                      <Input
                        type="number"
                        min={1}
                        aria-label="Quantity"
                        value={task.quantity}
                        onChange={(e) =>
                          handleTaskChange(task.id, {
                            quantity: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="h-8 text-xs"
                      />
                    </div>
                  )}

                  <div className={parts.length > 0 ? 'sm:col-span-2' : 'sm:col-span-3'}>
                    <Input
                      type="number"
                      min={0}
                      aria-label="Unit cost in INR"
                      value={task.unitCost}
                      onChange={(e) =>
                        handleTaskChange(task.id, {
                          unitCost: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      placeholder="Cost (₹)"
                      className="h-8 text-xs"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-1 sm:col-span-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        setTasks((prev) =>
                          prev.length > 1
                            ? prev.filter((item) => item.id !== task.id)
                            : [createEmptyTask()],
                        )
                      }
                      aria-label="Remove task row"
                      className="size-8 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-3 text-sm">
              <span className="font-medium text-muted-foreground">
                Estimated Job Total
              </span>
              <span className="text-base font-bold tabular-nums text-[#175441]">
                ₹{estimatedCost.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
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
        </form>
      </DialogContent>
    </Dialog>
  )
}
