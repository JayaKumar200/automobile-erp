import { FileDown, Pencil } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { calculateLineItemTotals } from '@/data/invoices-data'
import {
  computeInvoiceTaxBreakdown,
  formatOfficeAddressLine,
  formatOfficeContactLine,
  generateInvoicePdf,
} from '@/lib/invoice-pdf'
import type { InvoicePaymentStatus, InvoiceRecord } from '@/types/invoices'
import type { OfficeSettings } from '@/types/settings'

interface InvoiceDetailsModalProps {
  invoice: InvoiceRecord | null
  officeSettings: OfficeSettings
  open: boolean
  onOpenChange: (open: boolean) => void
  onEditDraft: (invoice: InvoiceRecord) => void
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

export function InvoiceDetailsModal({
  invoice,
  officeSettings,
  open,
  onOpenChange,
  onEditDraft,
}: InvoiceDetailsModalProps) {
  if (!invoice) return null

  const tax = computeInvoiceTaxBreakdown(invoice, officeSettings)
  const balanceDue = Math.max(0, invoice.totalAmount - invoice.paidAmount)
  const officeAddressLine = formatOfficeAddressLine(officeSettings)
  const officeContactLine = formatOfficeContactLine(officeSettings)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl p-0 overflow-hidden">
        <DialogHeader className="sr-only">
          <DialogTitle>Tax Invoice {invoice.invoiceNumber}</DialogTitle>
          <DialogDescription>
            Invoice preview for {invoice.customerName}
          </DialogDescription>
        </DialogHeader>

        {/* Single-Page Executive Invoice Preview Sheet */}
        <div className="max-h-[78svh] overflow-y-auto bg-card">
          {/* Top Branded Header */}
          <div className="flex flex-col justify-between gap-4 bg-[#175441] px-6 py-5 text-white sm:flex-row sm:items-start">
            <div className="flex items-start gap-3.5 pr-8">
              <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/25 bg-white">
                <img
                  src={
                    officeSettings.logoUrl || '/automobile-office-logo.jpeg'
                  }
                  alt={officeSettings.organizationName}
                  className="size-full object-contain"
                />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-bold tracking-tight">
                  {officeSettings.organizationName}
                </h2>
                {officeAddressLine && (
                  <p className="text-xs text-emerald-50/90">
                    {officeAddressLine}
                  </p>
                )}
                {officeContactLine && (
                  <p className="font-mono text-xs text-emerald-50/90">
                    {officeContactLine}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1 sm:text-right">
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-100">
                Tax Invoice
              </p>
              <p className="font-mono text-base font-bold">
                {invoice.invoiceNumber}
              </p>
              <p className="text-xs text-emerald-50/90">
                Date: {invoice.invoiceDate} &bull; {invoice.invoiceType}
              </p>
              <div className="flex items-center gap-2 sm:justify-end">
                <span className="text-xs text-emerald-50/90">
                  {invoice.branchName}
                </span>
                <Badge variant={getStatusVariant(invoice.paymentStatus)}>
                  {invoice.paymentStatus}
                </Badge>
              </div>
            </div>
          </div>

          <div className="space-y-4 p-6">
            {/* Customer Billing Address & Vehicle Info */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-muted/25 p-3.5 space-y-1">
                <p className="text-xs font-semibold text-[#175441]">
                  Billed To (Customer &amp; Billing Address)
                </p>
                <p className="text-sm font-semibold text-foreground">
                  {invoice.customerName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {invoice.billingAddress}
                </p>
                <p className="text-xs text-muted-foreground">
                  {invoice.customerEmail}
                  {invoice.customerGstin
                    ? ` • GSTIN: ${invoice.customerGstin}`
                    : ''}
                </p>
              </div>

              <div className="rounded-lg border border-border bg-muted/25 p-3.5 space-y-1">
                <p className="text-xs font-semibold text-[#175441]">
                  Vehicle &amp; Tax Supply Details
                </p>
                <p className="text-sm font-semibold text-foreground">
                  <span className="font-mono text-[#175441]">
                    {invoice.vehicleNumber}
                  </span>{' '}
                  &bull; {invoice.vehicleBrand} {invoice.vehicleModel}
                </p>
                <p className="text-xs text-muted-foreground">
                  Supply:{' '}
                  <strong className="text-foreground">
                    {tax.isInterState
                      ? 'Inter-State (IGST)'
                      : 'Intra-State (CGST + SGST)'}
                  </strong>
                </p>
                <p className="text-xs text-muted-foreground">
                  Method: <strong className="text-foreground">{invoice.paymentMethod}</strong>{' '}
                  &bull; Place of Supply: {officeSettings.state}
                </p>
              </div>
            </div>

            {/* Items Table */}
            <div className="overflow-hidden rounded-lg border border-border">
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>Service / Spare Part</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Unit Price</TableHead>
                    <TableHead className="text-right">Discount</TableHead>
                    <TableHead className="text-right">Taxable</TableHead>
                    <TableHead className="text-right">
                      {tax.isInterState ? 'IGST' : 'GST'}
                    </TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoice.items.map((item, idx) => {
                    const line = calculateLineItemTotals(item)
                    return (
                      <TableRow key={item.id}>
                        <TableCell className="text-xs text-muted-foreground">
                          {idx + 1}
                        </TableCell>
                        <TableCell className="font-medium text-foreground">
                          {item.serviceName}
                        </TableCell>
                        <TableCell className="text-right font-mono">
                          {item.quantity}
                        </TableCell>
                        <TableCell className="text-right font-mono">
                          ₹{item.unitPrice.toLocaleString('en-IN')}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          {item.discountPct}% (₹
                          {Math.round(line.discountAmount).toLocaleString('en-IN')})
                        </TableCell>
                        <TableCell className="text-right font-mono">
                          ₹{Math.round(line.taxable).toLocaleString('en-IN')}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          {item.gstPct}% (₹
                          {Math.round(line.gstAmount).toLocaleString('en-IN')})
                        </TableCell>
                        <TableCell className="text-right font-mono font-semibold text-foreground">
                          ₹{Math.round(line.total).toLocaleString('en-IN')}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Bottom Bank Details + Tax & Final Payment Summary */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-muted/20 p-3.5 text-xs space-y-1.5">
                <p className="font-semibold text-[#175441]">
                  Bank Details for Payment
                </p>
                <p className="font-medium text-foreground">
                  {officeSettings.bankName} &bull; {officeSettings.bankBranch}
                </p>
                <p className="text-muted-foreground">
                  A/C Name: {officeSettings.accountHolderName}
                </p>
                <p className="font-mono text-foreground">
                  A/C: {officeSettings.accountNumber} &bull; IFSC:{' '}
                  {officeSettings.ifscCode}
                </p>
                {officeSettings.upiId && (
                  <p className="text-muted-foreground">
                    UPI: <span className="font-mono">{officeSettings.upiId}</span>
                  </p>
                )}
              </div>

              <div className="overflow-hidden rounded-lg border border-border text-sm">
                <div className="space-y-1.5 p-3.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">
                      Invoice Amount (Subtotal)
                    </span>
                    <span className="font-mono font-medium">
                      ₹{invoice.subtotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Discount</span>
                    <span className="font-mono font-medium">
                      - ₹{invoice.discountAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Taxable Value</span>
                    <span className="font-mono font-medium">
                      ₹{tax.taxableAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">CGST</span>
                    <span className="font-mono">
                      ₹{tax.cgstAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">SGST</span>
                    <span className="font-mono">
                      ₹{tax.sgstAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">IGST</span>
                    <span className="font-mono">
                      ₹{tax.igstAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between bg-[#175441] px-3.5 py-2.5 text-sm font-semibold text-white">
                  <span>Final Payment Price</span>
                  <span className="font-mono">
                    ₹{invoice.totalAmount.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="flex justify-between bg-muted/20 px-3.5 py-2 text-xs">
                  <span className="text-emerald-700 font-medium">
                    Paid: ₹{invoice.paidAmount.toLocaleString('en-IN')}
                  </span>
                  <span
                    className={
                      balanceDue > 0
                        ? 'font-mono font-semibold text-rose-700'
                        : 'font-mono font-semibold text-emerald-700'
                    }
                  >
                    Balance: ₹{balanceDue.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="border-t border-border bg-muted/20 px-6 py-3.5">
          {invoice.paymentStatus === 'Draft' && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onOpenChange(false)
                onEditDraft(invoice)
              }}
              className="gap-1.5"
            >
              <Pencil className="size-4" aria-hidden="true" />
              Edit Draft
            </Button>
          )}
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button
            type="button"
            onClick={() => generateInvoicePdf(invoice, officeSettings)}
            className="gap-1.5 bg-[#175441] text-white hover:bg-[#114233]"
          >
            <FileDown className="size-4" aria-hidden="true" />
            Download PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
