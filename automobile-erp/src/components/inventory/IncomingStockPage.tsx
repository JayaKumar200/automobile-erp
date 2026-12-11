import { useMemo, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  ArrowRightLeft,
  Check,
  CheckCircle2,
  PackageCheck,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from 'lucide-react'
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
import { Textarea } from '@/components/ui/textarea'
import { useDebounce } from '@/hooks/use-debounce'
import {
  EMPTY_SERVER_LIST,
  useServerFilteredList,
} from '@/hooks/use-server-filtered-list'
import { buildListQuery } from '@/lib/list-query'
import type {
  IncomingStockStatus,
  StockRequestRecord,
  StockTransferRecord,
} from '@/types/spare-parts'

interface IncomingStockPageProps {
  requests: StockRequestRecord[]
  transfers?: StockTransferRecord[]
  operatorName: string
  currentUserEmail?: string
  isLoading: boolean
  loadError: string | null
  globalSearchQuery?: string
  onRefresh: () => Promise<void>
  onFilterIncoming: (query: string) => Promise<StockRequestRecord[]>
  onConfirmIncoming: (id: string, note?: string) => Promise<void>
  onCancelIncoming: (id: string, note?: string) => Promise<void>
  onRespondTransfer?: (
    id: string,
    decision: 'Accepted' | 'Rejected',
    note?: string,
  ) => Promise<void>
}

function getIncomingBadgeVariant(status: IncomingStockStatus) {
  switch (status) {
    case 'Pending Confirmation':
      return 'warning'
    case 'Confirmed':
      return 'success'
    case 'Cancelled':
      return 'destructive'
  }
}

export function IncomingStockPage({
  requests,
  transfers = [],
  operatorName,
  currentUserEmail = '',
  isLoading,
  loadError,
  globalSearchQuery = '',
  onRefresh,
  onFilterIncoming,
  onConfirmIncoming,
  onCancelIncoming,
  onRespondTransfer,
}: IncomingStockPageProps) {
  const [searchInput, setSearchInput] = useState('')
  const [incomingFilter, setIncomingFilter] = useState<
    'All' | IncomingStockStatus
  >('All')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [actionDialog, setActionDialog] = useState<{
    mode: 'confirm' | 'cancel'
    item: StockRequestRecord
  } | null>(null)
  const [transferActionDialog, setTransferActionDialog] = useState<{
    decision: 'Accepted' | 'Rejected'
    transfer: StockTransferRecord
  } | null>(null)
  const [actionNote, setActionNote] = useState('')
  const [actionSubmitting, setActionSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const debouncedSearch = useDebounce(searchInput, 250)
  const debouncedGlobal = useDebounce(globalSearchQuery, 250)
  const effectiveSearch = (debouncedSearch || debouncedGlobal).trim().toLowerCase()

  const assignedTransfers = useMemo(() => {
    const emailLower = currentUserEmail.trim().toLowerCase()
    const nameLower = operatorName.trim().toLowerCase()
    return transfers.filter((trf) => {
      const targetEmail = (trf.targetManagerEmail || '').trim().toLowerCase()
      const targetName = trf.targetManager.trim().toLowerCase()
      if (emailLower && targetEmail) {
        return targetEmail === emailLower
      }
      return targetName === nameLower
    })
  }, [transfers, currentUserEmail, operatorName])

  const pendingTransfersCount = useMemo(
    () =>
      assignedTransfers.filter(
        (t) => (t.managerDecision ?? 'Pending') === 'Pending',
      ).length,
    [assignedTransfers],
  )

  const handleRespondTransferSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!transferActionDialog || !onRespondTransfer) return
    setActionSubmitting(true)
    setActionError(null)
    try {
      await onRespondTransfer(
        transferActionDialog.transfer.id,
        transferActionDialog.decision,
        actionNote,
      )
      setToast(
        transferActionDialog.decision === 'Accepted'
          ? `Accepted ${transferActionDialog.transfer.quantity} × ${transferActionDialog.transfer.partName}. Super Admin notified.`
          : `Rejected ${transferActionDialog.transfer.quantity} × ${transferActionDialog.transfer.partName}. Super Admin notified.`,
      )
      setTransferActionDialog(null)
      setActionNote('')
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to update stock transfer decision.',
      )
    } finally {
      setActionSubmitting(false)
    }
  }

  // Approved or Transferred stock requests appear in Incoming Stock
  const incomingItems = useMemo(
    () =>
      requests.filter(
        (r) => r.status === 'Approved' || r.status === 'Transferred',
      ),
    [requests],
  )

  const pendingMyRequests = useMemo(
    () => requests.filter((r) => r.status === 'Pending'),
    [requests],
  )

  const filterQuery = buildListQuery({
    search: effectiveSearch,
    incomingStatus: incomingFilter,
  })
  const { items: filteredResults, error: filterError } =
    useServerFilteredList(requests, filterQuery, onFilterIncoming)
  const filteredRequests = filteredResults ?? EMPTY_SERVER_LIST
  const filteredIncoming = useMemo(
    () =>
      filteredRequests.filter(
        (request) => request.status === 'Approved' || request.status === 'Transferred',
      ),
    [filteredRequests],
  )

  const totalPages = Math.max(1, Math.ceil(filteredIncoming.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedIncoming = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredIncoming.slice(start, start + pageSize)
  }, [filteredIncoming, safePage, pageSize])

  const stats = useMemo(() => {
    const awaiting = incomingItems.filter(
      (i) => (i.incomingStatus ?? 'Pending Confirmation') === 'Pending Confirmation',
    ).length
    const confirmed = incomingItems.filter(
      (i) => i.incomingStatus === 'Confirmed',
    ).length
    const cancelled = incomingItems.filter(
      (i) => i.incomingStatus === 'Cancelled',
    ).length
    return {
      awaiting,
      confirmed,
      cancelled,
      pendingApproval: pendingMyRequests.length,
    }
  }, [incomingItems, pendingMyRequests.length])

  const handleConfirmOrCancel = async (e: FormEvent) => {
    e.preventDefault()
    if (!actionDialog) return
    setActionSubmitting(true)
    setActionError(null)
    const code = actionDialog.item.requestCode || actionDialog.item.id
    try {
      if (actionDialog.mode === 'confirm') {
        await onConfirmIncoming(actionDialog.item.id, actionNote)
        setToast(
          `Confirmed incoming stock ${code} (${actionDialog.item.requestedQty} × ${actionDialog.item.partName}). Notification sent.`,
        )
      } else {
        await onCancelIncoming(actionDialog.item.id, actionNote)
        setToast(
          `Cancelled incoming stock ${code} (${actionDialog.item.partName}). Notification sent.`,
        )
      }
      setActionDialog(null)
      setActionNote('')
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to update incoming stock.',
      )
    } finally {
      setActionSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {filterError && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
          {filterError}
        </div>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Incoming Stock
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Review Super Admin–approved stock requests and assigned stock transfers.
            Accept or reject shipments — Super Admin is notified immediately.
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
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900"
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

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Awaiting Confirmation
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-amber-600">
              {stats.awaiting}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Confirmed Received
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-[#175441]">
              {stats.confirmed}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Cancelled
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
              {stats.cancelled}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Pending Super Admin Approval
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
              {stats.pendingApproval}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Transferred Stock Assigned to Inventory Manager (Accept / Reject) */}
      <Card className="border-border/80">
        <CardHeader className="px-4 pt-4 pb-3 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ArrowRightLeft className="size-4 text-[#175441]" />
                Transferred Stock Assigned to You ({assignedTransfers.length})
              </CardTitle>
              <CardDescription>
                Stock dispatched to {operatorName} by Super Admin. Accept or
                Reject each shipment — Super Admin is notified immediately.
              </CardDescription>
            </div>
            {pendingTransfersCount > 0 && (
              <Badge variant="warning">
                {pendingTransfersCount} Pending Review
              </Badge>
            )}
          </div>
        </CardHeader>
        <Separator />
        <CardContent className="p-4 sm:p-5">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Spare Part &amp; Barcode</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Destination Branch</TableHead>
                <TableHead>Dispatched</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {assignedTransfers.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-8 text-center text-sm text-muted-foreground"
                  >
                    No stock transfers assigned to {operatorName} yet.
                  </TableCell>
                </TableRow>
              ) : (
                assignedTransfers.map((trf) => {
                  const decision = trf.managerDecision ?? 'Pending'
                  return (
                    <TableRow key={trf.id}>
                      <TableCell>
                        <div className="font-medium text-foreground">
                          {trf.partName}
                        </div>
                        <div className="font-mono text-xs text-muted-foreground">
                          {trf.barcode || trf.id}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono font-semibold tabular-nums text-foreground">
                        {trf.quantity}
                      </TableCell>
                      <TableCell className="text-sm text-foreground">
                        {trf.targetBranch}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        <div>{trf.transferredAt}</div>
                        {trf.dispatchedBy && (
                          <div>By {trf.dispatchedBy}</div>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            decision === 'Accepted'
                              ? 'success'
                              : decision === 'Rejected'
                                ? 'destructive'
                                : 'warning'
                          }
                        >
                          {decision === 'Pending'
                            ? 'Pending Accept / Reject'
                            : decision}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        {decision === 'Pending' && onRespondTransfer ? (
                          <div className="inline-flex items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setActionNote('')
                                setTransferActionDialog({
                                  decision: 'Accepted',
                                  transfer: trf,
                                })
                              }}
                              aria-label={`Accept transfer ${trf.partName}`}
                              title="Accept Transfer"
                              className="size-8 text-[#175441] hover:bg-[#175441]/10 hover:text-[#175441]"
                            >
                              <Check className="size-4" aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setActionNote('')
                                setTransferActionDialog({
                                  decision: 'Rejected',
                                  transfer: trf,
                                })
                              }}
                              aria-label={`Reject transfer ${trf.partName}`}
                              title="Reject Transfer"
                              className="size-8 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            >
                              <X className="size-4" aria-hidden="true" />
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            {trf.decisionNote || trf.decidedAt || decision}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Approved Incoming Stock Table */}
      <Card className="border-border/80">
        <CardHeader className="px-4 pt-4 pb-3 sm:px-5">
          <CardTitle>Approved Stock Requests Queue</CardTitle>
          <CardDescription>
            Requests submitted in Spare Parts &amp; Inventory and approved by
            Super Admin appear here to Accept or Reject.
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
                  placeholder="Search request code, part name, barcode, branch..."
                  className="pl-9"
                />
              </div>
            </Field>

            <Field className="lg:col-span-4">
              <Select
                value={incomingFilter}
                onValueChange={(val) => {
                  setIncomingFilter(val as 'All' | IncomingStockStatus)
                  setCurrentPage(1)
                }}
              >
                <SelectTrigger aria-label="Filter incoming stock status">
                  <SelectValue placeholder="All Confirmation Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Confirmation Status</SelectItem>
                  <SelectItem value="Pending Confirmation">
                    Pending Confirmation
                  </SelectItem>
                  <SelectItem value="Confirmed">Confirmed</SelectItem>
                  <SelectItem value="Cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </Field>

            <div className="flex items-center justify-end lg:col-span-2">
              {(searchInput || incomingFilter !== 'All') && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchInput('')
                    setIncomingFilter('All')
                    setCurrentPage(1)
                  }}
                >
                  <RotateCcw className="size-3.5" />
                  Reset
                </Button>
              )}
            </div>
          </div>

          {isLoading && requests.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
              <Spinner className="size-5 text-[#175441]" />
              <span>Loading incoming stock...</span>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Request #</TableHead>
                    <TableHead>Spare Part</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead>Target Branch</TableHead>
                    <TableHead>Requested / Approved By</TableHead>
                    <TableHead>Approval Stage</TableHead>
                    <TableHead>Receipt Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedIncoming.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={8}
                        className="py-10 text-center text-sm text-muted-foreground"
                      >
                        <div className="flex flex-col items-center gap-2">
                          <PackageCheck className="size-7 text-muted-foreground/60" />
                          <span>
                            {incomingItems.length === 0
                              ? 'No approved incoming stock yet. Once Super Admin approves a stock request, it will appear here.'
                              : 'No incoming stock records match your filters.'}
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedIncoming.map((item) => {
                      const code = item.requestCode || item.id
                      const incomingState: IncomingStockStatus =
                        item.incomingStatus ?? 'Pending Confirmation'
                      const canAct = incomingState === 'Pending Confirmation'
                      return (
                        <TableRow key={item.id}>
                          <TableCell className="whitespace-nowrap font-mono text-[13px] font-semibold text-[#175441]">
                            {code}
                          </TableCell>
                          <TableCell>
                            <div className="text-sm font-medium text-foreground">
                              {item.partName}
                            </div>
                            {item.barcode && (
                              <div className="font-mono text-xs text-muted-foreground">
                                {item.barcode}
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="whitespace-nowrap font-semibold tabular-nums">
                            {item.requestedQty}
                          </TableCell>
                          <TableCell className="text-sm text-foreground">
                            {item.targetBranch}
                          </TableCell>
                          <TableCell>
                            <div className="text-sm text-foreground">
                              Req: {item.requestedBy}
                            </div>
                            {item.approvedBy && (
                              <div className="text-xs text-muted-foreground">
                                Approved: {item.approvedBy}
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant="info">{item.status}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={getIncomingBadgeVariant(incomingState)}
                            >
                              {incomingState}
                            </Badge>
                            {item.confirmedBy && (
                              <div className="mt-1 text-[11px] text-muted-foreground">
                                By {item.confirmedBy}
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-right">
                            {canAct ? (
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => {
                                    setActionNote('')
                                    setActionDialog({
                                      mode: 'confirm',
                                      item,
                                    })
                                  }}
                                  aria-label={`Accept incoming request ${code}`}
                                  title="Accept Stock"
                                  className="size-8 text-[#175441] hover:bg-[#175441]/10 hover:text-[#175441]"
                                >
                                  <Check className="size-4" aria-hidden="true" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => {
                                    setActionNote('')
                                    setActionDialog({
                                      mode: 'cancel',
                                      item,
                                    })
                                  }}
                                  aria-label={`Reject incoming request ${code}`}
                                  title="Reject Stock"
                                  className="size-8 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                >
                                  <X className="size-4" aria-hidden="true" />
                                </Button>
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                {item.actionNote || item.actionAt || 'Completed'}
                              </span>
                            )}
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
                totalItems={filteredIncoming.length}
                onPageChange={setCurrentPage}
                onPageSizeChange={(nextSize) => {
                  setPageSize(nextSize)
                  setCurrentPage(1)
                }}
                itemLabel="incoming shipments"
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Accept / Reject Approved Request Dialog */}
      <Dialog
        open={Boolean(actionDialog)}
        onOpenChange={(open) => {
          if (!open) setActionDialog(null)
        }}
      >
        <DialogContent
          className="max-w-md"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>
              {actionDialog?.mode === 'confirm'
                ? 'Accept Approved Incoming Stock'
                : 'Reject Approved Incoming Stock'}
            </DialogTitle>
            <DialogDescription>
              {actionDialog &&
                `${actionDialog.item.requestCode || actionDialog.item.id} · ${actionDialog.item.requestedQty} × ${actionDialog.item.partName} (${actionDialog.item.targetBranch})`}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmOrCancel} className="space-y-4">
            <Field>
              <FieldLabel htmlFor="inc-action-note">
                {actionDialog?.mode === 'confirm'
                  ? 'Receipt Remarks (Optional)'
                  : 'Rejection Reason (Optional)'}
              </FieldLabel>
              <Textarea
                id="inc-action-note"
                rows={3}
                value={actionNote}
                onChange={(e) => setActionNote(e.target.value)}
                placeholder={
                  actionDialog?.mode === 'confirm'
                    ? 'e.g. Verified quantity and condition at branch store'
                    : 'e.g. Damaged packaging, wrong part, or no longer needed'
                }
              />
            </Field>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setActionDialog(null)}
                disabled={actionSubmitting}
              >
                Back
              </Button>
              <Button
                type="submit"
                disabled={actionSubmitting}
                variant={
                  actionDialog?.mode === 'cancel' ? 'destructive' : 'default'
                }
                className={
                  actionDialog?.mode === 'confirm'
                    ? 'bg-[#175441] text-white hover:bg-[#114233]'
                    : ''
                }
              >
                {actionSubmitting && <Spinner className="mr-1.5 size-4" />}
                {actionDialog?.mode === 'confirm'
                  ? 'Accept Stock'
                  : 'Reject Stock'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Accept / Reject Transferred Stock Dialog */}
      <Dialog
        open={Boolean(transferActionDialog)}
        onOpenChange={(open) => {
          if (!open) setTransferActionDialog(null)
        }}
      >
        <DialogContent
          className="max-w-md"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>
              {transferActionDialog?.decision === 'Accepted'
                ? 'Accept Transferred Stock'
                : 'Reject Transferred Stock'}
            </DialogTitle>
            <DialogDescription>
              {transferActionDialog &&
                `${transferActionDialog.transfer.quantity} × ${transferActionDialog.transfer.partName} → ${transferActionDialog.transfer.targetBranch}`}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRespondTransferSubmit} className="space-y-4">
            <Field>
              <FieldLabel htmlFor="trf-decision-note">
                {transferActionDialog?.decision === 'Accepted'
                  ? 'Receipt Note (Optional)'
                  : 'Rejection Reason (Optional)'}
              </FieldLabel>
              <Textarea
                id="trf-decision-note"
                rows={3}
                value={actionNote}
                onChange={(e) => setActionNote(e.target.value)}
                placeholder={
                  transferActionDialog?.decision === 'Accepted'
                    ? 'e.g. Stock received and verified at branch bin'
                    : 'e.g. Quantity mismatch or damaged items'
                }
              />
            </Field>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setTransferActionDialog(null)}
                disabled={actionSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={actionSubmitting}
                variant={
                  transferActionDialog?.decision === 'Rejected'
                    ? 'destructive'
                    : 'default'
                }
                className={
                  transferActionDialog?.decision === 'Accepted'
                    ? 'bg-[#175441] text-white hover:bg-[#114233]'
                    : ''
                }
              >
                {actionSubmitting && <Spinner className="mr-1.5 size-4" />}
                {transferActionDialog?.decision === 'Accepted'
                  ? 'Confirm Accept'
                  : 'Confirm Reject'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
