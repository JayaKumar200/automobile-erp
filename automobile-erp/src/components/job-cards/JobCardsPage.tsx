import { useMemo, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react'
import {
  getJobCardPriorityVariant,
  getJobCardStatusVariant,
} from '@/components/job-cards/job-card-badges'
import { JobCardDetailModal } from '@/components/job-cards/JobCardDetailModal'
import { JobCardFormModal, type AdvisorOption } from '@/components/job-cards/JobCardFormModal'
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
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Field, FieldLabel } from '@/components/ui/field'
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
import { fetchNextJobCardNumberApi } from '@/lib/job-cards-api'
import type { CustomerRecord } from '@/types/crm'
import {
  JOB_CARD_PRIORITIES,
  JOB_CARD_STATUSES,
  type JobCardFormValues,
  type JobCardItem,
  type JobCardPriority,
  type JobCardWorkflowStatus,
} from '@/types/job-cards'
import type { SparePartRecord } from '@/types/spare-parts'
import type { ErpUserRecord } from '@/types/users'
import type { VehicleRecord } from '@/types/vehicles'
import type {
  WorkshopBayItem,
  WorkshopTechnicianItem,
} from '@/types/workshop'

interface JobCardsPageProps {
  jobCards: JobCardItem[]
  isLoading: boolean
  loadError: string | null
  customers: CustomerRecord[]
  vehicles: VehicleRecord[]
  parts: SparePartRecord[]
  erpUsers: ErpUserRecord[]
  workshopBays: WorkshopBayItem[]
  workshopTechnicians: WorkshopTechnicianItem[]
  availableBranches: string[]
  defaultAdvisorName: string
  defaultAdvisorRole: string
  authToken?: string
  globalSearchQuery?: string
  onRefresh: () => Promise<void>
  onFilterJobCards: (query: string) => Promise<JobCardItem[]>
  onCreateJobCard: (values: JobCardFormValues) => Promise<JobCardItem>
  onUpdateJobCard: (id: string, values: JobCardFormValues) => Promise<JobCardItem>
  onUpdateStatus: (
    id: string,
    status: JobCardWorkflowStatus,
  ) => Promise<JobCardItem>
  onDeleteJobCard: (id: string) => Promise<void>
  onOpenWorkshopSetup: () => void
}

function buildFallbackJobCardNumber(jobCards: JobCardItem[]): string {
  const yearShort = String(new Date().getFullYear()).slice(-2)
  const maxSeq = jobCards.reduce((max, item) => {
    const parts = item.jobCardNumber.split('-')
    const tail = Number(parts[parts.length - 1])
    return Number.isFinite(tail) ? Math.max(max, tail) : max
  }, 1000)
  return `JC-${yearShort}-${maxSeq + 1}`
}

export function JobCardsPage({
  jobCards,
  isLoading,
  loadError,
  customers,
  vehicles,
  parts,
  erpUsers,
  workshopBays,
  workshopTechnicians,
  availableBranches,
  defaultAdvisorName,
  defaultAdvisorRole,
  authToken,
  globalSearchQuery = '',
  onRefresh,
  onFilterJobCards,
  onCreateJobCard,
  onUpdateJobCard,
  onUpdateStatus,
  onDeleteJobCard,
  onOpenWorkshopSetup,
}: JobCardsPageProps) {
  const [searchInput, setSearchInput] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | JobCardWorkflowStatus>(
    'All',
  )
  const [priorityFilter, setPriorityFilter] = useState<'All' | JobCardPriority>(
    'All',
  )
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [formOpen, setFormOpen] = useState(false)
  const [editingJobCard, setEditingJobCard] = useState<JobCardItem | null>(null)
  const [suggestedNumber, setSuggestedNumber] = useState('')
  const [viewingJobCardId, setViewingJobCardId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const debouncedSearch = useDebounce(searchInput, 300)
  const debouncedGlobal = useDebounce(globalSearchQuery, 300)
  const effectiveSearch = (debouncedSearch || debouncedGlobal).trim().toLowerCase()

  const advisorOptions = useMemo<AdvisorOption[]>(() => {
    const map = new Map<string, AdvisorOption>()
    if (defaultAdvisorName.trim()) {
      map.set(defaultAdvisorName.trim(), {
        name: defaultAdvisorName.trim(),
        role: defaultAdvisorRole || 'Advisor',
      })
    }
    for (const u of erpUsers) {
      if (u.status !== 'Active') continue
      const roleLower = u.role.toLowerCase()
      const canAdvise =
        u.allowedModules.includes('job-cards') ||
        roleLower.includes('service') ||
        roleLower.includes('advisor') ||
        roleLower.includes('super')
      if (canAdvise && u.name.trim() && !map.has(u.name.trim())) {
        map.set(u.name.trim(), { name: u.name.trim(), role: u.role })
      }
    }
    return Array.from(map.values())
  }, [erpUsers, defaultAdvisorName, defaultAdvisorRole])

  const filterQuery = buildListQuery({
    search: effectiveSearch,
    status: statusFilter,
    priority: priorityFilter,
  })
  const { items: filteredResults, error: filterError } =
    useServerFilteredList(jobCards, filterQuery, onFilterJobCards)
  const filteredJobCards = filteredResults ?? EMPTY_SERVER_LIST

  const totalPages = Math.max(1, Math.ceil(filteredJobCards.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)

  const paginatedJobCards = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredJobCards.slice(start, start + pageSize)
  }, [filteredJobCards, safePage, pageSize])

  const viewingJobCard = useMemo(
    () => jobCards.find((jc) => jc.id === viewingJobCardId) ?? null,
    [jobCards, viewingJobCardId],
  )

  const stats = useMemo(() => {
    const activeCount = jobCards.filter(
      (jc) =>
        jc.status === 'In Service' ||
        jc.status === 'Parts Waiting' ||
        jc.status === 'Quality Check',
    ).length
    const pendingCount = jobCards.filter(
      (jc) => jc.status === 'Pending Approval',
    ).length
    const completedCount = jobCards.filter(
      (jc) => jc.status === 'Completed' || jc.status === 'Ready for Delivery',
    ).length
    const estimatedTotal = jobCards.reduce(
      (sum, jc) => sum + (Number(jc.estimatedCost) || 0),
      0,
    )
    return { activeCount, pendingCount, completedCount, estimatedTotal }
  }, [jobCards])

  const hasActiveFilters =
    Boolean(searchInput) || statusFilter !== 'All' || priorityFilter !== 'All'

  const handleOpenCreate = async () => {
    setEditingJobCard(null)
    setActionError(null)
    let nextNumber = buildFallbackJobCardNumber(jobCards)
    try {
      const apiNext = await fetchNextJobCardNumberApi(authToken)
      if (apiNext) nextNumber = apiNext
    } catch {
      // Use local sequence fallback if backend is unreachable
    }
    setSuggestedNumber(nextNumber)
    setFormOpen(true)
  }

  const handleOpenEdit = (jobCard: JobCardItem) => {
    setEditingJobCard(jobCard)
    setSuggestedNumber(jobCard.jobCardNumber)
    setActionError(null)
    setFormOpen(true)
  }

  const handleSubmitForm = async (
    values: JobCardFormValues,
    existingId?: string,
  ) => {
    if (existingId) {
      const updated = await onUpdateJobCard(existingId, values)
      setToast(`Updated job card ${updated.jobCardNumber}.`)
    } else {
      const created = await onCreateJobCard(values)
      setToast(`Created job card ${created.jobCardNumber}.`)
    }
  }

  const handleStatusChange = async (
    id: string,
    status: JobCardWorkflowStatus,
  ) => {
    setActionError(null)
    try {
      const updated = await onUpdateStatus(id, status)
      setToast(`Moved ${updated.jobCardNumber} to "${status}".`)
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update job card status.',
      )
    }
  }

  const handleToggleTask = async (jobCard: JobCardItem, taskId: string) => {
    setActionError(null)
    const updatedTasks = jobCard.tasks.map((t) =>
      t.id === taskId ? { ...t, completed: !t.completed } : t,
    )
    try {
      const updated = await onUpdateJobCard(jobCard.id, {
        jobCardNumber: jobCard.jobCardNumber,
        customerId: jobCard.customerId,
        customerName: jobCard.customerName,
        customerPhone: jobCard.customerPhone,
        customerEmail: jobCard.customerEmail,
        billingAddress: jobCard.billingAddress,
        billingCity: jobCard.billingCity,
        billingCountry: jobCard.billingCountry,
        billingPincode: jobCard.billingPincode,
        customerGstin: jobCard.customerGstin,
        vehicleId: jobCard.vehicleId,
        vehicleRegNo: jobCard.vehicleRegNo,
        vehicleModel: jobCard.vehicleModel,
        fuelType: jobCard.fuelType,
        odometerKm: String(jobCard.odometerKm),
        fuelLevel: jobCard.fuelLevel,
        branchName: jobCard.branchName,
        serviceBay: jobCard.serviceBay,
        assignedTechnician: jobCard.assignedTechnician,
        serviceAdvisor: jobCard.serviceAdvisor,
        priority: jobCard.priority,
        status: jobCard.status,
        checkInDate: jobCard.checkInDate,
        promisedDeliveryDate: jobCard.promisedDeliveryDate,
        complaints: jobCard.complaints,
        advisorNotes: jobCard.advisorNotes,
        tasks: updatedTasks,
        estimatedCost: jobCard.estimatedCost,
      })
      setToast(`Updated task progress on ${updated.jobCardNumber}.`)
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update task checklist.',
      )
    }
  }

  const [deleteTarget, setDeleteTarget] = useState<JobCardItem | null>(null)

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setActionError(null)
    try {
      await onDeleteJobCard(deleteTarget.id)
      if (viewingJobCardId === deleteTarget.id) setViewingJobCardId(null)
      setToast(`Deleted job card ${deleteTarget.jobCardNumber}.`)
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to delete job card.'
      setActionError(msg)
      throw err instanceof Error ? err : new Error(msg)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {filterError && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
          {filterError}
        </div>
      )}
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Workshop Job Cards
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Manage vehicle check-ins, bay assignments, repair checklists, and
            live backend service tracking.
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
              aria-hidden="true"
            />
            Sync
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => void handleOpenCreate()}
            className="bg-[#175441] font-medium text-white hover:bg-[#114233]"
          >
            <Plus className="size-4" aria-hidden="true" />
            New Job Card
          </Button>
        </div>
      </div>

      {/* Feedback banners */}
      {toast && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2
              className="size-4 text-emerald-700"
              aria-hidden="true"
            />
            <span>{toast}</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setToast(null)}
            className="h-7 px-2 text-xs text-emerald-800"
          >
            Dismiss
          </Button>
        </div>
      )}

      {(loadError || actionError) && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>{actionError || loadError}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setActionError(null)
              void onRefresh()
            }}
            className="h-7 px-2.5 text-xs"
          >
            Retry
          </Button>
        </div>
      )}

      {/* Summary KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Total Job Cards
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
              {jobCards.length}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Active in Bays
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-[#175441]">
              {stats.activeCount}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Pending Approval / Ready
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
              {stats.pendingCount} / {stats.completedCount}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Estimated Pipeline
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
              ₹{stats.estimatedTotal.toLocaleString('en-IN')}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters + Table Card */}
      <Card className="border-border/80">
        <CardHeader className="px-4 pt-4 pb-3 sm:px-5">
          <CardTitle className="text-base font-bold">
            Active &amp; Historical Job Cards
          </CardTitle>
          <CardDescription>
            Filter workshop orders by registration number, status, or priority.
          </CardDescription>
        </CardHeader>
        <Separator />
        <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <Field className="lg:col-span-5">
              <FieldLabel htmlFor="jc-filter-search" className="sr-only">
                Search job cards
              </FieldLabel>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="jc-filter-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value)
                    setCurrentPage(1)
                  }}
                  placeholder="Search job card #, reg no, customer, bay, technician..."
                  className="pl-9"
                />
              </div>
            </Field>

            <Field className="lg:col-span-3">
              <FieldLabel htmlFor="jc-filter-status" className="sr-only">
                Filter by job card status
              </FieldLabel>
              <Select
                value={statusFilter}
                onValueChange={(val) => {
                  setStatusFilter(val as 'All' | JobCardWorkflowStatus)
                  setCurrentPage(1)
                }}
              >
                <SelectTrigger id="jc-filter-status">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Workflow Status</SelectLabel>
                    <SelectItem value="All">All Statuses</SelectItem>
                    {JOB_CARD_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field className="lg:col-span-2">
              <FieldLabel htmlFor="jc-filter-priority" className="sr-only">
                Filter by priority
              </FieldLabel>
              <Select
                value={priorityFilter}
                onValueChange={(val) => {
                  setPriorityFilter(val as 'All' | JobCardPriority)
                  setCurrentPage(1)
                }}
              >
                <SelectTrigger id="jc-filter-priority">
                  <SelectValue placeholder="All Priorities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Priority</SelectLabel>
                    <SelectItem value="All">All Priorities</SelectItem>
                    {JOB_CARD_PRIORITIES.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <div className="flex items-center justify-end lg:col-span-2">
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchInput('')
                    setStatusFilter('All')
                    setPriorityFilter('All')
                    setCurrentPage(1)
                  }}
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  Reset
                </Button>
              )}
            </div>
          </div>

          {isLoading && jobCards.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
              <Spinner className="size-5 text-[#175441]" />
              <span>Loading workshop job cards...</span>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Job Card #</TableHead>
                    <TableHead>Vehicle &amp; Customer</TableHead>
                    <TableHead>Bay &amp; Technician</TableHead>
                    <TableHead>Check-In</TableHead>
                    <TableHead>Tasks</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Estimate</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedJobCards.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={9}
                        className="py-10 text-center text-sm text-muted-foreground"
                      >
                        <div className="flex flex-col items-center gap-2">
                          <ClipboardList
                            className="size-7 text-muted-foreground/60"
                            aria-hidden="true"
                          />
                          <span>
                            {jobCards.length === 0
                              ? 'No job cards created yet. Click "New Job Card" to start workshop intake.'
                              : 'No job cards match the current search or filters.'}
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedJobCards.map((jc) => {
                      const doneTasks = jc.tasks.filter(
                        (t) => t.completed,
                      ).length
                      return (
                        <TableRow key={jc.id}>
                          <TableCell className="whitespace-nowrap font-mono text-[13px] font-semibold text-[#175441]">
                            <Button
                              type="button"
                              variant="link"
                              onClick={() => setViewingJobCardId(jc.id)}
                              className="h-auto p-0 font-mono text-[13px] font-semibold text-[#175441]"
                            >
                              {jc.jobCardNumber}
                            </Button>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm font-medium text-foreground">
                              {jc.vehicleRegNo} &bull; {jc.vehicleModel}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {jc.customerName} ({jc.customerPhone})
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm text-foreground">
                              {jc.serviceBay || '—'}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {jc.assignedTechnician || 'Unassigned'}
                            </div>
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-[13px] text-muted-foreground tabular-nums">
                            <div>{jc.checkInDate}</div>
                            {jc.promisedDeliveryDate && (
                              <div>Due: {jc.promisedDeliveryDate}</div>
                            )}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-[13px] text-muted-foreground tabular-nums">
                            {jc.tasks.length > 0
                              ? `${doneTasks}/${jc.tasks.length} done`
                              : 'No tasks'}
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            <Badge
                              variant={getJobCardPriorityVariant(jc.priority)}
                            >
                              {jc.priority}
                            </Badge>
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <Badge
                                variant={getJobCardStatusVariant(jc.status)}
                              >
                                {jc.status}
                              </Badge>
                              <Select
                                value={jc.status}
                                onValueChange={(val) =>
                                  void handleStatusChange(
                                    jc.id,
                                    val as JobCardWorkflowStatus,
                                  )
                                }
                              >
                                <SelectTrigger
                                  aria-label={`Change status for ${jc.jobCardNumber}`}
                                  className="h-8 w-36 text-xs"
                                >
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {JOB_CARD_STATUSES.map((s) => (
                                    <SelectItem key={s} value={s}>
                                      {s}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-right font-semibold tabular-nums text-foreground">
                            ₹{jc.estimatedCost.toLocaleString('en-IN')}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => setViewingJobCardId(jc.id)}
                                aria-label={`View ${jc.jobCardNumber}`}
                                className="size-8"
                              >
                                <Eye className="size-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => handleOpenEdit(jc)}
                                aria-label={`Edit ${jc.jobCardNumber}`}
                                className="size-8"
                              >
                                <Pencil className="size-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => setDeleteTarget(jc)}
                                aria-label={`Delete ${jc.jobCardNumber}`}
                                className="size-8 text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>

              <DataTablePagination
                currentPage={safePage}
                totalPages={totalPages}
                pageSize={pageSize}
                totalItems={filteredJobCards.length}
                onPageChange={setCurrentPage}
                onPageSizeChange={(nextSize) => {
                  setPageSize(nextSize)
                  setCurrentPage(1)
                }}
                itemLabel="job cards"
              />
            </>
          )}
        </CardContent>
      </Card>

      <JobCardFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        initialData={editingJobCard}
        suggestedJobCardNumber={suggestedNumber}
        customers={customers}
        vehicles={vehicles}
        parts={parts}
        availableBranches={availableBranches}
        workshopBays={workshopBays}
        workshopTechnicians={workshopTechnicians}
        advisorOptions={advisorOptions}
        defaultAdvisorName={defaultAdvisorName}
        onOpenWorkshopSetup={onOpenWorkshopSetup}
        onSubmit={handleSubmitForm}
      />

      <JobCardDetailModal
        jobCard={viewingJobCard}
        open={Boolean(viewingJobCard)}
        onOpenChange={(open) => {
          if (!open) setViewingJobCardId(null)
        }}
        onEdit={handleOpenEdit}
        onDelete={(jc) => setDeleteTarget(jc)}
        onStatusChange={handleStatusChange}
        onToggleTask={handleToggleTask}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title="Delete Workshop Job Card?"
        description={
          deleteTarget
            ? `Are you sure you want to delete job card ${deleteTarget.jobCardNumber} (${deleteTarget.customerName})? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Job Card"
        variant="destructive"
        icon="delete"
        onConfirm={confirmDelete}
      />
    </div>
  )
}
