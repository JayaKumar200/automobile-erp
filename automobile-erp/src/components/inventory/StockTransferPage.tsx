import { useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRightLeft,
  CheckCircle2,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTablePagination } from '@/components/ui/data-table-pagination'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SelectField } from '@/components/ui/select-field'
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
import type {
  SparePartRecord,
  StockRequestRecord,
  StockTransferRecord,
  StockTransferValues,
  TransferStatus,
} from '@/types/spare-parts'

interface StockTransferPageProps {
  parts: SparePartRecord[]
  requests: StockRequestRecord[]
  transfers: StockTransferRecord[]
  inventoryManagers?: string[]
  availableBranches?: string[]
  preselectedRequest?: StockRequestRecord | null
  globalSearchQuery?: string
  onConfirmTransfer: (values: StockTransferValues) => void
  onUpdateTransferStatus: (transferId: string, status: TransferStatus) => void
  onBackToInventory?: () => void
}

function getTransferBadgeVariant(status: TransferStatus) {
  switch (status) {
    case 'Dispatched':
      return 'info'
    case 'In Transit':
      return 'warning'
    case 'Received':
      return 'success'
  }
}

export function StockTransferPage({
  parts,
  requests,
  transfers,
  inventoryManagers = [],
  availableBranches = [],
  preselectedRequest,
  globalSearchQuery = '',
  onConfirmTransfer,
  onUpdateTransferStatus,
  onBackToInventory,
}: StockTransferPageProps) {
  const [showDispatchForm, setShowDispatchForm] = useState(
    Boolean(preselectedRequest),
  )
  const [searchInput, setSearchInput] = useState('')
  const [branchFilter, setBranchFilter] = useState<string>('All')
  const [statusFilter, setStatusFilter] = useState<'All' | TransferStatus>('All')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [toast, setToast] = useState<string | null>(null)

  const debouncedSearch = useDebounce(searchInput, 300)
  const debouncedGlobal = useDebounce(globalSearchQuery, 300)
  const effectiveSearch = (debouncedSearch || debouncedGlobal).trim().toLowerCase()

  const branchOptions = useMemo(() => {
    const set = new Set<string>([
      ...availableBranches,
      ...transfers.map((t) => t.targetBranch).filter(Boolean),
    ])
    return Array.from(set)
  }, [availableBranches, transfers])

  const filteredTransfers = useMemo(() => {
    return transfers.filter((item) => {
      const matchesQuery =
        !effectiveSearch ||
        item.id.toLowerCase().includes(effectiveSearch) ||
        item.partName.toLowerCase().includes(effectiveSearch) ||
        item.barcode.includes(effectiveSearch) ||
        item.targetManager.toLowerCase().includes(effectiveSearch) ||
        (item.requestId ?? '').toLowerCase().includes(effectiveSearch)

      const matchesBranch =
        branchFilter === 'All' || item.targetBranch === branchFilter
      const matchesStatus =
        statusFilter === 'All' || item.status === statusFilter

      return matchesQuery && matchesBranch && matchesStatus
    })
  }, [transfers, effectiveSearch, branchFilter, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filteredTransfers.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)

  const paginatedTransfers = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredTransfers.slice(start, start + pageSize)
  }, [filteredTransfers, safePage, pageSize])

  const hasFilters =
    Boolean(searchInput) || branchFilter !== 'All' || statusFilter !== 'All'

  const handleDispatchComplete = (values: StockTransferValues) => {
    onConfirmTransfer(values)
    setShowDispatchForm(false)
    setCurrentPage(1)
    const part = parts.find((p) => p.id === values.partId)
    setToast(
      `Dispatched ${values.quantity} × ${part?.name ?? 'spare part'} to ${values.targetManager} (${values.targetBranch}). Available stock updated.`,
    )
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Transfer Stock
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Track branch stock transfers and dispatch approved inventory manager requests.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onBackToInventory && (
            <Button
              type="button"
              variant="outline"
              onClick={onBackToInventory}
              className="gap-1.5"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Spare Parts Catalog
            </Button>
          )}
          <Button
            type="button"
            onClick={() => setShowDispatchForm((prev) => !prev)}
            className="bg-[#175441] font-medium text-white hover:bg-[#114233]"
          >
            <Plus className="size-4" aria-hidden="true" />
            {showDispatchForm ? 'Close Transfer Form' : 'New Stock Transfer'}
          </Button>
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

      {/* Inline Stock Transfer Dispatch Form (Not a modal) */}
      {showDispatchForm && (
        <InlineTransferForm
          key={preselectedRequest?.id ?? 'inline-transfer'}
          parts={parts}
          requests={requests}
          inventoryManagers={inventoryManagers}
          availableBranches={branchOptions}
          preselectedRequest={preselectedRequest}
          onCancel={() => setShowDispatchForm(false)}
          onSubmitTransfer={handleDispatchComplete}
        />
      )}

      {/* Total Transfer Stock Data Table */}
      <Card className="border-border/80">
        <CardHeader className="space-y-4 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base font-semibold text-foreground">
              Stock Transfer History ({filteredTransfers.length})
            </CardTitle>
            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchInput('')
                  setBranchFilter('All')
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
                placeholder="Search transfer ID, part, barcode, manager..."
                aria-label="Search stock transfers"
                className="h-10 pl-9 text-sm"
              />
            </div>

            <SelectField
              aria-label="Filter by destination branch"
              value={branchFilter}
              onChange={(e) => {
                setBranchFilter(e.target.value)
                setCurrentPage(1)
              }}
              className="h-10 text-sm"
            >
              <option value="All">All Branches</option>
              {branchOptions.map((branch) => (
                <option key={branch} value={branch}>
                  {branch}
                </option>
              ))}
            </SelectField>

            <SelectField
              aria-label="Filter by transfer status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'All' | TransferStatus)
                setCurrentPage(1)
              }}
              className="h-10 text-sm"
            >
              <option value="All">All Statuses</option>
              <option value="Dispatched">Dispatched</option>
              <option value="In Transit">In Transit</option>
              <option value="Received">Received</option>
            </SelectField>
          </div>
        </CardHeader>

        <CardContent className="px-4 pb-5 sm:px-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Transfer ID</TableHead>
                <TableHead>Spare Part &amp; Barcode</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Inventory Manager &amp; Store</TableHead>
                <TableHead className="hidden md:table-cell">Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedTransfers.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="py-10 text-center text-sm text-muted-foreground"
                  >
                    No stock transfers match the selected filters.
                  </TableCell>
                </TableRow>
              ) : (
                paginatedTransfers.map((trf) => (
                  <TableRow key={trf.id}>
                    <TableCell className="whitespace-nowrap">
                      <div className="font-mono text-sm font-semibold text-[#175441]">
                        {trf.id}
                      </div>
                      {trf.requestId && (
                        <div className="text-xs text-muted-foreground">
                          Ref: {trf.requestId}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-foreground">
                        {trf.partName}
                      </div>
                      <div className="font-mono text-xs text-muted-foreground">
                        {trf.barcode}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-sm font-semibold tabular-nums text-foreground">
                      {trf.quantity}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-foreground">
                        {trf.targetManager}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {trf.targetBranch}
                      </div>
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-xs text-muted-foreground md:table-cell">
                      {trf.transferredAt}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge variant={getTransferBadgeVariant(trf.status)}>
                        {trf.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      {trf.status !== 'Received' ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onUpdateTransferStatus(trf.id, 'Received')}
                          className="h-8 px-2.5 text-xs"
                        >
                          Mark Received
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">Completed</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          <DataTablePagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filteredTransfers.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setCurrentPage(1)
            }}
            itemLabel="transfers"
          />
        </CardContent>
      </Card>
    </div>
  )
}

interface InlineTransferFormProps {
  parts: SparePartRecord[]
  requests: StockRequestRecord[]
  inventoryManagers: string[]
  availableBranches: string[]
  preselectedRequest?: StockRequestRecord | null
  onCancel: () => void
  onSubmitTransfer: (values: StockTransferValues) => void
}

function InlineTransferForm({
  parts,
  requests,
  inventoryManagers,
  availableBranches,
  preselectedRequest,
  onCancel,
  onSubmitTransfer,
}: InlineTransferFormProps) {
  const actionableRequests = requests.filter(
    (r) => r.status === 'Approved' || r.status === 'Pending',
  )

  const [values, setValues] = useState<StockTransferValues>({
    requestId: preselectedRequest?.id ?? '',
    partId: preselectedRequest?.partId ?? parts[0]?.id ?? '',
    targetManager:
      preselectedRequest?.requestedBy.replace(/\s*\(.*?\)\s*$/, '') ??
      inventoryManagers[0] ??
      '',
    targetBranch: preselectedRequest?.targetBranch ?? availableBranches[0] ?? '',
    quantity: preselectedRequest ? String(preselectedRequest.requestedQty) : '1',
    note: preselectedRequest?.reason ?? '',
  })
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const selectedPart = parts.find((p) => p.id === values.partId)
  const availableCount = selectedPart?.availableCount ?? 0
  const transferQty = Number(values.quantity) || 0
  const remainingAfter = availableCount - transferQty

  const handleSelectRequest = (requestId: string) => {
    if (!requestId) {
      setValues((p) => ({ ...p, requestId: '' }))
      return
    }
    const req = requests.find((r) => r.id === requestId)
    if (!req) return
    setValues({
      requestId: req.id,
      partId: req.partId,
      targetManager: req.requestedBy.replace(/\s*\(.*?\)\s*$/, ''),
      targetBranch: req.targetBranch,
      quantity: String(req.requestedQty),
      note: req.reason,
    })
    setError('')
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (!values.partId) {
      setError('Select a spare part to transfer.')
      return
    }
    if (!values.targetManager.trim() || !values.targetBranch.trim()) {
      setError('Inventory manager and destination store are required.')
      return
    }
    if (transferQty <= 0) {
      setError('Transfer quantity must be at least 1.')
      return
    }
    if (transferQty > availableCount) {
      setError(
        `Cannot transfer ${transferQty} units — only ${availableCount} available in central stock.`,
      )
      return
    }

    setIsSubmitting(true)
    window.setTimeout(() => {
      setIsSubmitting(false)
      onSubmitTransfer(values)
    }, 300)
  }

  return (
    <Card className="border-[#175441]/30 bg-card shadow-xs">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-[#175441]/10 text-[#175441]">
            <ArrowRightLeft className="size-4" aria-hidden="true" />
          </span>
          <CardTitle className="text-base font-semibold text-foreground">
            Dispatch Stock Transfer
          </CardTitle>
        </div>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && (
            <p
              role="alert"
              className="flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
            >
              <AlertCircle className="size-4 shrink-0" />
              <span>{error}</span>
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {actionableRequests.length > 0 && (
              <div className="space-y-1.5">
                <Label htmlFor="st-req">Stock Request (Optional)</Label>
                <SelectField
                  id="st-req"
                  value={values.requestId}
                  onChange={(e) => handleSelectRequest(e.target.value)}
                  disabled={isSubmitting}
                >
                  <option value="">Manual transfer (no request)</option>
                  {actionableRequests.map((req) => (
                    <option key={req.id} value={req.id}>
                      {req.requestCode || req.id} ({req.status}) — {req.partName} &times;{' '}
                      {req.requestedQty}
                    </option>
                  ))}
                </SelectField>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="st-part">Spare Part</Label>
              <SelectField
                id="st-part"
                value={values.partId}
                onChange={(e) => {
                  setValues((p) => ({ ...p, partId: e.target.value }))
                  setError('')
                }}
                disabled={isSubmitting || Boolean(values.requestId)}
              >
                {parts.map((part) => (
                  <option key={part.id} value={part.id}>
                    {part.name} (Avail: {part.availableCount})
                  </option>
                ))}
              </SelectField>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="st-mgr">Inventory Manager</Label>
              <Input
                id="st-mgr"
                list="st-mgr-list"
                placeholder="Enter inventory manager name"
                value={values.targetManager}
                onChange={(e) =>
                  setValues((p) => ({ ...p, targetManager: e.target.value }))
                }
                disabled={isSubmitting}
              />
              <datalist id="st-mgr-list">
                {inventoryManagers.map((mgr) => (
                  <option key={mgr} value={mgr} />
                ))}
              </datalist>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="st-branch">Destination Store</Label>
              <Input
                id="st-branch"
                list="st-branch-list"
                placeholder="Enter destination branch"
                value={values.targetBranch}
                onChange={(e) =>
                  setValues((p) => ({ ...p, targetBranch: e.target.value }))
                }
                disabled={isSubmitting}
              />
              <datalist id="st-branch-list">
                {availableBranches.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="st-qty">
                Quantity (Available: {availableCount})
              </Label>
              <Input
                id="st-qty"
                inputMode="numeric"
                value={values.quantity}
                onChange={(e) => {
                  setValues((p) => ({
                    ...p,
                    quantity: e.target.value.replace(/\D/g, ''),
                  }))
                  setError('')
                }}
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="st-note">Dispatch Note</Label>
              <Input
                id="st-note"
                placeholder="Challan or bay reference"
                value={values.note}
                onChange={(e) =>
                  setValues((p) => ({ ...p, note: e.target.value }))
                }
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
            <p className="text-sm text-muted-foreground">
              Remaining stock after transfer:{' '}
              <strong
                className={
                  remainingAfter < 0
                    ? 'font-mono text-destructive'
                    : 'font-mono text-[#175441]'
                }
              >
                {remainingAfter} units
              </strong>
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={onCancel}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-[#175441] text-white hover:bg-[#114233]"
              >
                {isSubmitting ? (
                  <>
                    <Spinner />
                    <span>Dispatching...</span>
                  </>
                ) : (
                  'Confirm Transfer'
                )}
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
