import { useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  CarFront,
  FileText,
  Plus,
  Receipt,
  Save,
  Trash2,
  User,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DatePicker } from '@/components/ui/date-picker'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { SelectField } from '@/components/ui/select-field'
import { Spinner } from '@/components/ui/spinner'
import {
  calculateInvoiceSummary,
  calculateLineItemTotals,
  SERVICE_PRESETS,
} from '@/data/invoices-data'
import { getTodayIso } from '@/lib/date-utils'
import { detectInterStateSupply } from '@/lib/invoice-pdf'
import type { CustomerRecord } from '@/types/crm'
import type {
  InvoiceLineItem,
  InvoicePaymentStatus,
  InvoiceRecord,
  InvoiceType,
  PaymentMethod,
} from '@/types/invoices'
import type { JobCardItem } from '@/types/job-cards'
import type { OfficeSettings } from '@/types/settings'
import type { VehicleRecord } from '@/types/vehicles'
import type { VehicleSaleItem } from '@/types/vehicle-sales'

interface CreateInvoiceViewProps {
  customers: CustomerRecord[]
  vehicles: VehicleRecord[]
  vehicleSales?: VehicleSaleItem[]
  jobCards?: JobCardItem[]
  existingInvoices?: InvoiceRecord[]
  availableBranches?: string[]
  officeSettings?: Pick<OfficeSettings, 'gstin' | 'state'>
  suggestedInvoiceNumber: string
  initialDraft?: InvoiceRecord | null
  onCancel: () => void
  onSaveInvoice: (invoice: InvoiceRecord, isDraft: boolean) => void
}

interface SelectableCustomerOption {
  optionId: string
  recordCustomerId: string
  source: 'crm' | 'vehicle-sale' | 'job-card'
  label: string
  name: string
  phone: string
  email: string
  gstin: string
  billingAddress: string
  sale?: VehicleSaleItem
  jobCard?: JobCardItem
  existingInvoice?: InvoiceRecord
}

function splitVehicleBrandModel(fullModel: string): {
  brand: string
  model: string
} {
  const parts = fullModel.trim().split(/\s+/)
  if (parts.length <= 1) {
    return { brand: fullModel, model: '' }
  }
  return {
    brand: parts[0],
    model: parts.slice(1).join(' '),
  }
}

export function CreateInvoiceView({
  customers,
  vehicles,
  vehicleSales = [],
  jobCards = [],
  existingInvoices = [],
  availableBranches = [],
  officeSettings = { gstin: '', state: 'Tamil Nadu' },
  suggestedInvoiceNumber,
  initialDraft,
  onCancel,
  onSaveInvoice,
}: CreateInvoiceViewProps) {
  const [invoiceNumber, setInvoiceNumber] = useState(
    initialDraft?.invoiceNumber ?? suggestedInvoiceNumber,
  )
  const [invoiceType, setInvoiceType] = useState<InvoiceType>(
    initialDraft?.invoiceType ?? 'Service Invoice',
  )
  const [invoiceDate, setInvoiceDate] = useState(
    initialDraft?.invoiceDate ?? getTodayIso(),
  )
  const [branchName, setBranchName] = useState(
    initialDraft?.branchName ?? availableBranches[0] ?? '',
  )

  // Customer selection + prefilled fields
  const [customerId, setCustomerId] = useState(initialDraft?.customerId ?? '')
  const [customerEmail, setCustomerEmail] = useState(
    initialDraft?.customerEmail ?? '',
  )
  const [customerGstin, setCustomerGstin] = useState(
    initialDraft?.customerGstin ?? '',
  )
  const [billingAddress, setBillingAddress] = useState(
    initialDraft?.billingAddress ?? '',
  )

  // Vehicle fields
  const [selectedVehicleId, setSelectedVehicleId] = useState('')
  const [vehicleNumber, setVehicleNumber] = useState(
    initialDraft?.vehicleNumber ?? '',
  )
  const [vehicleBrand, setVehicleBrand] = useState(
    initialDraft?.vehicleBrand ?? '',
  )
  const [vehicleModel, setVehicleModel] = useState(
    initialDraft?.vehicleModel ?? '',
  )

  // Line items
  const [items, setItems] = useState<InvoiceLineItem[]>(
    initialDraft?.items.length
      ? initialDraft.items
      : [
          {
            id: 'li-initial-1',
            serviceName: SERVICE_PRESETS[0].name,
            quantity: 1,
            unitPrice: SERVICE_PRESETS[0].unitPrice,
            discountPct: 0,
            gstPct: SERVICE_PRESETS[0].gstPct,
          },
        ],
  )

  // Payment details
  const [paymentStatus, setPaymentStatus] = useState<InvoicePaymentStatus>(
    initialDraft?.paymentStatus && initialDraft.paymentStatus !== 'Draft'
      ? initialDraft.paymentStatus
      : 'Paid',
  )
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    initialDraft?.paymentMethod ?? 'UPI',
  )
  const [paidAmountInput, setPaidAmountInput] = useState(
    initialDraft ? String(initialDraft.paidAmount) : '',
  )

  const [error, setError] = useState('')
  const [savingMode, setSavingMode] = useState<'draft' | 'final' | null>(null)

  const customerOptions = useMemo<SelectableCustomerOption[]>(() => {
    const normalizePhone = (p: string) => p.replace(/\D/g, '')
    const findCrmMatch = (
      custId: string,
      name: string,
      phone: string,
    ): CustomerRecord | undefined => {
      if (custId) {
        const byId = customers.find((c) => c.id === custId)
        if (byId) return byId
      }
      const digits = normalizePhone(phone)
      if (digits) {
        const byPhone = customers.find(
          (c) => normalizePhone(c.mobile) === digits,
        )
        if (byPhone) return byPhone
      }
      return customers.find(
        (c) => c.name.trim().toLowerCase() === name.trim().toLowerCase(),
      )
    }

    const list: SelectableCustomerOption[] = []

    for (const sale of vehicleSales) {
      if (sale.saleStage === 'Cancelled') continue
      const crmMatch = findCrmMatch(
        sale.customerId,
        sale.customerName,
        sale.customerPhone,
      )
      const optionId = `VS:${sale.id}`
      const expectedVehNo = (sale.vin || sale.dealNumber).trim().toUpperCase()
      const existingInv = existingInvoices.find(
        (inv) =>
          inv.id !== initialDraft?.id &&
          inv.paymentStatus !== 'Draft' &&
          (inv.sourceRef === optionId ||
            (inv.invoiceType === 'Vehicle Sale' &&
              inv.vehicleNumber.trim().toUpperCase() === expectedVehNo)),
      )
      list.push({
        optionId,
        recordCustomerId: crmMatch?.id || sale.customerId || sale.dealNumber,
        source: 'vehicle-sale',
        label: `${sale.customerName} (${sale.dealNumber} · ${sale.vehicleMake} ${sale.vehicleModel})`,
        name: sale.customerName,
        phone: sale.customerPhone,
        email: sale.customerEmail || crmMatch?.email || '',
        gstin: crmMatch?.gstin ?? '',
        billingAddress: crmMatch
          ? `${crmMatch.billingAddress}, ${crmMatch.billingCity}, ${crmMatch.billingCountry} - ${crmMatch.billingPincode}`
          : `${sale.branchName} Showroom Buyer`,
        sale,
        existingInvoice: existingInv,
      })
    }

    for (const c of customers) {
      list.push({
        optionId: c.id,
        recordCustomerId: c.id,
        source: 'crm',
        label: `${c.name} (${c.id})`,
        name: c.name,
        phone: c.mobile,
        email: c.email,
        gstin: c.gstin ?? '',
        billingAddress: `${c.billingAddress}, ${c.billingCity}, ${c.billingCountry} - ${c.billingPincode}`,
      })
    }

    const seenKeys = new Set(
      list.map(
        (o) => `${o.name.trim().toLowerCase()}|${normalizePhone(o.phone)}`,
      ),
    )

    for (const jc of jobCards) {
      if (jc.status === 'Cancelled') continue
      const key = `${jc.customerName.trim().toLowerCase()}|${normalizePhone(jc.customerPhone)}`
      if (seenKeys.has(key)) continue
      seenKeys.add(key)

      const crmMatch = findCrmMatch(
        jc.customerId,
        jc.customerName,
        jc.customerPhone,
      )
      const optionId = `JC:${jc.id}`
      const existingInv = existingInvoices.find(
        (inv) =>
          inv.id !== initialDraft?.id &&
          inv.paymentStatus !== 'Draft' &&
          (inv.sourceRef === optionId ||
            (inv.invoiceType === 'Service Invoice' &&
              inv.vehicleNumber.trim().toUpperCase() ===
                jc.vehicleRegNo.trim().toUpperCase() &&
              inv.customerName.trim().toLowerCase() ===
                jc.customerName.trim().toLowerCase() &&
              inv.invoiceDate === jc.checkInDate)),
      )
      list.push({
        optionId,
        recordCustomerId: crmMatch?.id || jc.customerId || jc.jobCardNumber,
        source: 'job-card',
        label: `${jc.customerName} (${jc.jobCardNumber} · ${jc.vehicleRegNo})`,
        name: jc.customerName,
        phone: jc.customerPhone,
        email: crmMatch?.email ?? '',
        gstin: crmMatch?.gstin ?? '',
        billingAddress: crmMatch
          ? `${crmMatch.billingAddress}, ${crmMatch.billingCity}, ${crmMatch.billingCountry} - ${crmMatch.billingPincode}`
          : `${jc.branchName} Workshop Customer`,
        jobCard: jc,
        existingInvoice: existingInv,
      })
    }

    return list
  }, [customers, vehicleSales, jobCards, existingInvoices, initialDraft?.id])

  const selectedCustomer = useMemo(() => {
    return (
      customerOptions.find(
        (opt) =>
          opt.optionId === customerId || opt.recordCustomerId === customerId,
      ) ?? null
    )
  }, [customerOptions, customerId])

  const saleOptions = useMemo(
    () => customerOptions.filter((o) => o.source === 'vehicle-sale'),
    [customerOptions],
  )
  const crmOptions = useMemo(
    () => customerOptions.filter((o) => o.source === 'crm'),
    [customerOptions],
  )
  const jobCardOptions = useMemo(
    () => customerOptions.filter((o) => o.source === 'job-card'),
    [customerOptions],
  )

  const summary = useMemo(() => calculateInvoiceSummary(items), [items])
  const roundedTotal = Math.round(summary.totalAmount)

  const effectivePaidAmount =
    paymentStatus === 'Paid'
      ? roundedTotal
      : paymentStatus === 'Pending' || paymentStatus === 'Draft'
        ? 0
        : Math.min(roundedTotal, Math.max(0, Number(paidAmountInput) || 0))

  const balanceDue = Math.max(0, roundedTotal - effectivePaidAmount)

  const matchingVehicles = useMemo(() => {
    if (!selectedCustomer) return vehicles
    const owned = vehicles.filter(
      (v) =>
        v.ownerName.toLowerCase() === selectedCustomer.name.toLowerCase(),
    )
    return owned.length > 0 ? owned : vehicles
  }, [vehicles, selectedCustomer])

  const handleSelectCustomer = (nextOptionId: string) => {
    setCustomerId(nextOptionId)
    setError('')
    const found = customerOptions.find(
      (o) =>
        o.optionId === nextOptionId || o.recordCustomerId === nextOptionId,
    )
    if (!found) {
      setCustomerEmail('')
      setCustomerGstin('')
      setBillingAddress('')
      return
    }
    setCustomerEmail(found.email)
    setCustomerGstin(found.gstin)
    setBillingAddress(found.billingAddress)

    if (found.sale) {
      const sale = found.sale
      setInvoiceType('Vehicle Sale')
      if (sale.branchName) setBranchName(sale.branchName)
      setSelectedVehicleId('')
      setVehicleNumber(sale.vin || sale.dealNumber)
      setVehicleBrand(sale.vehicleMake)
      setVehicleModel(
        sale.variant
          ? `${sale.vehicleModel} ${sale.variant}`
          : sale.vehicleModel,
      )

      const saleItems: InvoiceLineItem[] = [
        {
          id: `li-vs-ex-${Date.now()}`,
          serviceName: `${sale.vehicleMake} ${sale.vehicleModel}${sale.variant ? ` (${sale.variant})` : ''} — Ex-Showroom`,
          quantity: 1,
          unitPrice: Math.max(
            0,
            sale.exShowroomPrice - (sale.discountAmount || 0),
          ),
          discountPct: 0,
          gstPct: 0,
        },
      ]
      if (sale.rtoAndRoadTax > 0) {
        saleItems.push({
          id: `li-vs-rto-${Date.now() + 1}`,
          serviceName: 'RTO Registration & Road Tax',
          quantity: 1,
          unitPrice: sale.rtoAndRoadTax,
          discountPct: 0,
          gstPct: 0,
        })
      }
      if (sale.insuranceAmount > 0) {
        saleItems.push({
          id: `li-vs-ins-${Date.now() + 2}`,
          serviceName: 'Vehicle Insurance Coverage',
          quantity: 1,
          unitPrice: sale.insuranceAmount,
          discountPct: 0,
          gstPct: 0,
        })
      }
      if (sale.accessoriesAmount > 0) {
        saleItems.push({
          id: `li-vs-acc-${Date.now() + 3}`,
          serviceName: 'Accessories & Extended Warranty',
          quantity: 1,
          unitPrice: sale.accessoriesAmount,
          discountPct: 0,
          gstPct: 0,
        })
      }
      setItems(saleItems)

      if (sale.bookingAmountPaid >= sale.onRoadPrice && sale.onRoadPrice > 0) {
        setPaymentStatus('Paid')
        setPaidAmountInput(String(sale.onRoadPrice))
      } else if (sale.bookingAmountPaid > 0) {
        setPaymentStatus('Partial')
        setPaidAmountInput(String(sale.bookingAmountPaid))
      } else {
        setPaymentStatus('Pending')
        setPaidAmountInput('0')
      }
      return
    }

    if (found.jobCard) {
      const jc = found.jobCard
      const { brand, model } = splitVehicleBrandModel(jc.vehicleModel)
      setInvoiceType('Service Invoice')
      if (jc.branchName) setBranchName(jc.branchName)
      setSelectedVehicleId('')
      setVehicleNumber(jc.vehicleRegNo)
      setVehicleBrand(brand)
      setVehicleModel(model || jc.vehicleModel)

      if (jc.tasks.length > 0) {
        setItems(
          jc.tasks.map((task, idx) => ({
            id: `li-jc-${Date.now()}-${idx}`,
            serviceName: task.title,
            quantity: task.quantity,
            unitPrice: task.unitCost,
            discountPct: 0,
            gstPct: 18,
          })),
        )
      }
      return
    }

    // Auto-select customer's first matching vehicle if available
    const ownedVehicle = vehicles.find(
      (v) => v.ownerName.toLowerCase() === found.name.toLowerCase(),
    )
    if (ownedVehicle) {
      const { brand, model } = splitVehicleBrandModel(ownedVehicle.model)
      setSelectedVehicleId(ownedVehicle.id)
      setVehicleNumber(ownedVehicle.regNo)
      setVehicleBrand(brand)
      setVehicleModel(model)
    }
  }

  const handleSelectVehicle = (vehId: string) => {
    setSelectedVehicleId(vehId)
    const found = vehicles.find((v) => v.id === vehId)
    if (!found) return
    const { brand, model } = splitVehicleBrandModel(found.model)
    setVehicleNumber(found.regNo)
    setVehicleBrand(brand)
    setVehicleModel(model)
  }

  const handleServicePresetChange = (rowId: string, serviceName: string) => {
    const preset = SERVICE_PRESETS.find((p) => p.name === serviceName)
    setItems((prev) =>
      prev.map((row) =>
        row.id === rowId
          ? {
              ...row,
              serviceName,
              unitPrice: preset ? preset.unitPrice : row.unitPrice,
              gstPct: preset ? preset.gstPct : row.gstPct,
            }
          : row,
      ),
    )
  }

  const updateItemField = <K extends keyof InvoiceLineItem>(
    rowId: string,
    field: K,
    value: InvoiceLineItem[K],
  ) => {
    setItems((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, [field]: value } : row)),
    )
  }

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `li-${Date.now()}-${prev.length}`,
        serviceName: SERVICE_PRESETS[1].name,
        quantity: 1,
        unitPrice: SERVICE_PRESETS[1].unitPrice,
        discountPct: 0,
        gstPct: SERVICE_PRESETS[1].gstPct,
      },
    ])
  }

  const handleRemoveItem = (rowId: string) => {
    if (items.length <= 1) return
    setItems((prev) => prev.filter((row) => row.id !== rowId))
  }

  const handleSave = (isDraft: boolean) => {
    if (savingMode) return
    setError('')

    if (!invoiceNumber.trim()) {
      setError('Invoice number is required.')
      return
    }
    const duplicateNumber = existingInvoices.find(
      (inv) =>
        inv.id !== initialDraft?.id &&
        inv.invoiceNumber.trim().toLowerCase() ===
          invoiceNumber.trim().toLowerCase(),
    )
    if (duplicateNumber) {
      setError(
        `Invoice number ${duplicateNumber.invoiceNumber} already exists. Please use a unique invoice number.`,
      )
      return
    }
    if (!customerId || !selectedCustomer) {
      setError('Please select a customer from the Customer Directory.')
      return
    }
    if (selectedCustomer.existingInvoice) {
      setError(
        `Invoice ${selectedCustomer.existingInvoice.invoiceNumber} has already been created for ${selectedCustomer.label}. Duplicate invoicing is not allowed.`,
      )
      return
    }
    if (!billingAddress.trim()) {
      setError('Customer billing address is required.')
      return
    }
    if (!isDraft) {
      if (!vehicleNumber.trim() || !vehicleBrand.trim() || !vehicleModel.trim()) {
        setError('Vehicle number, brand, and model are required.')
        return
      }
      if (
        items.length === 0 ||
        items.some((it) => !it.serviceName.trim() || it.quantity <= 0 || it.unitPrice <= 0)
      ) {
        setError('Each invoice item must have a service name, quantity > 0, and unit price > 0.')
        return
      }
      if (paymentStatus === 'Partial' && effectivePaidAmount <= 0) {
        setError('Enter a paid amount greater than ₹0 for partial payment.')
        return
      }
    }

    const finalStatus: InvoicePaymentStatus = isDraft ? 'Draft' : paymentStatus
    const finalPaid = isDraft ? 0 : effectivePaidAmount

    const record: InvoiceRecord = {
      id: initialDraft?.id ?? invoiceNumber.trim(),
      invoiceNumber: invoiceNumber.trim(),
      sourceRef:
        selectedCustomer.source !== 'crm'
          ? selectedCustomer.optionId
          : initialDraft?.sourceRef,
      invoiceType,
      invoiceDate,
      branchName,
      customerId: selectedCustomer.recordCustomerId,
      customerName: selectedCustomer.name,
      customerEmail: customerEmail.trim(),
      customerGstin: customerGstin.trim(),
      billingAddress: billingAddress.trim(),
      vehicleNumber: vehicleNumber.trim().toUpperCase(),
      vehicleBrand: vehicleBrand.trim(),
      vehicleModel: vehicleModel.trim(),
      items,
      subtotal: Math.round(summary.subtotal),
      discountAmount: Math.round(summary.discountAmount),
      gstAmount: Math.round(summary.gstAmount),
      totalAmount: roundedTotal,
      paymentStatus: finalStatus,
      paymentMethod,
      paidAmount: finalPaid,
    }

    setSavingMode(isDraft ? 'draft' : 'final')
    window.setTimeout(() => {
      setSavingMode(null)
      onSaveInvoice(record, isDraft)
    }, 350)
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Top Action Bar (only shown in Create Invoice mode) */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={Boolean(savingMode)}
            onClick={onCancel}
            className="gap-1.5"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back
          </Button>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              {initialDraft ? `Edit Draft (${initialDraft.invoiceNumber})` : 'Create Invoice'}
            </h1>
            <p className="text-sm text-muted-foreground">
              Generate GST-compliant workshop or sales billing invoice.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={Boolean(savingMode)}
            onClick={() => handleSave(true)}
            className="gap-1.5"
          >
            {savingMode === 'draft' ? (
              <>
                <Spinner />
                <span>Saving Draft...</span>
              </>
            ) : (
              <>
                <Save className="size-4" aria-hidden="true" />
                <span>Save Draft</span>
              </>
            )}
          </Button>

          <Button
            type="button"
            disabled={Boolean(savingMode)}
            onClick={() => handleSave(false)}
            className="bg-[#175441] font-medium text-white hover:bg-[#114233]"
          >
            {savingMode === 'final' ? (
              <>
                <Spinner />
                <span>Creating Invoice...</span>
              </>
            ) : (
              <>
                <Receipt className="size-4" aria-hidden="true" />
                <span>Create Invoice</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-800"
        >
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}

      {/* 1. Invoice Details */}
      <Card className="border-border/80">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <FileText className="size-4 text-[#175441]" aria-hidden="true" />
            Invoice Details
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="inv-num">Invoice Number *</Label>
            <Input
              id="inv-num"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              className="font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="inv-type">Invoice Type</Label>
            <SelectField
              id="inv-type"
              value={invoiceType}
              onChange={(e) => setInvoiceType(e.target.value as InvoiceType)}
            >
              <option value="Service Invoice">Service Invoice</option>
              <option value="Spare Parts Sale">Spare Parts Sale</option>
              <option value="Vehicle Sale">Vehicle Sale</option>
              <option value="AMC / Insurance">AMC / Insurance</option>
            </SelectField>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="inv-date">Invoice Date</Label>
            <DatePicker
              id="inv-date"
              value={invoiceDate}
              onChange={setInvoiceDate}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="inv-branch">Branch Name</Label>
            <Input
              id="inv-branch"
              list="inv-branch-list"
              placeholder="Enter branch name"
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
            />
            <datalist id="inv-branch-list">
              {availableBranches.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </div>
        </CardContent>
      </Card>

      {/* 2. Customer Details (auto-prefills email, GSTIN, billing address) */}
      <Card className="border-border/80">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <User className="size-4 text-[#175441]" aria-hidden="true" />
            Customer Details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="inv-customer">Select Customer *</Label>
              <Select
                value={selectedCustomer?.optionId || ''}
                onValueChange={handleSelectCustomer}
              >
                <SelectTrigger id="inv-customer">
                  <SelectValue placeholder="Choose customer..." />
                </SelectTrigger>
                <SelectContent>
                  {saleOptions.length > 0 && (
                    <SelectGroup>
                      <SelectLabel>Vehicle Sales Buyers</SelectLabel>
                      {saleOptions.map((opt) => (
                        <SelectItem
                          key={opt.optionId}
                          value={opt.optionId}
                          disabled={Boolean(opt.existingInvoice)}
                        >
                          {opt.label}
                          {opt.existingInvoice
                            ? ` — Already Invoiced (${opt.existingInvoice.invoiceNumber})`
                            : ''}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  )}
                  {crmOptions.length > 0 && (
                    <SelectGroup>
                      <SelectLabel>CRM Customers</SelectLabel>
                      {crmOptions.map((opt) => (
                        <SelectItem key={opt.optionId} value={opt.optionId}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  )}
                  {jobCardOptions.length > 0 && (
                    <SelectGroup>
                      <SelectLabel>Job Card Customers</SelectLabel>
                      {jobCardOptions.map((opt) => (
                        <SelectItem
                          key={opt.optionId}
                          value={opt.optionId}
                          disabled={Boolean(opt.existingInvoice)}
                        >
                          {opt.label}
                          {opt.existingInvoice
                            ? ` — Already Invoiced (${opt.existingInvoice.invoiceNumber})`
                            : ''}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  )}
                  {customerOptions.length === 0 && (
                    <SelectItem value="__empty__" disabled>
                      No customers found in CRM, Vehicle Sales, or Job Cards
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="inv-cust-email">Email Address</Label>
              <Input
                id="inv-cust-email"
                type="email"
                placeholder="Auto-filled on customer selection"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="inv-cust-gstin">Customer GSTIN</Label>
              <Input
                id="inv-cust-gstin"
                placeholder="Auto-filled GSTIN"
                value={customerGstin}
                onChange={(e) => setCustomerGstin(e.target.value.toUpperCase())}
                className="font-mono"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="inv-billing-addr">Billing Address *</Label>
            <Input
              id="inv-billing-addr"
              placeholder="Auto-filled from customer's billing address"
              value={billingAddress}
              onChange={(e) => setBillingAddress(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* 3. Vehicle Section */}
      <Card className="border-border/80">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <CarFront className="size-4 text-[#175441]" aria-hidden="true" />
            Vehicle Details
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="inv-veh-preset">Registered Vehicle (Optional)</Label>
            <SelectField
              id="inv-veh-preset"
              value={selectedVehicleId}
              onChange={(e) => handleSelectVehicle(e.target.value)}
            >
              <option value="">Select registered vehicle...</option>
              {matchingVehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.regNo} — {v.model}
                </option>
              ))}
            </SelectField>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="inv-veh-num">Vehicle Number *</Label>
            <Input
              id="inv-veh-num"
              placeholder="MH-12-TR-4890"
              value={vehicleNumber}
              onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
              className="font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="inv-veh-brand">Brand *</Label>
            <Input
              id="inv-veh-brand"
              placeholder="e.g. Hyundai"
              value={vehicleBrand}
              onChange={(e) => setVehicleBrand(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="inv-veh-model">Model *</Label>
            <Input
              id="inv-veh-model"
              placeholder="e.g. Creta SX (O)"
              value={vehicleModel}
              onChange={(e) => setVehicleModel(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* 4. Invoice Items Section */}
      <Card className="border-border/80">
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
          <CardTitle className="text-base font-semibold">
            Invoice Items (Services &amp; Parts)
          </CardTitle>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddItem}
            className="gap-1.5 text-xs"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Add Item
          </Button>
        </CardHeader>

        <CardContent className="space-y-3">
          {items.map((row, idx) => {
            const line = calculateLineItemTotals(row)
            return (
              <div
                key={row.id}
                className="grid grid-cols-1 items-end gap-3 rounded-lg border border-border/80 bg-muted/20 p-3.5 lg:grid-cols-[2.2fr_0.7fr_1fr_0.8fr_0.8fr_1fr_auto]"
              >
                <div className="space-y-1.5">
                  <Label htmlFor={`item-svc-${row.id}`}>
                    Service / Item #{idx + 1}
                  </Label>
                  {SERVICE_PRESETS.some((p) => p.name === row.serviceName) ? (
                    <SelectField
                      id={`item-svc-${row.id}`}
                      value={row.serviceName}
                      onChange={(e) => {
                        if (e.target.value === '__custom__') {
                          updateItemField(row.id, 'serviceName', '')
                        } else {
                          handleServicePresetChange(row.id, e.target.value)
                        }
                      }}
                      className="h-10 text-sm"
                    >
                      {SERVICE_PRESETS.map((preset) => (
                        <option key={preset.name} value={preset.name}>
                          {preset.name}
                        </option>
                      ))}
                      <option value="__custom__">+ Custom Service / Part</option>
                    </SelectField>
                  ) : (
                    <div className="flex gap-1.5">
                      <Input
                        id={`item-svc-${row.id}`}
                        placeholder="Enter service or part name"
                        value={row.serviceName}
                        onChange={(e) =>
                          updateItemField(row.id, 'serviceName', e.target.value)
                        }
                        className="h-10"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleServicePresetChange(
                            row.id,
                            SERVICE_PRESETS[0].name,
                          )
                        }
                        className="h-10 shrink-0 px-2.5 text-xs"
                      >
                        List
                      </Button>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`item-qty-${row.id}`}>Qty</Label>
                  <Input
                    id={`item-qty-${row.id}`}
                    type="number"
                    min={1}
                    value={row.quantity}
                    onChange={(e) =>
                      updateItemField(
                        row.id,
                        'quantity',
                        Math.max(1, Number(e.target.value) || 1),
                      )
                    }
                    className="h-10"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`item-price-${row.id}`}>Unit Price (₹)</Label>
                  <Input
                    id={`item-price-${row.id}`}
                    type="number"
                    min={0}
                    value={row.unitPrice}
                    onChange={(e) =>
                      updateItemField(
                        row.id,
                        'unitPrice',
                        Math.max(0, Number(e.target.value) || 0),
                      )
                    }
                    className="h-10 font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`item-disc-${row.id}`}>Discount (%)</Label>
                  <Input
                    id={`item-disc-${row.id}`}
                    type="number"
                    min={0}
                    max={100}
                    value={row.discountPct}
                    onChange={(e) =>
                      updateItemField(
                        row.id,
                        'discountPct',
                        Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                      )
                    }
                    className="h-10 font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`item-gst-${row.id}`}>GST (%)</Label>
                  <SelectField
                    id={`item-gst-${row.id}`}
                    value={String(row.gstPct)}
                    onChange={(e) =>
                      updateItemField(row.id, 'gstPct', Number(e.target.value))
                    }
                    className="h-10 text-sm"
                  >
                    <option value="0">0%</option>
                    <option value="5">5%</option>
                    <option value="12">12%</option>
                    <option value="18">18%</option>
                    <option value="28">28%</option>
                  </SelectField>
                </div>

                <div className="space-y-1.5">
                  <Label>Total Amount</Label>
                  <div className="flex h-10 items-center rounded-md border border-border bg-card px-3 font-mono text-sm font-semibold text-[#175441]">
                    ₹{Math.round(line.total).toLocaleString('en-IN')}
                  </div>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={items.length <= 1}
                  aria-label="Remove item"
                  onClick={() => handleRemoveItem(row.id)}
                  className="size-10 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            )
          })}
        </CardContent>
      </Card>

      {/* 5. Payment Details & 6. Invoice Summary */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="border-border/80">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">
              Payment Details
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="pay-status">Payment Status</Label>
              <SelectField
                id="pay-status"
                value={paymentStatus}
                onChange={(e) => {
                  const next = e.target.value as InvoicePaymentStatus
                  setPaymentStatus(next)
                  if (next === 'Paid') {
                    setPaidAmountInput(String(roundedTotal))
                  } else if (next === 'Pending') {
                    setPaidAmountInput('0')
                  }
                }}
              >
                <option value="Paid">Paid</option>
                <option value="Partial">Partial</option>
                <option value="Pending">Pending</option>
              </SelectField>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pay-method">Payment Method</Label>
              <SelectField
                id="pay-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              >
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
                <option value="Cheque">Cheque</option>
              </SelectField>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pay-amount">Paid Amount (₹)</Label>
              <Input
                id="pay-amount"
                type="number"
                min={0}
                max={roundedTotal}
                disabled={paymentStatus !== 'Partial'}
                value={
                  paymentStatus === 'Paid'
                    ? roundedTotal
                    : paymentStatus === 'Pending'
                      ? 0
                      : paidAmountInput
                }
                onChange={(e) => setPaidAmountInput(e.target.value)}
                className="font-mono"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/80 bg-card">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <CardTitle className="text-base font-semibold">
              Invoice Summary
            </CardTitle>
            <Badge
              variant={
                detectInterStateSupply(
                  billingAddress,
                  customerGstin,
                  officeSettings,
                )
                  ? 'info'
                  : 'success'
              }
            >
              {detectInterStateSupply(
                billingAddress,
                customerGstin,
                officeSettings,
              )
                ? 'Inter-State (IGST)'
                : 'Within State (CGST + SGST)'}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            <SummaryRow
              label="Subtotal"
              value={`₹${Math.round(summary.subtotal).toLocaleString('en-IN')}`}
            />
            <SummaryRow
              label="Total Discount"
              value={`- ₹${Math.round(summary.discountAmount).toLocaleString('en-IN')}`}
            />
            {detectInterStateSupply(
              billingAddress,
              customerGstin,
              officeSettings,
            ) ? (
              <SummaryRow
                label="IGST (Inter-State)"
                value={`₹${Math.round(summary.gstAmount).toLocaleString('en-IN')}`}
              />
            ) : (
              <>
                <SummaryRow
                  label="CGST"
                  value={`₹${Math.round(summary.gstAmount / 2).toLocaleString('en-IN')}`}
                />
                <SummaryRow
                  label="SGST"
                  value={`₹${(Math.round(summary.gstAmount) - Math.round(summary.gstAmount / 2)).toLocaleString('en-IN')}`}
                />
              </>
            )}
            <div className="flex items-center justify-between border-t border-border pt-2.5 text-base font-semibold text-foreground">
              <span>Grand Total</span>
              <span className="font-mono text-[#175441]">
                ₹{roundedTotal.toLocaleString('en-IN')}
              </span>
            </div>
            <SummaryRow
              label="Paid Amount"
              value={`₹${effectivePaidAmount.toLocaleString('en-IN')}`}
            />
            <SummaryRow
              label="Balance Due"
              value={`₹${balanceDue.toLocaleString('en-IN')}`}
              highlight={balanceDue > 0}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function SummaryRow({
  label,
  value,
  highlight = false,
}: {
  label: string
  value: string
  highlight?: boolean
}) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={
          highlight
            ? 'font-mono font-semibold text-rose-700'
            : 'font-mono font-medium text-foreground'
        }
      >
        {value}
      </span>
    </div>
  )
}
