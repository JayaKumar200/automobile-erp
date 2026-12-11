import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  Eye,
  FileDown,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react'
import { CreateInvoiceView } from '@/components/invoices/CreateInvoiceView'
import { InvoiceDetailsModal } from '@/components/invoices/InvoiceDetailsModal'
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
import { INITIAL_INVOICES } from '@/data/invoices-data'
import { useDebounce } from '@/hooks/use-debounce'
import {
  EMPTY_SERVER_LIST,
  useServerFilteredList,
} from '@/hooks/use-server-filtered-list'
import { buildListQuery } from '@/lib/list-query'
import { generateInvoicePdf } from '@/lib/invoice-pdf'
import type { CustomerRecord } from '@/types/crm'
import type { InvoicePaymentStatus, InvoiceRecord, InvoiceType } from '@/types/invoices'
import type { JobCardItem } from '@/types/job-cards'
import type { OfficeSettings } from '@/types/settings'
import type { VehicleRecord } from '@/types/vehicles'
import type { VehicleSaleItem } from '@/types/vehicle-sales'

interface InvoicesBillingPageProps {
  customers: CustomerRecord[]
  vehicles: VehicleRecord[]
  vehicleSales?: VehicleSaleItem[]
  jobCards?: JobCardItem[]
  officeSettings: OfficeSettings
  invoices?: InvoiceRecord[]
  onInvoicesChange?: React.Dispatch<React.SetStateAction<InvoiceRecord[]>>
  onSaveInvoice?: (
    record: InvoiceRecord,
    isDraft: boolean,
  ) => Promise<InvoiceRecord>
  availableBranches?: string[]
  globalSearchQuery?: string
  onFilterInvoices: (query: string) => Promise<InvoiceRecord[]>
}

function getStatusVariant(status: InvoicePaymentStatus) {
  switch (status) {
    case 'Paid':
      return 'success'
    case 'Partial':
      return 'warning'
    case 'Pending':
      return 'destructive'
    case 'Draft':
      return 'secondary'
  }
}

export function InvoicesBillingPage({
  customers,
  vehicles,
  vehicleSales = [],
  jobCards = [],
  officeSettings,
  invoices: controlledInvoices,
  onInvoicesChange,
  onSaveInvoice: onSaveInvoiceProp,
  availableBranches = [],
  globalSearchQuery = '',
  onFilterInvoices,
}: InvoicesBillingPageProps) {
  const [internalInvoices, setInternalInvoices] =
    useState<InvoiceRecord[]>(INITIAL_INVOICES)
  const invoices = controlledInvoices ?? internalInvoices
  const setInvoices = onInvoicesChange ?? setInternalInvoices
  const [viewMode, setViewMode] = useState<'list' | 'create'>('list')
  const [editingDraft, setEditingDraft] = useState<InvoiceRecord | null>(null)
  const [viewingInvoice, setViewingInvoice] = useState<InvoiceRecord | null>(null)

  const [searchInput, setSearchInput] = useState('')
  const [typeFilter, setTypeFilter] = useState<'All' | InvoiceType>('All')
  const [statusFilter, setStatusFilter] = useState<'All' | InvoicePaymentStatus>(
    'All',
  )
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [toast, setToast] = useState<string | null>(null)

  const debouncedSearch = useDebounce(searchInput, 300)
  const debouncedGlobal = useDebounce(globalSearchQuery, 300)
  const effectiveSearch = (debouncedSearch || debouncedGlobal).trim().toLowerCase()

  const filterQuery = buildListQuery({
    search: effectiveSearch,
    type: typeFilter,
    status: statusFilter,
  })
  const { items: filteredResults, error: filterError } =
    useServerFilteredList(invoices, filterQuery, onFilterInvoices)
  const filteredInvoices = filteredResults ?? EMPTY_SERVER_LIST

  const totalPages = Math.max(1, Math.ceil(filteredInvoices.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)

  const paginatedInvoices = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredInvoices.slice(start, start + pageSize)
  }, [filteredInvoices, safePage, pageSize])

  const nextInvoiceNumber = useMemo(() => {
    const yearShort = String(new Date().getFullYear()).slice(-2)
    const maxNum = invoices.reduce((max, inv) => {
      const parts = inv.invoiceNumber.split('-')
      const tail = Number(parts[parts.length - 1])
      return Number.isNaN(tail) ? max : Math.max(max, tail)
    }, 1000)
    return `INV-${yearShort}-${maxNum + 1}`
  }, [invoices])

  const handleSaveInvoice = async (record: InvoiceRecord, isDraft: boolean) => {
    if (onSaveInvoiceProp) {
      const saved = await onSaveInvoiceProp(record, isDraft)
      setEditingDraft(null)
      setViewMode('list')
      setCurrentPage(1)
      setToast(
        isDraft
          ? `Saved draft invoice ${saved.invoiceNumber}.`
          : `Created invoice ${saved.invoiceNumber} for ${saved.customerName}.`,
      )
      return
    }

    setInvoices((prev) => {
      const existsById = prev.some((inv) => inv.id === record.id)
      if (existsById) {
        return prev.map((inv) => (inv.id === record.id ? record : inv))
      }

      const duplicateNum = prev.some(
        (inv) =>
          inv.invoiceNumber.trim().toLowerCase() ===
          record.invoiceNumber.trim().toLowerCase(),
      )
      const duplicateSource =
        Boolean(record.sourceRef) &&
        prev.some(
          (inv) =>
            inv.paymentStatus !== 'Draft' && inv.sourceRef === record.sourceRef,
        )

      if (duplicateNum || duplicateSource) {
        return prev
      }

      return [record, ...prev]
    })
    setEditingDraft(null)
    setViewMode('list')
    setCurrentPage(1)
    setToast(
      isDraft
        ? `Saved draft invoice ${record.invoiceNumber}.`
        : `Created invoice ${record.invoiceNumber} for ${record.customerName}.`,
    )
  }

  if (viewMode === 'create') {
    return (
      <CreateInvoiceView
        customers={customers}
        vehicles={vehicles}
        vehicleSales={vehicleSales}
        jobCards={jobCards}
        existingInvoices={invoices}
        availableBranches={availableBranches}
        officeSettings={officeSettings}
        suggestedInvoiceNumber={nextInvoiceNumber}
        initialDraft={editingDraft}
        onCancel={() => {
          setEditingDraft(null)
          setViewMode('list')
        }}
        onSaveInvoice={(record, isDraft) => {
          void handleSaveInvoice(record, isDraft)
        }}
      />
    )
  }

  const hasFilters =
    Boolean(searchInput) || typeFilter !== 'All' || statusFilter !== 'All'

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
            Invoices &amp; Billing
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            GST billing records, customer invoices, and payment tracking.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => {
            setEditingDraft(null)
            setViewMode('create')
          }}
          className="w-fit bg-[#175441] font-medium text-white hover:bg-[#114233]"
        >
          <Plus className="size-4" aria-hidden="true" />
          Create Invoice
        </Button>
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

      <Card className="border-border/80">
        <CardHeader className="space-y-4 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base font-semibold text-foreground">
              Invoices ({filteredInvoices.length})
            </CardTitle>
            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchInput('')
                  setTypeFilter('All')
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
                placeholder="Search invoice #, customer, vehicle, branch..."
                aria-label="Search invoices"
                className="h-10 pl-9 text-sm"
              />
            </div>

            <SelectField
              aria-label="Filter by invoice type"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as 'All' | InvoiceType)
                setCurrentPage(1)
              }}
              className="h-10 text-sm"
            >
              <option value="All">All Invoice Types</option>
              <option value="Service Invoice">Service Invoice</option>
              <option value="Spare Parts Sale">Spare Parts Sale</option>
              <option value="Vehicle Sale">Vehicle Sale</option>
              <option value="AMC / Insurance">AMC / Insurance</option>
            </SelectField>

            <SelectField
              aria-label="Filter by payment status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'All' | InvoicePaymentStatus)
                setCurrentPage(1)
              }}
              className="h-10 text-sm"
            >
              <option value="All">All Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Partial">Partial</option>
              <option value="Pending">Pending</option>
              <option value="Draft">Draft</option>
            </SelectField>
          </div>
        </CardHeader>

        <CardContent className="px-4 pb-5 sm:px-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice No</TableHead>
                <TableHead>Customer &amp; Vehicle</TableHead>
                <TableHead className="hidden md:table-cell">
                  Type &amp; Branch
                </TableHead>
                <TableHead className="hidden lg:table-cell">Date</TableHead>
                <TableHead className="text-right">Total / Paid</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedInvoices.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="py-10 text-center text-sm text-muted-foreground"
                  >
                    No invoices match the selected filters.
                  </TableCell>
                </TableRow>
              ) : (
                paginatedInvoices.map((inv) => (
                  <TableRow
                    key={inv.id}
                    onClick={() => setViewingInvoice(inv)}
                    className="cursor-pointer"
                  >
                    <TableCell className="whitespace-nowrap font-mono font-semibold text-[#175441]">
                      {inv.invoiceNumber}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-foreground">
                        {inv.customerName}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        <span className="font-mono">{inv.vehicleNumber}</span>{' '}
                        &bull; {inv.vehicleBrand} {inv.vehicleModel}
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div className="text-foreground">{inv.invoiceType}</div>
                      <div className="text-xs text-muted-foreground">
                        {inv.branchName}
                      </div>
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-xs text-muted-foreground lg:table-cell">
                      {inv.invoiceDate}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-mono tabular-nums">
                      <div className="font-semibold text-foreground">
                        ₹{inv.totalAmount.toLocaleString('en-IN')}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Paid: ₹{inv.paidAmount.toLocaleString('en-IN')}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge variant={getStatusVariant(inv.paymentStatus)}>
                        {inv.paymentStatus}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`View ${inv.invoiceNumber}`}
                          onClick={(e) => {
                            e.stopPropagation()
                            setViewingInvoice(inv)
                          }}
                          className="size-8 text-muted-foreground hover:text-primary"
                        >
                          <Eye className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Download PDF ${inv.invoiceNumber}`}
                          title="Download single-page PDF"
                          onClick={(e) => {
                            e.stopPropagation()
                            generateInvoicePdf(inv, officeSettings)
                          }}
                          className="size-8 text-muted-foreground hover:text-[#175441]"
                        >
                          <FileDown className="size-4" />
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
            totalItems={filteredInvoices.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setCurrentPage(1)
            }}
            itemLabel="invoices"
          />
        </CardContent>
      </Card>

      <InvoiceDetailsModal
        invoice={viewingInvoice}
        officeSettings={officeSettings}
        open={Boolean(viewingInvoice)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setViewingInvoice(null)
        }}
        onEditDraft={(draft) => {
          setEditingDraft(draft)
          setViewMode('create')
        }}
      />
    </div>
  )
}
