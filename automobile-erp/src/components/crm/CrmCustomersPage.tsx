import { useMemo, useState } from 'react'
import { CheckCircle2, Plus, RotateCcw, Search, Users } from 'lucide-react'
import { BookAppointmentModal } from '@/components/appointments/BookAppointmentModal'
import { CustomerDetailsModal } from '@/components/crm/CustomerDetailsModal'
import { CustomerFormModal } from '@/components/crm/CustomerFormModal'
import { CustomersTable } from '@/components/crm/CustomersTable'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTablePagination } from '@/components/ui/data-table-pagination'
import { Input } from '@/components/ui/input'
import { SelectField } from '@/components/ui/select-field'
import { INITIAL_CUSTOMERS } from '@/data/crm-customers-data'
import { useDebounce } from '@/hooks/use-debounce'
import {
  EMPTY_SERVER_LIST,
  useServerFilteredList,
} from '@/hooks/use-server-filtered-list'
import { buildListQuery } from '@/lib/list-query'
import type {
  AppointmentRecord,
  CreateAppointmentValues,
} from '@/types/appointments'
import {
  LEAD_STATUSES,
  type CustomerFormValues,
  type CustomerGender,
  type CustomerRecord,
  type CustomerStatus,
  type LeadStatus,
} from '@/types/crm'

interface CrmCustomersPageProps {
  globalSearchQuery?: string
  customers?: CustomerRecord[]
  appointments?: AppointmentRecord[]
  availableBranches?: string[]
  operatorName?: string
  onCustomersChange?: React.Dispatch<React.SetStateAction<CustomerRecord[]>>
  onCreateCustomer?: (values: CustomerFormValues) => Promise<CustomerRecord>
  onUpdateCustomer?: (
    id: string,
    values: CustomerFormValues,
  ) => Promise<CustomerRecord>
  onUpdateLeadStatus?: (id: string, leadStatus: LeadStatus) => Promise<void>
  onBookAppointment?: (values: CreateAppointmentValues) => Promise<void>
  onFilterCustomers: (query: string) => Promise<CustomerRecord[]>
}

export function CrmCustomersPage({
  globalSearchQuery = '',
  customers: controlledCustomers,
  appointments = [],
  availableBranches = [],
  operatorName = '',
  onCustomersChange,
  onCreateCustomer,
  onUpdateCustomer,
  onUpdateLeadStatus,
  onBookAppointment,
  onFilterCustomers,
}: CrmCustomersPageProps) {
  const [internalCustomers, setInternalCustomers] =
    useState<CustomerRecord[]>(INITIAL_CUSTOMERS)
  const customers = controlledCustomers ?? internalCustomers
  const setCustomers = onCustomersChange ?? setInternalCustomers

  // Filter & pagination state
  const [customerFilter, setCustomerFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | CustomerStatus>('All')
  const [leadStatusFilter, setLeadStatusFilter] = useState<'All' | LeadStatus>(
    'All',
  )
  const [genderFilter, setGenderFilter] = useState<'All' | CustomerGender>('All')
  const [cityFilter, setCityFilter] = useState<string>('All')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const debouncedCustomerFilter = useDebounce(customerFilter, 300)
  const debouncedGlobalSearch = useDebounce(globalSearchQuery, 300)

  // Modal state
  const [viewingCustomer, setViewingCustomer] = useState<CustomerRecord | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<CustomerRecord | null>(null)
  const [bookingLead, setBookingLead] = useState<CustomerRecord | null>(null)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const completedLeadIds = useMemo(
    () =>
      new Set(
        appointments
          .filter(
            (a) =>
              Boolean(a.customerId) &&
              (a.status === 'Completed' ||
                a.status === 'Converted' ||
                a.status === 'Cancelled'),
          )
          .map((a) => a.customerId as string),
      ),
    [appointments],
  )

  const cityOptions = useMemo(() => {
    const cities = Array.from(new Set(customers.map((c) => c.city))).sort()
    return cities
  }, [customers])

  const effectiveSearch = (debouncedCustomerFilter || debouncedGlobalSearch)
    .trim()
    .toLowerCase()

  const filterQuery = buildListQuery({
    search: effectiveSearch,
    status: statusFilter,
    leadStatus: leadStatusFilter,
    gender: genderFilter,
    city: cityFilter,
  })
  const { items: filteredResults, error: filterError } =
    useServerFilteredList(customers, filterQuery, onFilterCustomers)
  const filteredCustomers = filteredResults ?? EMPTY_SERVER_LIST

  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)

  const paginatedCustomers = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredCustomers.slice(start, start + pageSize)
  }, [filteredCustomers, safePage, pageSize])

  const hasActiveFilters =
    Boolean(customerFilter) ||
    statusFilter !== 'All' ||
    leadStatusFilter !== 'All' ||
    genderFilter !== 'All' ||
    cityFilter !== 'All'

  const resetFilters = () => {
    setCustomerFilter('')
    setStatusFilter('All')
    setLeadStatusFilter('All')
    setGenderFilter('All')
    setCityFilter('All')
    setCurrentPage(1)
  }

  const handleOpenAddModal = () => {
    setEditingCustomer(null)
    setFormOpen(true)
  }

  const handleOpenEditModal = (customer: CustomerRecord) => {
    setEditingCustomer(customer)
    setFormOpen(true)
  }

  const handleSubmitCustomer = async (
    values: CustomerFormValues,
    existingId?: string,
  ) => {
    if (existingId) {
      if (onUpdateCustomer) {
        const updated = await onUpdateCustomer(existingId, values)
        setToastMessage(`Updated profile for ${updated.name}.`)
        return
      }
      setCustomers((prev) =>
        prev.map((item) =>
          item.id === existingId
            ? {
                ...item,
                ...values,
                gender: values.gender as CustomerGender,
              }
            : item,
        ),
      )
      setToastMessage(`Updated profile for ${values.name} (${existingId}).`)
    } else {
      if (onCreateCustomer) {
        const created = await onCreateCustomer({
          ...values,
          leadStatus: values.leadStatus ?? 'Follow Up',
        })
        setCurrentPage(1)
        setToastMessage(`Added new lead ${created.name}.`)
        return
      }
      const nextNum =
        customers.reduce((max, item) => {
          const num = Number(item.id.replace(/\D/g, ''))
          return Number.isNaN(num) ? max : Math.max(max, num)
        }, 1000) + 1
      const newRecord: CustomerRecord = {
        id: `CUST-${nextNum}`,
        ...values,
        gender: values.gender as CustomerGender,
        leadStatus: values.leadStatus ?? 'Follow Up',
        vehiclesCount: 1,
        lastVisit: 'Today',
      }
      setCustomers((prev) => [newRecord, ...prev])
      setCurrentPage(1)
      setToastMessage(`Added new lead ${values.name} (${newRecord.id}).`)
    }
  }

  const handleLeadStatusChange = async (
    customerId: string,
    nextLeadStatus: LeadStatus,
  ) => {
    const target = customers.find((c) => c.id === customerId)
    if (onUpdateLeadStatus) {
      await onUpdateLeadStatus(customerId, nextLeadStatus)
    } else {
      setCustomers((prev) =>
        prev.map((item) =>
          item.id === customerId ? { ...item, leadStatus: nextLeadStatus } : item,
        ),
      )
    }
    if (target) {
      setToastMessage(
        nextLeadStatus === 'Converted'
          ? `Converted ${target.name} — now visible in the Customers module.`
          : `Updated lead status for ${target.name} to ${nextLeadStatus}.`,
      )
    }
  }

  const followUpCount = customers.filter(
    (c) => (c.leadStatus ?? 'Follow Up') === 'Follow Up',
  ).length
  const convertedCount = customers.filter(
    (c) => c.leadStatus === 'Converted',
  ).length

  return (
    <div className="flex flex-col gap-5">
      {filterError && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
          {filterError}
        </div>
      )}
      {/* Header & Add Customer CTA */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            CRM &amp; Leads
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Track showroom &amp; workshop leads, follow-ups, conversions, and
            contact addresses.
          </p>
        </div>

        <Button
          type="button"
          onClick={handleOpenAddModal}
          className="w-fit bg-[#175441] font-medium text-white hover:bg-[#114233]"
        >
          <Plus className="size-4" aria-hidden="true" />
          Add Lead
        </Button>
      </div>

      {/* Quick Summary Bar */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="border-border/80">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Total Leads
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                {customers.length}
              </p>
            </div>
            <span className="inline-flex size-9 items-center justify-center rounded-full bg-[#175441]/10 text-[#175441]">
              <Users className="size-4" />
            </span>
          </CardContent>
        </Card>
        <Card className="border-border/80">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Follow Up
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-amber-600">
                {followUpCount}
              </p>
            </div>
            <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">
              In Pipeline
            </span>
          </CardContent>
        </Card>
        <Card className="border-border/80">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Converted Leads
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">
                {convertedCount}
              </p>
            </div>
            <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
              Customers
            </span>
          </CardContent>
        </Card>
      </div>

      {toastMessage && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-700" aria-hidden="true" />
            <span>{toastMessage}</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setToastMessage(null)}
            className="h-6 px-2 text-xs text-emerald-800"
          >
            Dismiss
          </Button>
        </div>
      )}

      {/* Filter + Table + Pagination Card */}
      <Card className="border-border/80">
        <CardHeader className="space-y-4 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base font-bold text-foreground">
              CRM Leads Directory
            </CardTitle>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset filters
              </Button>
            )}
          </div>

          {/* Customer Filters */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr]">
            <div className="relative flex items-center">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 size-4 text-muted-foreground"
              />
              <Input
                type="search"
                value={customerFilter}
                onChange={(e) => {
                  setCustomerFilter(e.target.value)
                  setCurrentPage(1)
                }}
                placeholder="Filter by name, ID, mobile, email..."
                aria-label="Filter leads"
                className="h-10 pl-9 text-sm"
              />
            </div>

            <SelectField
              aria-label="Filter by lead status"
              value={leadStatusFilter}
              onChange={(e) => {
                setLeadStatusFilter(e.target.value as 'All' | LeadStatus)
                setCurrentPage(1)
              }}
              className="h-10 text-sm"
            >
              <option value="All">All Lead Statuses</option>
              {LEAD_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </SelectField>

            <SelectField
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'All' | CustomerStatus)
                setCurrentPage(1)
              }}
              className="h-10 text-sm"
            >
              <option value="All">All Tiers</option>
              <option value="Active">Active</option>
              <option value="VIP">VIP</option>
              <option value="Inactive">Inactive</option>
            </SelectField>

            <SelectField
              aria-label="Filter by gender"
              value={genderFilter}
              onChange={(e) => {
                setGenderFilter(e.target.value as 'All' | CustomerGender)
                setCurrentPage(1)
              }}
              className="h-10 text-sm"
            >
              <option value="All">All Genders</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </SelectField>

            <SelectField
              aria-label="Filter by city"
              value={cityFilter}
              onChange={(e) => {
                setCityFilter(e.target.value)
                setCurrentPage(1)
              }}
              className="h-10 text-sm"
            >
              <option value="All">All Cities</option>
              {cityOptions.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </SelectField>
          </div>
        </CardHeader>

        <CardContent className="px-4 pb-5 sm:px-6">
          <CustomersTable
            customers={paginatedCustomers}
            completedLeadIds={completedLeadIds}
            onViewCustomer={(customer) => setViewingCustomer(customer)}
            onEditCustomer={handleOpenEditModal}
            onLeadStatusChange={(id, status) => {
              void handleLeadStatusChange(id, status)
            }}
            onBookAppointment={
              onBookAppointment ? (lead) => setBookingLead(lead) : undefined
            }
          />

          <DataTablePagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filteredCustomers.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize)
              setCurrentPage(1)
            }}
            itemLabel="leads"
          />
        </CardContent>
      </Card>

      {/* Click-row Customer Details Modal */}
      <CustomerDetailsModal
        customer={viewingCustomer}
        open={Boolean(viewingCustomer)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setViewingCustomer(null)
        }}
        onEdit={handleOpenEditModal}
      />

      {/* Reusable Add / Prefilled Edit Customer Modal */}
      <CustomerFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        initialCustomer={editingCustomer}
        onSubmitCustomer={handleSubmitCustomer}
      />

      {onBookAppointment && (
        <BookAppointmentModal
          open={Boolean(bookingLead)}
          onOpenChange={(isOpen) => {
            if (!isOpen) setBookingLead(null)
          }}
          initialLead={bookingLead}
          availableBranches={availableBranches}
          bookedBy={operatorName}
          onSubmitAppointment={async (values) => {
            await onBookAppointment(values)
            setToastMessage(
              `Booked appointment for ${values.customerName} on ${values.appointmentDate} (${values.timeSlot}).`,
            )
          }}
        />
      )}
    </div>
  )
}
