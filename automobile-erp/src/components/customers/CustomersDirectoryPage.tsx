import { useMemo, useState } from 'react'
import {
  CarFront,
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  Mail,
  MapPin,
  Phone,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  Users,
} from 'lucide-react'
import { CustomerFormModal } from '@/components/crm/CustomerFormModal'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { DataTablePagination } from '@/components/ui/data-table-pagination'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useDebounce } from '@/hooks/use-debounce'
import { useServerFilteredList } from '@/hooks/use-server-filtered-list'
import { buildListQuery } from '@/lib/list-query'
import type {
  CustomerFormValues,
  CustomerGender,
  CustomerRecord,
} from '@/types/crm'
import type { InvoiceRecord } from '@/types/invoices'
import type { VehicleRecord } from '@/types/vehicles'
import type { VehicleSaleItem } from '@/types/vehicle-sales'

type CustomerSourceTag = 'Vehicle Management' | 'Vehicle Sales' | 'Converted Lead'

interface UnifiedCustomerEntry {
  key: string
  name: string
  phone: string
  email: string
  city: string
  billingAddress: string
  gstin: string
  sources: CustomerSourceTag[]
  vehicles: VehicleRecord[]
  sales: VehicleSaleItem[]
  crmRecord?: CustomerRecord
  invoices: InvoiceRecord[]
}

interface CustomerDirectoryRecords {
  crmLeads: CustomerRecord[]
  crmLookup: CustomerRecord[]
  vehicles: VehicleRecord[]
  vehicleSales: VehicleSaleItem[]
}

const EMPTY_CUSTOMER_DIRECTORY_RECORDS: CustomerDirectoryRecords = {
  crmLeads: [],
  crmLookup: [],
  vehicles: [],
  vehicleSales: [],
}

interface CustomersDirectoryPageProps {
  crmLeads: CustomerRecord[]
  vehicles: VehicleRecord[]
  vehicleSales: VehicleSaleItem[]
  invoices: InvoiceRecord[]
  globalSearchQuery?: string
  onFilterDirectory: (query: string) => Promise<CustomerDirectoryRecords>
  onCustomersChange?: React.Dispatch<React.SetStateAction<CustomerRecord[]>>
  onCreateCustomer?: (values: CustomerFormValues) => Promise<CustomerRecord>
}

function normalizePhone(val: string): string {
  return val.replace(/\D/g, '')
}

function makeCustomerKey(name: string, phone: string): string {
  const digits = normalizePhone(phone)
  if (digits.length >= 7) return `ph:${digits.slice(-10)}`
  return `nm:${name.trim().toLowerCase()}`
}

function getSourceVariant(src: CustomerSourceTag) {
  switch (src) {
    case 'Vehicle Management':
      return 'info'
    case 'Vehicle Sales':
      return 'success'
    case 'Converted Lead':
      return 'warning'
  }
}

export function CustomersDirectoryPage({
  crmLeads,
  vehicles,
  vehicleSales,
  invoices,
  globalSearchQuery = '',
  onFilterDirectory,
  onCustomersChange,
  onCreateCustomer,
}: CustomersDirectoryPageProps) {
  const [searchInput, setSearchInput] = useState('')
  const [sourceFilter, setSourceFilter] = useState<'All' | CustomerSourceTag>(
    'All',
  )
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [viewingKey, setViewingKey] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const debouncedSearch = useDebounce(searchInput, 250)
  const debouncedGlobal = useDebounce(globalSearchQuery, 250)
  const effectiveSearch = (debouncedSearch || debouncedGlobal).trim().toLowerCase()
  const filterQuery = buildListQuery({
    search: effectiveSearch,
    source: sourceFilter,
  })
  const sourceRecords = useMemo(
    () => ({ crmLeads, crmLookup: crmLeads, vehicles, vehicleSales }),
    [crmLeads, vehicles, vehicleSales],
  )
  const { items: directoryResults, error: filterError } =
    useServerFilteredList(sourceRecords, filterQuery, onFilterDirectory)
  const directoryRecords = directoryResults ?? EMPTY_CUSTOMER_DIRECTORY_RECORDS

  const unifiedCustomers = useMemo<UnifiedCustomerEntry[]>(() => {
    const map = new Map<string, UnifiedCustomerEntry>()
    const {
      crmLeads: filteredCrmLeads,
      crmLookup,
      vehicles: filteredVehicles,
      vehicleSales: filteredVehicleSales,
    } = directoryRecords

    const findMatchingCrm = (
      name: string,
      phone: string,
      crmId?: string,
    ): CustomerRecord | undefined => {
      if (crmId) {
        const byId = crmLookup.find((c) => c.id === crmId)
        if (byId) return byId
      }
      const digits = normalizePhone(phone)
      if (digits) {
        const byPhone = crmLookup.find(
          (c) => normalizePhone(c.mobile) === digits,
        )
        if (byPhone) return byPhone
      }
      return crmLookup.find(
        (c) => c.name.trim().toLowerCase() === name.trim().toLowerCase(),
      )
    }

    const ensureEntry = (
      name: string,
      phone: string,
      email = '',
      branchFallback = '',
      crmMatch?: CustomerRecord,
    ): UnifiedCustomerEntry | null => {
      if (!name.trim()) return null
      const key = makeCustomerKey(name, phone || crmMatch?.mobile || '')
      const existing = map.get(key)
      if (existing) {
        if (!existing.phone && phone) existing.phone = phone
        if (!existing.email && (email || crmMatch?.email)) {
          existing.email = email || crmMatch?.email || ''
        }
        if (!existing.crmRecord && crmMatch) {
          existing.crmRecord = crmMatch
          existing.city = crmMatch.city || existing.city
          existing.gstin = crmMatch.gstin || existing.gstin
          existing.billingAddress = crmMatch.billingAddress
            ? `${crmMatch.billingAddress}, ${crmMatch.billingCity}, ${crmMatch.billingCountry} - ${crmMatch.billingPincode}`
            : existing.billingAddress
        }
        return existing
      }

      const created: UnifiedCustomerEntry = {
        key,
        name: name.trim(),
        phone: phone.trim() || crmMatch?.mobile || '',
        email: email.trim() || crmMatch?.email || '',
        city: crmMatch?.city || branchFallback || '',
        billingAddress: crmMatch?.billingAddress
          ? `${crmMatch.billingAddress}, ${crmMatch.billingCity}, ${crmMatch.billingCountry} - ${crmMatch.billingPincode}`
          : branchFallback,
        gstin: crmMatch?.gstin || '',
        sources: [],
        vehicles: [],
        sales: [],
        crmRecord: crmMatch,
        invoices: [],
      }
      map.set(key, created)
      return created
    }

    // 1. Add customers from Vehicle Management
    for (const v of filteredVehicles) {
      const crmMatch = findMatchingCrm(v.ownerName, v.ownerPhone)
      const entry = ensureEntry(v.ownerName, v.ownerPhone, '', '', crmMatch)
      if (!entry) continue
      if (!entry.sources.includes('Vehicle Management')) {
        entry.sources.push('Vehicle Management')
      }
      entry.vehicles.push(v)
    }

    // 2. Add customers from Vehicle Sales
    for (const sale of filteredVehicleSales) {
      if (sale.saleStage === 'Cancelled') continue
      const crmMatch = findMatchingCrm(
        sale.customerName,
        sale.customerPhone,
        sale.customerId,
      )
      const entry = ensureEntry(
        sale.customerName,
        sale.customerPhone,
        sale.customerEmail,
        sale.branchName,
        crmMatch,
      )
      if (!entry) continue
      if (!entry.sources.includes('Vehicle Sales')) {
        entry.sources.push('Vehicle Sales')
      }
      entry.sales.push(sale)
    }

    // 3. Add Converted CRM Leads
    for (const lead of filteredCrmLeads) {
      if (sourceFilter !== 'All' && sourceFilter !== 'Converted Lead') continue
      if (lead.leadStatus !== 'Converted') continue
      const entry = ensureEntry(lead.name, lead.mobile, lead.email, lead.city, lead)
      if (!entry) continue
      if (!entry.sources.includes('Converted Lead')) {
        entry.sources.push('Converted Lead')
      }
    }

    // Link invoices for detail inspection
    for (const entry of map.values()) {
      entry.invoices = invoices.filter(
        (inv) =>
          inv.customerName.trim().toLowerCase() === entry.name.toLowerCase() ||
          (entry.crmRecord && inv.customerId === entry.crmRecord.id),
      )
    }

    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name))
  }, [directoryRecords, invoices, sourceFilter])

  const filteredCustomers = unifiedCustomers

  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedCustomers = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredCustomers.slice(start, start + pageSize)
  }, [filteredCustomers, safePage, pageSize])

  const viewingCustomer = useMemo(
    () => unifiedCustomers.find((c) => c.key === viewingKey) ?? null,
    [unifiedCustomers, viewingKey],
  )

  const stats = useMemo(() => {
    const vehicleCustomers = new Set<string>()
    const saleCustomers = new Set<string>()
    const convertedCustomers = new Set<string>()
    const findMatchingCrm = (name: string, phone: string, crmId?: string) => {
      if (crmId) {
        const byId = crmLeads.find((customer) => customer.id === crmId)
        if (byId) return byId
      }
      const digits = normalizePhone(phone)
      if (digits) {
        const byPhone = crmLeads.find(
          (customer) => normalizePhone(customer.mobile) === digits,
        )
        if (byPhone) return byPhone
      }
      return crmLeads.find(
        (customer) =>
          customer.name.trim().toLowerCase() === name.trim().toLowerCase(),
      )
    }
    for (const vehicle of vehicles) {
      if (vehicle.ownerName.trim()) {
        const crmMatch = findMatchingCrm(vehicle.ownerName, vehicle.ownerPhone)
        vehicleCustomers.add(
          makeCustomerKey(
            vehicle.ownerName,
            vehicle.ownerPhone || crmMatch?.mobile || '',
          ),
        )
      }
    }
    for (const sale of vehicleSales) {
      if (sale.saleStage !== 'Cancelled' && sale.customerName.trim()) {
        const crmMatch = findMatchingCrm(
          sale.customerName,
          sale.customerPhone,
          sale.customerId,
        )
        saleCustomers.add(
          makeCustomerKey(
            sale.customerName,
            sale.customerPhone || crmMatch?.mobile || '',
          ),
        )
      }
    }
    for (const lead of crmLeads) {
      if (lead.leadStatus === 'Converted' && lead.name.trim()) {
        convertedCustomers.add(makeCustomerKey(lead.name, lead.mobile))
      }
    }
    const allCustomers = new Set([
      ...vehicleCustomers,
      ...saleCustomers,
      ...convertedCustomers,
    ])
    return {
      total: allCustomers.size,
      fromVehicles: vehicleCustomers.size,
      fromSales: saleCustomers.size,
      fromConverted: convertedCustomers.size,
    }
  }, [crmLeads, vehicles, vehicleSales])

  const hasFilters = Boolean(searchInput) || sourceFilter !== 'All'

  const handleSubmitCustomer = async (values: CustomerFormValues) => {
    if (onCreateCustomer) {
      const created = await onCreateCustomer({
        ...values,
        leadStatus: 'Converted',
      })
      setCurrentPage(1)
      setToastMessage(`Added new customer ${created.name}.`)
      return
    }
    if (!onCustomersChange) return
    const nextNum =
      crmLeads.reduce((max, item) => {
        const num = Number(item.id.replace(/\D/g, ''))
        return Number.isNaN(num) ? max : Math.max(max, num)
      }, 1000) + 1
    const newRecord: CustomerRecord = {
      id: `CUST-${nextNum}`,
      ...values,
      gender: values.gender as CustomerGender,
      leadStatus: 'Converted',
      vehiclesCount: 0,
      lastVisit: 'Today',
    }
    onCustomersChange((prev) => [newRecord, ...prev])
    setCurrentPage(1)
    setToastMessage(`Added new customer ${values.name} (${newRecord.id}).`)
  }

  return (
    <div className="flex flex-col gap-5">
      {filterError && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
          {filterError}
        </div>
      )}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Customers
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Unified customer directory automatically synced from Vehicle
            Management, Vehicle Sales, and Converted CRM Leads.
          </p>
        </div>

        {(onCreateCustomer || onCustomersChange) && (
          <Button
            type="button"
            onClick={() => setFormOpen(true)}
            className="w-fit bg-[#175441] font-medium text-white hover:bg-[#114233]"
          >
            <Plus className="size-4" aria-hidden="true" />
            Add Customer
          </Button>
        )}
      </div>

      {toastMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-700" aria-hidden="true" />
            {toastMessage}
          </span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-emerald-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Total Customers
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
              {stats.total}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Vehicle Management Owners
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-sky-700">
              {stats.fromVehicles}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Vehicle Sales Buyers
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-[#175441]">
              {stats.fromSales}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Converted CRM Leads
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-amber-600">
              {stats.fromConverted}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters & Table */}
      <Card className="border-border/80">
        <CardHeader className="px-4 pt-4 pb-3 sm:px-5">
          <CardTitle>Active Customer Accounts</CardTitle>
          <CardDescription>
            Every customer registered via Vehicle Management, Vehicle Sales, or
            converted from CRM &amp; Leads appears here automatically.
          </CardDescription>
        </CardHeader>
        <Separator />
        <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <Field className="lg:col-span-6">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value)
                    setCurrentPage(1)
                  }}
                  placeholder="Search customer name, phone, email, reg no, deal #..."
                  className="pl-9"
                />
              </div>
            </Field>

            <Field className="lg:col-span-4">
              <Select
                value={sourceFilter}
                onValueChange={(val) => {
                  setSourceFilter(val as 'All' | CustomerSourceTag)
                  setCurrentPage(1)
                }}
              >
                <SelectTrigger aria-label="Filter by customer source">
                  <SelectValue placeholder="All Sources" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Sources</SelectItem>
                  <SelectItem value="Vehicle Management">
                    Vehicle Management
                  </SelectItem>
                  <SelectItem value="Vehicle Sales">Vehicle Sales</SelectItem>
                  <SelectItem value="Converted Lead">Converted Lead</SelectItem>
                </SelectContent>
              </Select>
            </Field>

            <div className="flex items-center justify-end lg:col-span-2">
              {hasFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchInput('')
                    setSourceFilter('All')
                    setCurrentPage(1)
                  }}
                >
                  <RotateCcw className="size-3.5" />
                  Reset
                </Button>
              )}
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Vehicles &amp; Sales</TableHead>
                <TableHead>City / Branch</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedCustomers.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-10 text-center text-sm text-muted-foreground"
                  >
                    <div className="flex flex-col items-center gap-2">
                      <Users className="size-7 text-muted-foreground/60" />
                      <span>
                        {unifiedCustomers.length === 0
                          ? 'No customers yet. Add a vehicle in Vehicle Management, record a deal in Vehicle Sales, or mark a CRM lead as Converted.'
                          : 'No customers match your current search or source filter.'}
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedCustomers.map((cust) => (
                  <TableRow
                    key={cust.key}
                    onClick={() => setViewingKey(cust.key)}
                    className="cursor-pointer"
                  >
                    <TableCell>
                      <div className="font-semibold text-foreground">
                        {cust.name}
                      </div>
                      {cust.crmRecord?.id && (
                        <div className="font-mono text-xs text-primary">
                          {cust.crmRecord.id}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium tabular-nums text-foreground">
                        {cust.phone || '—'}
                      </div>
                      {cust.email && (
                        <div className="text-xs text-muted-foreground">
                          {cust.email}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {cust.sources.map((src) => (
                          <Badge key={src} variant={getSourceVariant(src)}>
                            {src}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-0.5 text-xs">
                        {cust.vehicles.map((v) => (
                          <span key={v.id} className="text-foreground">
                            <strong className="font-mono">{v.regNo}</strong>{' '}
                            &middot; {v.model}
                          </span>
                        ))}
                        {cust.sales.map((s) => (
                          <span key={s.id} className="text-[#175441]">
                            <strong className="font-mono">
                              {s.dealNumber}
                            </strong>{' '}
                            &middot; {s.vehicleMake} {s.vehicleModel} (
                            {s.saleStage})
                          </span>
                        ))}
                        {cust.vehicles.length === 0 &&
                          cust.sales.length === 0 && (
                            <span className="text-muted-foreground">
                              Converted CRM Account
                            </span>
                          )}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {cust.city || '—'}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`View ${cust.name}`}
                        onClick={(e) => {
                          e.stopPropagation()
                          setViewingKey(cust.key)
                        }}
                        className="size-8 text-muted-foreground hover:text-primary"
                      >
                        <Eye className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          <DataTablePagination
            currentPage={safePage}
            totalPages={totalPages}
            pageSize={pageSize}
            totalItems={filteredCustomers.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize)
              setCurrentPage(1)
            }}
            itemLabel="customers"
          />
        </CardContent>
      </Card>

      {/* Customer 360 Detail Dialog */}
      <Dialog
        open={Boolean(viewingCustomer)}
        onOpenChange={(open) => {
          if (!open) setViewingKey(null)
        }}
      >
        <DialogContent
          className="max-w-2xl"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          {viewingCustomer && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 pr-6">
                  <DialogTitle>{viewingCustomer.name}</DialogTitle>
                  {viewingCustomer.sources.map((src) => (
                    <Badge key={src} variant={getSourceVariant(src)}>
                      {src}
                    </Badge>
                  ))}
                </div>
                <DialogDescription>
                  Complete vehicle ownership, sales deals, and billing history.
                </DialogDescription>
              </DialogHeader>

              <div className="flex flex-col gap-4">
                <Card className="border-border/80 bg-muted/15 shadow-none">
                  <CardContent className="grid grid-cols-1 gap-3 p-4 text-xs sm:grid-cols-2">
                    <div className="flex items-center gap-2">
                      <Phone className="size-4 text-[#175441]" />
                      <div>
                        <p className="text-muted-foreground">Phone</p>
                        <p className="font-semibold text-foreground">
                          {viewingCustomer.phone || 'Not provided'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="size-4 text-[#175441]" />
                      <div>
                        <p className="text-muted-foreground">Email</p>
                        <p className="font-semibold text-foreground">
                          {viewingCustomer.email || 'Not provided'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2 sm:col-span-2">
                      <MapPin className="mt-0.5 size-4 text-[#175441]" />
                      <div>
                        <p className="text-muted-foreground">
                          Address / Branch
                        </p>
                        <p className="font-semibold text-foreground">
                          {viewingCustomer.billingAddress ||
                            viewingCustomer.city ||
                            'Not provided'}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {viewingCustomer.vehicles.length > 0 && (
                  <Card className="border-border/80 shadow-none">
                    <CardHeader className="px-4 py-2.5">
                      <CardTitle className="flex items-center gap-2 text-sm">
                        <CarFront className="size-4 text-[#175441]" />
                        Registered Vehicles ({viewingCustomer.vehicles.length})
                      </CardTitle>
                    </CardHeader>
                    <Separator />
                    <CardContent className="space-y-2 p-3">
                      {viewingCustomer.vehicles.map((v) => (
                        <div
                          key={v.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/70 px-3 py-2 text-xs"
                        >
                          <div>
                            <span className="font-mono font-bold text-[#175441]">
                              {v.regNo}
                            </span>{' '}
                            &bull;{' '}
                            <span className="font-medium text-foreground">
                              {v.model} ({v.year})
                            </span>
                            <div className="text-muted-foreground">
                              {v.fuelType} &bull;{' '}
                              {v.odometerKm.toLocaleString('en-IN')} km
                            </div>
                          </div>
                          <Badge variant="info">{v.serviceStatus}</Badge>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {viewingCustomer.sales.length > 0 && (
                  <Card className="border-border/80 shadow-none">
                    <CardHeader className="px-4 py-2.5">
                      <CardTitle className="flex items-center gap-2 text-sm">
                        <ShoppingBag className="size-4 text-[#175441]" />
                        Vehicle Sale Deals ({viewingCustomer.sales.length})
                      </CardTitle>
                    </CardHeader>
                    <Separator />
                    <CardContent className="space-y-2 p-3">
                      {viewingCustomer.sales.map((s) => (
                        <div
                          key={s.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/70 px-3 py-2 text-xs"
                        >
                          <div>
                            <span className="font-mono font-bold text-[#175441]">
                              {s.dealNumber}
                            </span>{' '}
                            &bull;{' '}
                            <span className="font-medium text-foreground">
                              {s.vehicleMake} {s.vehicleModel} {s.variant}
                            </span>
                            <div className="text-muted-foreground">
                              {s.saleDate} &bull; On-Road ₹
                              {s.onRoadPrice.toLocaleString('en-IN')}
                            </div>
                          </div>
                          <Badge variant="success">{s.saleStage}</Badge>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {viewingCustomer.invoices.length > 0 && (
                  <Card className="border-border/80 shadow-none">
                    <CardHeader className="px-4 py-2.5">
                      <CardTitle className="flex items-center gap-2 text-sm">
                        <FileSpreadsheet className="size-4 text-[#175441]" />
                        Invoices ({viewingCustomer.invoices.length})
                      </CardTitle>
                    </CardHeader>
                    <Separator />
                    <CardContent className="space-y-2 p-3">
                      {viewingCustomer.invoices.map((inv) => (
                        <div
                          key={inv.id}
                          className="flex items-center justify-between rounded-md border border-border/70 px-3 py-2 text-xs"
                        >
                          <span className="font-mono font-semibold text-foreground">
                            {inv.invoiceNumber} ({inv.invoiceDate})
                          </span>
                          <span className="font-bold tabular-nums text-[#175441]">
                            ₹{inv.totalAmount.toLocaleString('en-IN')} ·{' '}
                            {inv.paymentStatus}
                          </span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setViewingKey(null)}
                >
                  Close
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <CustomerFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        onSubmitCustomer={handleSubmitCustomer}
      />
    </div>
  )
}
