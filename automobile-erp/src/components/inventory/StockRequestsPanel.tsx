import { useState } from 'react'
import { ArrowRightLeft, Check, ClipboardList, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type {
  SparePartRecord,
  StockRequestRecord,
  StockRequestStatus,
} from '@/types/spare-parts'

interface StockRequestsPanelProps {
  requests: StockRequestRecord[]
  parts: SparePartRecord[]
  onApprove: (requestId: string) => void
  onReject: (requestId: string) => void
  onOpenTransferForRequest: (request: StockRequestRecord) => void
}

const FILTER_TABS: Array<'All' | StockRequestStatus> = [
  'All',
  'Pending',
  'Approved',
  'Transferred',
  'Rejected',
]

function getStatusVariant(status: StockRequestStatus) {
  switch (status) {
    case 'Pending':
      return 'warning'
    case 'Approved':
      return 'info'
    case 'Transferred':
      return 'success'
    case 'Rejected':
      return 'destructive'
  }
}

export function StockRequestsPanel({
  requests,
  parts,
  onApprove,
  onReject,
  onOpenTransferForRequest,
}: StockRequestsPanelProps) {
  const [statusTab, setStatusTab] = useState<'All' | StockRequestStatus>('All')

  const filtered =
    statusTab === 'All'
      ? requests
      : requests.filter((r) => r.status === statusTab)

  return (
    <Card className="border-border/80 shadow-xs">
      <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#175441]/10 text-[#175441]">
            <ClipboardList className="size-4" aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-base font-semibold text-foreground">
                Stock Requests
              </CardTitle>
            </div>
            <CardDescription className="text-xs">
              Review and approve or reject inventory manager stock requests.
            </CardDescription>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FILTER_TABS.map((tab) => (
            <Button
              key={tab}
              type="button"
              size="sm"
              variant={statusTab === tab ? 'default' : 'outline'}
              onClick={() => setStatusTab(tab)}
              className={
                statusTab === tab
                  ? 'h-7 bg-[#175441] px-2.5 text-xs text-white hover:bg-[#114233]'
                  : 'h-7 px-2.5 text-xs'
              }
            >
              {tab}
            </Button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="space-y-2.5">
        {filtered.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
            No {statusTab.toLowerCase()} stock requests.
          </p>
        ) : (
          filtered.map((req) => {
            const part = req.partId
              ? parts.find((p) => p.id === req.partId)
              : undefined
            const available = part?.availableCount ?? 0
            const hasEnoughStock = part ? available >= req.requestedQty : true
            const code = req.requestCode || req.id

            return (
              <div
                key={req.id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-border/80 bg-muted/20 p-3.5 lg:flex-row lg:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#175441]">
                      {code}
                    </span>
                    <Badge variant={getStatusVariant(req.status)}>
                      {req.status}
                    </Badge>
                    {req.priority === 'Urgent' && (
                      <Badge variant="destructive">Urgent</Badge>
                    )}
                  </div>

                  <p className="text-sm font-semibold text-foreground">
                    {req.partName}{' '}
                    <span className="font-mono text-xs font-normal text-muted-foreground">
                      ({req.requestedQty} units &bull; {req.targetBranch}
                      {req.barcode ? ` · ${req.barcode}` : ''})
                    </span>
                  </p>

                  <p className="text-xs text-muted-foreground">
                    Requested by{' '}
                    <strong className="text-foreground">
                      {req.requestedBy}
                    </strong>
                    {req.reason ? ` — ${req.reason}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">

                  {req.status === 'Pending' && (
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        disabled={!hasEnoughStock}
                        onClick={() => onApprove(req.id)}
                        className="h-8 bg-[#175441] px-2.5 text-xs text-white hover:bg-[#114233]"
                        title={
                          hasEnoughStock
                            ? 'Approve request'
                            : 'Insufficient central stock to approve'
                        }
                      >
                        <Check className="size-3.5" aria-hidden="true" />
                        Approve
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onReject(req.id)}
                        className="h-8 border-rose-200 px-2.5 text-xs text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                      >
                        <X className="size-3.5" aria-hidden="true" />
                        Reject
                      </Button>
                    </div>
                  )}

                  {req.status === 'Approved' && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => onOpenTransferForRequest(req)}
                      className="h-8 bg-[#175441] px-3 text-xs text-white hover:bg-[#114233]"
                    >
                      <ArrowRightLeft className="size-3.5" aria-hidden="true" />
                      Transfer Stock
                    </Button>
                  )}
                </div>
              </div>
            )
          })
        )}
      </CardContent>
    </Card>
  )
}
