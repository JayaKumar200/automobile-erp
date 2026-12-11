import { useMemo, useState } from 'react'
import {
  ArrowRightLeft,
  CheckCircle2,
  Eye,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import { AddSparePartModal } from '@/components/inventory/AddSparePartModal'
import { AdjustStockModal } from '@/components/inventory/AdjustStockModal'
import { RequestStockModal } from '@/components/inventory/RequestStockModal'
import { SparePartDetailsModal } from '@/components/inventory/SparePartDetailsModal'
import { StockRequestsPanel } from '@/components/inventory/StockRequestsPanel'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTablePagination } from '@/components/ui/data-table-pagination'
import { Input } from '@/components/ui/input'
import { SelectField } from '@/components/ui/select-field'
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
import type {
  CreateStockRequestValues,
  SparePartCategory,
  SparePartFormValues,
  SparePartRecord,
  StockAdjustmentValues,
  StockHealthFilter,
  StockRequestRecord,
} from '@/types/spare-parts'

interface SparePartsInventoryPageProps {
  parts: SparePartRecord[]
  requests: StockRequestRecord[]
  isSuperAdmin?: boolean
  operatorName?: string
  availableBranches?: string[]
  globalSearchQuery?: string
  onFilterParts: (query: string) => Promise<SparePartRecord[]>
  onFilterStockRequests: (query: string) => Promise<StockRequestRecord[]>
  onAddPart: (values: SparePartFormValues) => Promise<SparePartRecord>
  onAdjustPart: (partId: string, values: StockAdjustmentValues) => Promise<void>
  onCreateRequest?: (values: CreateStockRequestValues) => Promise<void>
  onApproveRequest: (requestId: string) => void
  onRejectRequest: (requestId: string) => void
  onNavigateToTransfer: (request?: StockRequestRecord) => void
}

function getStockStatus(part: SparePartRecord): {
  label: Exclude<StockHealthFilter, 'All'>
  variant: 'destructive' | 'success' | 'warning'
} {
  if (part.availableCount <= part.minCount) {
    return { label: 'Low Stock', variant: 'destructive' }
  }
  if (part.availableCount >= part.maxCount) {
    return { label: 'Overstock', variant: 'warning' }
  }
  return { label: 'Optimal', variant: 'success' }
}

export function SparePartsInventoryPage({
  parts,
  requests,
  isSuperAdmin = true,
  operatorName = 'Inventory Manager',
  availableBranches = [],
  globalSearchQuery = '',
  onFilterParts,
  onFilterStockRequests,
  onAddPart,
  onAdjustPart,
  onCreateRequest,
  onApproveRequest,
  onRejectRequest,
  onNavigateToTransfer,
}: SparePartsInventoryPageProps) {
  const [searchInput, setSearchInput] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<'All' | SparePartCategory>(
    'All',
  )
  const [healthFilter, setHealthFilter] = useState<StockHealthFilter>('All')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [addModalOpen, setAddModalOpen] = useState(false)
  const [requestModalOpen, setRequestModalOpen] = useState(false)
  const [adjustPart, setAdjustPart] = useState<SparePartRecord | null>(null)
  const [detailsPart, setDetailsPart] = useState<SparePartRecord | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const debouncedSearch = useDebounce(searchInput, 300)
  const debouncedGlobal = useDebounce(globalSearchQuery, 300)
  const effectiveSearch = (debouncedSearch || debouncedGlobal).trim().toLowerCase()

  const filterQuery = buildListQuery({
    search: effectiveSearch,
    category: categoryFilter,
    health: healthFilter,
  })
  const { items: filteredResults, error: filterError } = useServerFilteredList(
    parts,
    filterQuery,
    onFilterParts,
  )
  const filteredParts = filteredResults ?? EMPTY_SERVER_LIST

  const totalPages = Math.max(1, Math.ceil(filteredParts.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)

  const paginatedParts = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredParts.slice(start, start + pageSize)
  }, [filteredParts, safePage, pageSize])

  const hasFilters =
    Boolean(searchInput) || categoryFilter !== 'All' || healthFilter !== 'All'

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
            Spare Parts &amp; Inventory
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Manage OEM spares, stock thresholds, pricing, and inventory manager requests.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isSuperAdmin ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => onNavigateToTransfer()}
                className="border-[#175441]/40 text-[#175441] hover:bg-[#175441]/10"
              >
                <ArrowRightLeft className="size-4" aria-hidden="true" />
                Stock Transfer
              </Button>

              <Button
                type="button"
                onClick={() => setAddModalOpen(true)}
                className="bg-[#175441] font-medium text-white hover:bg-[#114233]"
              >
                <Plus className="size-4" aria-hidden="true" />
                Add Spare Parts
              </Button>
            </>
          ) : (
            onCreateRequest && (
              <Button
                type="button"
                onClick={() => setRequestModalOpen(true)}
                className="bg-[#175441] font-medium text-white hover:bg-[#114233]"
              >
                <Plus className="size-4" aria-hidden="true" />
                Request Stock
              </Button>
            )
          )}
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-700" aria-hidden="true" />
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

      {/* Top of Table: Stock Requests */}
      <StockRequestsPanel
        requests={requests}
        parts={parts}
        onFilterRequests={onFilterStockRequests}
        canManageApprovals={isSuperAdmin}
        onApprove={(id) => {
          onApproveRequest(id)
          setToast(
            'Stock request approved — now visible in Inventory Manager Incoming Stock.',
          )
        }}
        onReject={(id) => {
          onRejectRequest(id)
          setToast('Stock request rejected.')
        }}
        onOpenTransferForRequest={(req) => onNavigateToTransfer(req)}
      />

      {/* Spare Parts Catalog Table */}
      <Card className="border-border/80">
        <CardHeader className="space-y-4 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base font-semibold text-foreground">
              Spare Parts Catalog ({filteredParts.length})
            </CardTitle>
            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchInput('')
                  setCategoryFilter('All')
                  setHealthFilter('All')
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
            <div className="relative flex items-center">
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
                placeholder="Search part name, barcode, SKU..."
                aria-label="Search spare parts"
                className="h-10 pl-9 text-sm"
              />
            </div>

            <SelectField
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value as 'All' | SparePartCategory)
                setCurrentPage(1)
              }}
              className="h-10 text-sm"
            >
              <option value="All">All Categories</option>
              <option value="Engine Service">Engine Service</option>
              <option value="Braking System">Braking System</option>
              <option value="Filters & Fluids">Filters &amp; Fluids</option>
              <option value="EV Thermal">EV Thermal</option>
              <option value="Suspension">Suspension</option>
              <option value="Electrical">Electrical</option>
            </SelectField>

            <SelectField
              aria-label="Filter by stock status"
              value={healthFilter}
              onChange={(e) => {
                setHealthFilter(e.target.value as StockHealthFilter)
                setCurrentPage(1)
              }}
              className="h-10 text-sm"
            >
              <option value="All">Stock Health: All</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Optimal">Optimal</option>
              <option value="Overstock">Overstock</option>
            </SelectField>
          </div>
        </CardHeader>

        <CardContent className="px-4 pb-5 sm:px-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Spare Part Name</TableHead>
                <TableHead>Barcode Number</TableHead>
                <TableHead>Available</TableHead>
                <TableHead>Min / Max Count</TableHead>
                <TableHead>Purchasing / Selling</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedParts.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-10 text-center text-sm text-muted-foreground"
                  >
                    No spare parts match the selected filters.
                  </TableCell>
                </TableRow>
              ) : (
                paginatedParts.map((part) => {
                  const status = getStockStatus(part)
                  return (
                    <TableRow
                      key={part.id}
                      onClick={() => setDetailsPart(part)}
                      className="cursor-pointer"
                    >
                      <TableCell>
                        <div className="font-medium text-foreground">
                          {part.name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          <span className="font-mono text-primary">
                            {part.sku}
                          </span>{' '}
                          &bull; {part.brand} &bull; {part.category}
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-mono text-sm text-foreground">
                        {part.barcode}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                            {part.availableCount}
                          </span>
                          <Badge variant={status.variant}>{status.label}</Badge>
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-mono text-sm tabular-nums text-muted-foreground">
                        <span className="text-foreground">{part.minCount}</span>
                        {' / '}
                        <span className="text-foreground">{part.maxCount}</span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm tabular-nums">
                        <div className="text-xs text-muted-foreground">
                          Buy: ₹{part.purchasingPrice.toLocaleString('en-IN')}
                        </div>
                        <div className="font-medium text-[#175441]">
                          Sell: ₹{part.sellingPrice.toLocaleString('en-IN')}
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`View ${part.name}`}
                            onClick={(e) => {
                              e.stopPropagation()
                              setDetailsPart(part)
                            }}
                            className="size-8 text-muted-foreground hover:text-primary"
                          >
                            <Eye className="size-4" />
                          </Button>
                          {isSuperAdmin && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation()
                                setAdjustPart(part)
                              }}
                              className="h-8 gap-1 px-2.5 text-xs"
                            >
                              <SlidersHorizontal className="size-3.5" />
                              Adjust
                            </Button>
                          )}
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
            totalItems={filteredParts.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setCurrentPage(1)
            }}
            itemLabel="spare parts"
          />
        </CardContent>
      </Card>

      <AddSparePartModal
        open={addModalOpen}
        onOpenChange={setAddModalOpen}
        onAddPart={async (values) => {
          const created = await onAddPart(values)
          setCurrentPage(1)
          setToast(
            `Added spare part ${created.name} (Barcode: ${created.barcode}).`,
          )
        }}
      />

      <AdjustStockModal
        part={adjustPart}
        open={Boolean(adjustPart)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setAdjustPart(null)
        }}
        onAdjustPart={async (partId, values) => {
          await onAdjustPart(partId, values)
          setToast('Spare part stock and pricing adjusted.')
        }}
      />

      {onCreateRequest && (
        <RequestStockModal
          open={requestModalOpen}
          onOpenChange={setRequestModalOpen}
          parts={parts}
          availableBranches={availableBranches}
          operatorName={operatorName}
          onSubmit={async (values) => {
            await onCreateRequest(values)
            setToast(
              `Submitted stock request for ${values.requestedQty} × ${values.partName} to Super Admin. Notification sent.`,
            )
          }}
        />
      )}

      <SparePartDetailsModal
        part={detailsPart}
        open={Boolean(detailsPart)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setDetailsPart(null)
        }}
        onOpenAdjust={isSuperAdmin ? (part) => setAdjustPart(part) : undefined}
      />
    </div>
  )
}
