import { useMemo, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  PackageCheck,
  Plus,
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
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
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
import type {
  CreateStockRequestValues,
  IncomingStockStatus,
  SparePartRecord,
  StockRequestRecord,
} from '@/types/spare-parts'

interface IncomingStockPageProps {
  requests: StockRequestRecord[]
  parts: SparePartRecord[]
  availableBranches: string[]
  operatorName: string
  isLoading: boolean
  loadError: string | null
  globalSearchQuery?: string
  onRefresh: () => Promise<void>
  onCreateRequest: (values: CreateStockRequestValues) => Promise<void>
  onConfirmIncoming: (id: string, note?: string) => Promise<void>
  onCancelIncoming: (id: string, note?: string) => Promise<void>
}

const CUSTOM_PART_SENTINEL = '__custom_part__'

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
  parts,
  availableBranches,
  operatorName,
  isLoading,
  loadError,
  globalSearchQuery = '',
  onRefresh,
  onCreateRequest,
  onConfirmIncoming,
  onCancelIncoming,
}: IncomingStockPageProps) {
  const [searchInput, setSearchInput] = useState('')
  const [incomingFilter, setIncomingFilter] = useState<
    'All' | IncomingStockStatus
  >('All')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [requestModalOpen, setRequestModalOpen] = useState(false)
  const [actionDialog, setActionDialog] = useState<{
    mode: 'confirm' | 'cancel'
    item: StockRequestRecord
  } | null>(null)
  const [actionNote, setActionNote] = useState('')
  const [actionSubmitting, setActionSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const debouncedSearch = useDebounce(searchInput, 250)
  const debouncedGlobal = useDebounce(globalSearchQuery, 250)
  const effectiveSearch = (debouncedSearch || debouncedGlobal).trim().toLowerCase()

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

  const filteredIncoming = useMemo(() => {
    return incomingItems.filter((item) => {
      const incomingState: IncomingStockStatus =
        item.incomingStatus ?? 'Pending Confirmation'
      const matchesStatus =
        incomingFilter === 'All' || incomingState === incomingFilter

      const code = item.requestCode || item.id
      const matchesSearch =
        !effectiveSearch ||
        code.toLowerCase().includes(effectiveSearch) ||
        item.partName.toLowerCase().includes(effectiveSearch) ||
        item.barcode.toLowerCase().includes(effectiveSearch) ||
        item.targetBranch.toLowerCase().includes(effectiveSearch) ||
        item.requestedBy.toLowerCase().includes(effectiveSearch)

      return matchesStatus && matchesSearch
    })
  }, [incomingItems, incomingFilter, effectiveSearch])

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
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Incoming Stock
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Review Super Admin–approved stock allocations and confirm receipt or
            cancel incoming shipments with live notifications.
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
            onClick={() => setRequestModalOpen(true)}
            className="bg-[#175441] font-medium text-white hover:bg-[#114233]"
          >
            <Plus className="size-4" />
            Request Stock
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

      {/* Approved Incoming Stock Table */}
      <Card className="border-border/80">
        <CardHeader className="px-4 pt-4 pb-3 sm:px-5">
          <CardTitle>Approved Incoming Stock Queue</CardTitle>
          <CardDescription>
            Items approved or dispatched by Super Admin appear here for final
            Confirm Stock or Cancel action.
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
                              <div className="flex items-center justify-end gap-1.5">
                                <Button
                                  type="button"
                                  size="sm"
                                  onClick={() => {
                                    setActionNote('')
                                    setActionDialog({
                                      mode: 'confirm',
                                      item,
                                    })
                                  }}
                                  className="h-8 bg-[#175441] px-2.5 text-xs text-white hover:bg-[#114233]"
                                >
                                  <Check className="size-3.5" />
                                  Confirm Stock
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setActionNote('')
                                    setActionDialog({
                                      mode: 'cancel',
                                      item,
                                    })
                                  }}
                                  className="h-8 border-rose-200 px-2.5 text-xs text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                                >
                                  <X className="size-3.5" />
                                  Cancel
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

      {/* Request Stock Modal (for Inventory Manager) */}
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

      {/* Confirm / Cancel Incoming Stock Dialog */}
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
                ? 'Confirm Incoming Stock Receipt'
                : 'Cancel Incoming Stock'}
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
                  : 'Cancellation Reason (Optional)'}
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
                  ? 'Confirm Stock'
                  : 'Cancel Stock'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function RequestStockModal({
  open,
  onOpenChange,
  parts,
  availableBranches,
  operatorName,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  parts: SparePartRecord[]
  availableBranches: string[]
  operatorName: string
  onSubmit: (values: CreateStockRequestValues) => Promise<void>
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-lg"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {open && (
          <RequestStockBody
            parts={parts}
            availableBranches={availableBranches}
            operatorName={operatorName}
            onClose={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function RequestStockBody({
  parts,
  availableBranches,
  operatorName,
  onClose,
  onSubmit,
}: {
  parts: SparePartRecord[]
  availableBranches: string[]
  operatorName: string
  onClose: () => void
  onSubmit: (values: CreateStockRequestValues) => Promise<void>
}) {
  const [partId, setPartId] = useState(
    parts[0]?.id ?? CUSTOM_PART_SENTINEL,
  )
  const [partName, setPartName] = useState(parts[0]?.name ?? '')
  const [barcode, setBarcode] = useState(parts[0]?.barcode ?? '')
  const [requestedQty, setRequestedQty] = useState('1')
  const [targetBranch, setTargetBranch] = useState(availableBranches[0] ?? '')
  const [priority, setPriority] = useState<'Urgent' | 'Standard'>('Standard')
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSelectPart = (val: string) => {
    setPartId(val)
    if (val === CUSTOM_PART_SENTINEL) {
      setPartName('')
      setBarcode('')
      return
    }
    const found = parts.find((p) => p.id === val)
    if (found) {
      setPartName(found.name)
      setBarcode(found.barcode)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!partName.trim()) {
      setError('Spare part name is required.')
      return
    }
    if (!targetBranch.trim()) {
      setError('Target branch is required.')
      return
    }
    if ((Number(requestedQty) || 0) < 1) {
      setError('Quantity must be at least 1.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      await onSubmit({
        partId: partId === CUSTOM_PART_SENTINEL ? '' : partId,
        partName: partName.trim(),
        barcode: barcode.trim(),
        requestedQty,
        targetBranch: targetBranch.trim(),
        priority,
        reason: reason.trim(),
        requestedBy: operatorName,
      })
      onClose()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to submit stock request.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Raise Stock Request</DialogTitle>
        <DialogDescription>
          Submit a spare part request to Super Admin. Once approved, it appears
          in Incoming Stock for confirmation.
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={handleSubmit} noValidate>
        <FieldGroup>
          {error && <FieldError>{error}</FieldError>}
          {parts.length > 0 && (
            <Field>
              <FieldLabel htmlFor="req-part-select">
                Select Catalog Part
              </FieldLabel>
              <Select value={partId} onValueChange={handleSelectPart}>
                <SelectTrigger id="req-part-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {parts.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} ({p.availableCount} in stock)
                    </SelectItem>
                  ))}
                  <SelectItem value={CUSTOM_PART_SENTINEL}>
                    + Custom / Unlisted Part
                  </SelectItem>
                </SelectContent>
              </Select>
            </Field>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="req-part-name">Part Name *</FieldLabel>
              <Input
                id="req-part-name"
                value={partName}
                onChange={(e) => {
                  setPartName(e.target.value)
                  setError(null)
                }}
                placeholder="e.g. Bosch Oil Filter"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="req-barcode">Barcode / SKU</FieldLabel>
              <Input
                id="req-barcode"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="Barcode or SKU"
                className="font-mono"
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="req-qty">Quantity *</FieldLabel>
              <Input
                id="req-qty"
                type="number"
                min={1}
                value={requestedQty}
                onChange={(e) => setRequestedQty(e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="req-priority">Priority</FieldLabel>
              <Select
                value={priority}
                onValueChange={(v) => setPriority(v as 'Urgent' | 'Standard')}
              >
                <SelectTrigger id="req-priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Standard">Standard</SelectItem>
                  <SelectItem value="Urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="req-branch">Branch *</FieldLabel>
              <Input
                id="req-branch"
                value={targetBranch}
                onChange={(e) => setTargetBranch(e.target.value)}
                placeholder="Target branch"
              />
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="req-reason">Request Reason / Notes</FieldLabel>
            <Textarea
              id="req-reason"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Bay replenishment or urgent vehicle job requirement"
            />
          </Field>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="bg-[#175441] text-white hover:bg-[#114233]"
            >
              {saving && <Spinner className="mr-1.5 size-4" />}
              Submit Request
            </Button>
          </DialogFooter>
        </FieldGroup>
      </form>
    </>
  )
}
