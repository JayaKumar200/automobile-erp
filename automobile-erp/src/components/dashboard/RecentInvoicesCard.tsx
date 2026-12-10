import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { InvoiceRecord, InvoiceStatus } from '@/types/dashboard'

interface RecentInvoicesCardProps {
  invoices: InvoiceRecord[]
  onOpenBilling?: () => void
}

function getInvoiceStatusTone(status: InvoiceStatus) {
  switch (status) {
    case 'Paid':
      return 'text-emerald-700'
    case 'Partial':
      return 'text-amber-700'
    case 'Pending':
      return 'text-rose-700'
  }
}

export function RecentInvoicesCard({
  invoices,
  onOpenBilling,
}: RecentInvoicesCardProps) {
  return (
    <Card className="border-border/80">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
        <CardTitle className="text-base font-bold text-foreground">
          Recent Invoices
        </CardTitle>
        {onOpenBilling && (
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={onOpenBilling}
            className="h-auto p-0 text-xs font-semibold text-primary"
          >
            Billing
          </Button>
        )}
      </CardHeader>

      <CardContent className="divide-y divide-border/70">
        {invoices.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No invoices created yet.
          </p>
        ) : (
          invoices.map((inv) => (
            <div
              key={inv.id}
              className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">{inv.id}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {inv.customer}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold tabular-nums text-foreground">
                  ₹{inv.amountInr.toLocaleString('en-IN')}
                </p>
                <p
                  className={cn(
                    'text-xs font-semibold',
                    getInvoiceStatusTone(inv.status),
                  )}
                >
                  {inv.status}
                </p>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}
