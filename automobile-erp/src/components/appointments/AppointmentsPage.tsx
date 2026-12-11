import { useMemo, useState } from 'react'
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react'
import { BookAppointmentModal } from '@/components/appointments/BookAppointmentModal'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { DataTablePagination } from '@/components/ui/data-table-pagination'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useDebounce } from '@/hooks/use-debounce'
import {
  EMPTY_SERVER_LIST,
  useServerFilteredList,
} from '@/hooks/use-server-filtered-list'
import { buildListQuery } from '@/lib/list-query'
import {
  APPOINTMENT_STATUSES,
  type AppointmentRecord,
  type AppointmentStatus,
  type CreateAppointmentValues,
} from '@/types/appointments'

interface AppointmentsPageProps {
  appointments: AppointmentRecord[]
  isLoading: boolean
  loadError: string | null
  availableBranches: string[]
  operatorName: string
  globalSearchQuery?: string
  onRefresh: () => Promise<void>
  onFilterAppointments: (query: string) => Promise<AppointmentRecord[]>
  onBookAppointment: (values: CreateAppointmentValues) => Promise<void>
  onStatusChange: (id: string, status: AppointmentStatus) => Promise<void>
  onDeleteAppointment: (id: string) => Promise<void>
}

function getStatusVariant(status: AppointmentStatus) {
  switch (status) {
    case 'Completed':
      return 'warning'
  }
}

export function AppointmentsPage({
  appointments,
  isLoading,
  loadError,
  availableBranches,
  operatorName,
  globalSearchQuery = '',
  onRefresh,
  onFilterAppointments,
  onBookAppointment,
  onStatusChange,
  onDeleteAppointment,
}: AppointmentsPageProps) {
  const [searchInput, setSearchInput] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | AppointmentStatus>(
    'All',
  )
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [bookOpen, setBookOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<AppointmentRecord | null>(
    null,
  )
  const [toast, setToast] = useState<string | null>(null)

  const debouncedSearch = useDebounce(searchInput, 250)
  const debouncedGlobal = useDebounce(globalSearchQuery, 250)
  const effectiveSearch = (debouncedSearch || debouncedGlobal).trim().toLowerCase()
  const filterQuery = buildListQuery({
    search: effectiveSearch,
    status: statusFilter,
  })
  const { items: filteredResults, error: filterError } = useServerFilteredList(
    appointments,
    filterQuery,
    onFilterAppointments,
  )
  const filtered = filteredResults ?? EMPTY_SERVER_LIST

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, safePage, pageSize])

  const stats = useMemo(() => {
    return {
      total: appointments.length,
      completed: appointments.filter((a) => a.status === 'Completed').length,
    }
  }, [appointments])

  const hasFilters = Boolean(searchInput) || statusFilter !== 'All'

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Appointments
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Manage booked CRM lead appointments, completion tracking, and
            Converted / Cancelled status updates.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void onRefresh()}
            disabled={isLoading}
          >
            <RefreshCw
              className={`size-4 ${isLoading ? 'animate-spin' : ''}`}
            />
            Sync
          </Button>
          <Button
            type="button"
            onClick={() => setBookOpen(true)}
            className="bg-[#175441] font-medium text-white hover:bg-[#114233]"
          >
            <Plus className="size-4" aria-hidden="true" />
            Book Appointment
          </Button>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-700" />
            {toast}
          </span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-xs font-medium text-emerald-800 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800"
        >
          <AlertCircle className="size-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}
      {filterError && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
          {filterError}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total Appointments</p>
            <p className="mt-1 text-xl font-bold tabular-nums">{stats.total}</p>
          </CardContent>
        </Card>
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Completed</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-amber-600">
              {stats.completed}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/80">
        <CardHeader className="space-y-4 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <CalendarClock className="size-4 text-[#175441]" />
              Scheduled &amp; Historical Appointments ({filtered.length})
            </CardTitle>
            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchInput('')
                  setStatusFilter('All')
                  setCurrentPage(1)
                }}
                className="h-8 gap-1.5 text-xs text-muted-foreground"
              >
                <RotateCcw className="size-3.5" />
                Reset filters
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="relative flex items-center sm:col-span-2">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 size-4 text-muted-foreground"
              />
              <Input
                type="search"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value)
                  setCurrentPage(1)
                }}
                placeholder="Search appointment #, customer, phone, service, vehicle..."
                className="h-10 pl-9 text-sm"
              />
            </div>

            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v as 'All' | AppointmentStatus)
                setCurrentPage(1)
              }}
            >
              <SelectTrigger aria-label="Filter by appointment status">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Statuses</SelectItem>
                {APPOINTMENT_STATUSES.map((st) => (
                  <SelectItem key={st} value={st}>
                    {st}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent className="px-4 pb-5 sm:px-6">
          {isLoading && appointments.length === 0 ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
              <Spinner className="size-4 text-[#175441]" />
              Loading appointments...
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Appointment #</TableHead>
                    <TableHead>Customer / Lead</TableHead>
                    <TableHead>Date &amp; Time</TableHead>
                    <TableHead>Purpose &amp; Vehicle</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="py-10 text-center text-sm text-muted-foreground"
                      >
                        No appointments found. Book an appointment from CRM &amp;
                        Leads or click Book Appointment above.
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginated.map((apt) => (
                      <TableRow key={apt.id}>
                        <TableCell className="whitespace-nowrap font-mono text-xs font-semibold text-[#175441]">
                          {apt.appointmentCode}
                        </TableCell>
                        <TableCell>
                          <div className="font-medium text-foreground">
                            {apt.customerName}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {apt.customerPhone}
                            {apt.city ? ` • ${apt.city}` : ''}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <div className="font-mono text-sm font-medium text-foreground">
                            {apt.appointmentDate}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {apt.timeSlot}
                            {apt.branchName ? ` • ${apt.branchName}` : ''}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium text-foreground">
                            {apt.serviceType}
                          </div>
                          {(apt.vehicleRegNo || apt.vehicleModel) && (
                            <div className="text-xs text-muted-foreground">
                              {[apt.vehicleRegNo, apt.vehicleModel]
                                .filter(Boolean)
                                .join(' · ')}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <Badge variant={getStatusVariant(apt.status)}>
                            {apt.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Select
                              value={apt.status}
                              onValueChange={(next) => {
                                void onStatusChange(
                                  apt.id,
                                  next as AppointmentStatus,
                                ).then(() => {
                                  setToast(
                                    next === 'Converted'
                                      ? `Marked ${apt.customerName} as Converted — synced to Customers.`
                                      : `Updated ${apt.appointmentCode} to ${next}.`,
                                  )
                                })
                              }}
                            >
                              <SelectTrigger
                                aria-label={`Update status for ${apt.appointmentCode}`}
                                className="h-8 w-32 text-xs"
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {APPOINTMENT_STATUSES.map((st) => {
                                  const disabledOption =
                                    apt.status === 'Scheduled' &&
                                    (st === 'Converted' || st === 'Cancelled')
                                  return (
                                    <SelectItem
                                      key={st}
                                      value={st}
                                      disabled={disabledOption}
                                    >
                                      {st}
                                    </SelectItem>
                                  )
                                })}
                              </SelectContent>
                            </Select>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteTarget(apt)}
                              aria-label={`Delete ${apt.appointmentCode}`}
                              title="Delete Appointment"
                              className="size-8 text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>

              <DataTablePagination
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={filtered.length}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
                onPageSizeChange={(nextSize) => {
                  setPageSize(nextSize)
                  setCurrentPage(1)
                }}
                itemLabel="appointments"
              />
            </>
          )}
        </CardContent>
      </Card>

      <BookAppointmentModal
        open={bookOpen}
        onOpenChange={setBookOpen}
        availableBranches={availableBranches}
        bookedBy={operatorName}
        onSubmitAppointment={async (values) => {
          await onBookAppointment(values)
          setToast(`Booked appointment for ${values.customerName}.`)
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title="Delete Appointment?"
        description={
          deleteTarget
            ? `Are you sure you want to delete appointment ${deleteTarget.appointmentCode} for ${deleteTarget.customerName}?`
            : ''
        }
        confirmLabel="Delete Appointment"
        variant="destructive"
        icon="delete"
        onConfirm={async () => {
          if (!deleteTarget) return
          await onDeleteAppointment(deleteTarget.id)
          setToast(`Deleted appointment ${deleteTarget.appointmentCode}.`)
        }}
      />
    </div>
  )
}
