import { useMemo, useState } from 'react'
import {
  AlertCircle,
  CarFront,
  CheckCircle2,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react'
import {
  getSalePaymentVariant,
  getSaleStageVariant,
} from '@/components/vehicle-sales/vehicle-sale-badges'
import { VehicleSaleDetailModal } from '@/components/vehicle-sales/VehicleSaleDetailModal'
import { VehicleSaleFormModal } from '@/components/vehicle-sales/VehicleSaleFormModal'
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
  SelectItem,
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
import { fetchNextDealNumberApi } from '@/lib/vehicle-sales-api'
import type { CustomerRecord } from '@/types/crm'
import type { ErpUserRecord } from '@/types/users'
import {
  VEHICLE_FINANCE_TYPES,
  VEHICLE_SALE_STAGES,
  type VehicleFinanceType,
  type VehicleSaleFormValues,
  type VehicleSaleItem,
  type VehicleSaleStage,
} from '@/types/vehicle-sales'

interface VehicleSalesPageProps {
  sales: VehicleSaleItem[]
  isLoading: boolean
  loadError: string | null
  customers: CustomerRecord[]
  erpUsers: ErpUserRecord[]
  availableBranches: string[]
  defaultExecutiveName: string
  authToken?: string
  globalSearchQuery?: string
  onRefresh: () => Promise<void>
  onCreateSale: (values: VehicleSaleFormValues) => Promise<VehicleSaleItem>
  onUpdateSale: (
    id: string,
    values: VehicleSaleFormValues,
  ) => Promise<VehicleSaleItem>
  onUpdateStage: (
    id: string,
    stage: VehicleSaleStage,
  ) => Promise<VehicleSaleItem>
  onDeleteSale: (id: string) => Promise<void>
}

function buildFallbackDealNumber(sales: VehicleSaleItem[]): string {
  const yearShort = String(new Date().getFullYear()).slice(-2)
  const maxSeq = sales.reduce((max, item) => {
    const parts = item.dealNumber.split('-')
    const tail = Number(parts[parts.length - 1])
    return Number.isFinite(tail) ? Math.max(max, tail) : max
  }, 1000)
  return `VS-${yearShort}-${maxSeq + 1}`
}

export function VehicleSalesPage({
  sales,
  isLoading,
  loadError,
  customers,
  erpUsers,
  availableBranches,
  defaultExecutiveName,
  authToken,
  globalSearchQuery = '',
  onRefresh,
  onCreateSale,
  onUpdateSale,
  onUpdateStage,
  onDeleteSale,
}: VehicleSalesPageProps) {
  const [searchInput, setSearchInput] = useState('')
  const [stageFilter, setStageFilter] = useState<'All' | VehicleSaleStage>('All')
  const [financeFilter, setFinanceFilter] = useState<
    'All' | VehicleFinanceType
  >('All')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [formOpen, setFormOpen] = useState(false)
  const [editingSale, setEditingSale] = useState<VehicleSaleItem | null>(null)
  const [suggestedDeal, setSuggestedDeal] = useState('')
  const [viewingSaleId, setViewingSaleId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const debouncedSearch = useDebounce(searchInput, 300)
  const debouncedGlobal = useDebounce(globalSearchQuery, 300)
  const effectiveSearch = (debouncedSearch || debouncedGlobal).trim().toLowerCase()

  const salesExecutives = useMemo(() => {
    const set = new Set<string>()
    if (defaultExecutiveName.trim()) set.add(defaultExecutiveName.trim())
    for (const u of erpUsers) {
      if (
        u.status === 'Active' &&
        (u.allowedModules.includes('vehicle-sales') ||
          u.role.toLowerCase().includes('super'))
      ) {
        set.add(u.name)
      }
    }
    return Array.from(set)
  }, [erpUsers, defaultExecutiveName])

  const filteredSales = useMemo(() => {
    return sales.filter((s) => {
      const matchesQuery =
        !effectiveSearch ||
        s.dealNumber.toLowerCase().includes(effectiveSearch) ||
        s.customerName.toLowerCase().includes(effectiveSearch) ||
        s.customerPhone.includes(effectiveSearch) ||
        s.vehicleMake.toLowerCase().includes(effectiveSearch) ||
        s.vehicleModel.toLowerCase().includes(effectiveSearch) ||
        s.vin.toLowerCase().includes(effectiveSearch)

      const matchesStage = stageFilter === 'All' || s.saleStage === stageFilter
      const matchesFinance =
        financeFilter === 'All' || s.financeType === financeFilter

      return matchesQuery && matchesStage && matchesFinance
    })
  }, [sales, effectiveSearch, stageFilter, financeFilter])

  const totalPages = Math.max(1, Math.ceil(filteredSales.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)

  const paginatedSales = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredSales.slice(start, start + pageSize)
  }, [filteredSales, safePage, pageSize])

  const viewingSale = useMemo(
    () => sales.find((s) => s.id === viewingSaleId) ?? null,
    [sales, viewingSaleId],
  )

  const stats = useMemo(() => {
    const activeDeals = sales.filter(
      (s) => s.saleStage !== 'Delivered' && s.saleStage !== 'Cancelled',
    ).length
    const deliveredCount = sales.filter(
      (s) => s.saleStage === 'Delivered',
    ).length
    const pipelineValue = sales
      .filter((s) => s.saleStage !== 'Cancelled')
      .reduce((sum, s) => sum + s.onRoadPrice, 0)
    return { activeDeals, deliveredCount, pipelineValue }
  }, [sales])

  const hasFilters =
    Boolean(searchInput) || stageFilter !== 'All' || financeFilter !== 'All'

  const handleOpenCreate = async () => {
    setEditingSale(null)
    setActionError(null)
    let nextDeal = buildFallbackDealNumber(sales)
    try {
      const apiNext = await fetchNextDealNumberApi(authToken)
      if (apiNext) nextDeal = apiNext
    } catch {
      // Fallback deal number
    }
    setSuggestedDeal(nextDeal)
    setFormOpen(true)
  }

  const handleOpenEdit = (sale: VehicleSaleItem) => {
    setEditingSale(sale)
    setSuggestedDeal(sale.dealNumber)
    setActionError(null)
    setFormOpen(true)
  }

  const handleSubmitForm = async (
    values: VehicleSaleFormValues,
    existingId?: string,
  ) => {
    if (existingId) {
      const updated = await onUpdateSale(existingId, values)
      setToast(`Updated vehicle sale ${updated.dealNumber}.`)
    } else {
      const created = await onCreateSale(values)
      setToast(`Created vehicle sale ${created.dealNumber}.`)
    }
  }

  const handleStageChange = async (id: string, stage: VehicleSaleStage) => {
    setActionError(null)
    try {
      const updated = await onUpdateStage(id, stage)
      setToast(`Moved deal ${updated.dealNumber} to "${stage}".`)
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update deal stage.',
      )
    }
  }

  const handleToggleChecklist = async (
    sale: VehicleSaleItem,
    field: 'pdiCompleted' | 'rtoRegistered',
  ) => {
    setActionError(null)
    try {
      const updated = await onUpdateSale(sale.id, {
        dealNumber: sale.dealNumber,
        saleDate: sale.saleDate,
        expectedDeliveryDate: sale.expectedDeliveryDate,
        branchName: sale.branchName,
        salesExecutive: sale.salesExecutive,
        customerId: sale.customerId,
        customerName: sale.customerName,
        customerPhone: sale.customerPhone,
        customerEmail: sale.customerEmail,
        vehicleMake: sale.vehicleMake,
        vehicleModel: sale.vehicleModel,
        variant: sale.variant,
        color: sale.color,
        fuelType: sale.fuelType,
        transmission: sale.transmission,
        vin: sale.vin,
        engineNumber: sale.engineNumber,
        exShowroomPrice: String(sale.exShowroomPrice),
        rtoAndRoadTax: String(sale.rtoAndRoadTax),
        insuranceAmount: String(sale.insuranceAmount),
        accessoriesAmount: String(sale.accessoriesAmount),
        discountAmount: String(sale.discountAmount),
        bookingAmountPaid: String(sale.bookingAmountPaid),
        financeType: sale.financeType,
        financierName: sale.financierName,
        saleStage: sale.saleStage,
        paymentStatus: sale.paymentStatus,
        pdiCompleted:
          field === 'pdiCompleted' ? !sale.pdiCompleted : sale.pdiCompleted,
        rtoRegistered:
          field === 'rtoRegistered' ? !sale.rtoRegistered : sale.rtoRegistered,
        notes: sale.notes,
      })
      setToast(`Updated delivery checklist for ${updated.dealNumber}.`)
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update checklist.',
      )
    }
  }

  const [deleteTarget, setDeleteTarget] = useState<VehicleSaleItem | null>(null)

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setActionError(null)
    try {
      await onDeleteSale(deleteTarget.id)
      if (viewingSaleId === deleteTarget.id) setViewingSaleId(null)
      setToast(`Deleted vehicle sale ${deleteTarget.dealNumber}.`)
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to delete vehicle sale.'
      setActionError(msg)
      throw err instanceof Error ? err : new Error(msg)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Vehicle Sales &amp; Showroom Deals
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Manage showroom enquiries, bookings, on-road pricing, finance, PDI,
            and vehicle deliveries.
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
            size="sm"
            onClick={() => void handleOpenCreate()}
            className="bg-[#175441] font-medium text-white hover:bg-[#114233]"
          >
            <Plus className="size-4" />
            New Vehicle Sale
          </Button>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-700" />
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
            <AlertCircle className="size-4 shrink-0" />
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

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Total Deals
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
              {sales.length}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Active Bookings
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-[#175441]">
              {stats.activeDeals}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Delivered Vehicles
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
              {stats.deliveredCount}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Deal Pipeline Value
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
              ₹{stats.pipelineValue.toLocaleString('en-IN')}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters & Table */}
      <Card className="border-border/80">
        <CardHeader className="px-4 pt-4 pb-3 sm:px-5">
          <CardTitle>Showroom Sales &amp; Bookings</CardTitle>
          <CardDescription>
            Filter deals by customer, model, VIN, sale stage, or finance mode.
          </CardDescription>
        </CardHeader>
        <Separator />
        <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <Field className="lg:col-span-5">
              <FieldLabel htmlFor="vs-search" className="sr-only">
                Search vehicle sales
              </FieldLabel>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="vs-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value)
                    setCurrentPage(1)
                  }}
                  placeholder="Search deal #, buyer, phone, make, model, VIN..."
                  className="pl-9"
                />
              </div>
            </Field>

            <Field className="lg:col-span-3">
              <Select
                value={stageFilter}
                onValueChange={(val) => {
                  setStageFilter(val as 'All' | VehicleSaleStage)
                  setCurrentPage(1)
                }}
              >
                <SelectTrigger aria-label="Filter by sale stage">
                  <SelectValue placeholder="All Stages" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Stages</SelectItem>
                  {VEHICLE_SALE_STAGES.map((st) => (
                    <SelectItem key={st} value={st}>
                      {st}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field className="lg:col-span-2">
              <Select
                value={financeFilter}
                onValueChange={(val) => {
                  setFinanceFilter(val as 'All' | VehicleFinanceType)
                  setCurrentPage(1)
                }}
              >
                <SelectTrigger aria-label="Filter by finance type">
                  <SelectValue placeholder="All Finance" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Finance</SelectItem>
                  {VEHICLE_FINANCE_TYPES.map((ft) => (
                    <SelectItem key={ft} value={ft}>
                      {ft}
                    </SelectItem>
                  ))}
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
                    setStageFilter('All')
                    setFinanceFilter('All')
                    setCurrentPage(1)
                  }}
                >
                  <RotateCcw className="size-3.5" />
                  Reset
                </Button>
              )}
            </div>
          </div>

          {isLoading && sales.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
              <Spinner className="size-5 text-[#175441]" />
              <span>Loading vehicle sales...</span>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Deal #</TableHead>
                    <TableHead>Vehicle &amp; Variant</TableHead>
                    <TableHead>Buyer</TableHead>
                    <TableHead>Booking / Delivery</TableHead>
                    <TableHead>Finance</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead className="text-right">On-Road Price</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedSales.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={9}
                        className="py-10 text-center text-sm text-muted-foreground"
                      >
                        <div className="flex flex-col items-center gap-2">
                          <CarFront className="size-7 text-muted-foreground/60" />
                          <span>
                            {sales.length === 0
                              ? 'No vehicle sales recorded yet. Click "New Vehicle Sale" to create a showroom deal.'
                              : 'No vehicle sales match the current search or filters.'}
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedSales.map((sale) => (
                      <TableRow key={sale.id}>
                        <TableCell className="whitespace-nowrap font-mono text-[13px] font-semibold text-[#175441]">
                          <Button
                            type="button"
                            variant="link"
                            onClick={() => setViewingSaleId(sale.id)}
                            className="h-auto p-0 font-mono text-[13px] font-semibold text-[#175441]"
                          >
                            {sale.dealNumber}
                          </Button>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm font-medium text-foreground">
                            {sale.vehicleMake} {sale.vehicleModel}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {sale.variant || sale.fuelType}
                            {sale.color ? ` · ${sale.color}` : ''}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm font-medium text-foreground">
                            {sale.customerName}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {sale.customerPhone}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-[13px] text-muted-foreground tabular-nums">
                          <div>{sale.saleDate}</div>
                          {sale.expectedDeliveryDate && (
                            <div>Del: {sale.expectedDeliveryDate}</div>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                          {sale.financeType}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <Badge variant={getSaleStageVariant(sale.saleStage)}>
                              {sale.saleStage}
                            </Badge>
                            <Select
                              value={sale.saleStage}
                              onValueChange={(val) =>
                                void handleStageChange(
                                  sale.id,
                                  val as VehicleSaleStage,
                                )
                              }
                            >
                              <SelectTrigger
                                aria-label={`Change stage for ${sale.dealNumber}`}
                                className="h-8 w-32 text-xs"
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {VEHICLE_SALE_STAGES.map((st) => (
                                  <SelectItem key={st} value={st}>
                                    {st}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <Badge
                            variant={getSalePaymentVariant(sale.paymentStatus)}
                          >
                            {sale.paymentStatus}
                          </Badge>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right font-semibold tabular-nums text-foreground">
                          ₹{sale.onRoadPrice.toLocaleString('en-IN')}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => setViewingSaleId(sale.id)}
                              aria-label={`View ${sale.dealNumber}`}
                              className="size-8"
                            >
                              <Eye className="size-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => handleOpenEdit(sale)}
                              aria-label={`Edit ${sale.dealNumber}`}
                              className="size-8"
                            >
                              <Pencil className="size-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteTarget(sale)}
                              aria-label={`Delete ${sale.dealNumber}`}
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
                pageSize={pageSize}
                totalItems={filteredSales.length}
                onPageChange={setCurrentPage}
                onPageSizeChange={(nextSize) => {
                  setPageSize(nextSize)
                  setCurrentPage(1)
                }}
                itemLabel="vehicle sales"
              />
            </>
          )}
        </CardContent>
      </Card>

      <VehicleSaleFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        initialSale={editingSale}
        suggestedDealNumber={suggestedDeal}
        customers={customers}
        availableBranches={availableBranches}
        salesExecutives={salesExecutives}
        defaultExecutiveName={defaultExecutiveName}
        onSubmit={handleSubmitForm}
      />

      <VehicleSaleDetailModal
        sale={viewingSale}
        open={Boolean(viewingSale)}
        onOpenChange={(open) => {
          if (!open) setViewingSaleId(null)
        }}
        onEdit={handleOpenEdit}
        onDelete={(sale) => setDeleteTarget(sale)}
        onStageChange={handleStageChange}
        onToggleChecklist={handleToggleChecklist}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title="Delete Vehicle Sale Deal?"
        description={
          deleteTarget
            ? `Are you sure you want to delete sale deal ${deleteTarget.dealNumber} (${deleteTarget.customerName})? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Deal"
        variant="destructive"
        icon="delete"
        onConfirm={confirmDelete}
      />
    </div>
  )
}
