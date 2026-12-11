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
import {
  EMPTY_SERVER_LIST,
  useServerFilteredList,
} from '@/hooks/use-server-filtered-list'
import { buildListQuery } from '@/lib/list-query'
import type {
  SparePartRecord,
  StockRequestRecord,
  StockRequestStatus,
} from '@/types/spare-parts'

interface StockRequestsPanelProps {
  requests: StockRequestRecord[]
  parts: SparePartRecord[]
  onFilterRequests: (query: string) => Promise<StockRequestRecord[]>
  canManageApprovals?: boolean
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
  onFilterRequests,
  canManageApprovals = true,
  onApprove,
  onReject,
  onOpenTransferForRequest,
}: StockRequestsPanelProps) {
  const [statusTab, setStatusTab] = useState<'All' | StockRequestStatus>('All')
  const filterQuery = buildListQuery({ status: statusTab })
  const { items: filteredResults, error: filterError } = useServerFilteredList(
    requests,
    filterQuery,
    onFilterRequests,
  )
  const filtered = filteredResults ?? EMPTY_SERVER_LIST

  return (
    <Card className="border-border/80 shadow-xs">
      {filterError && (
        <div role="alert" className="mx-4 mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
          {filterError}
        </div>
      )}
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
              {canManageApprovals
                ? 'Review and approve or reject inventory manager stock requests.'
                : 'Track your submitted stock requests. Approved requests appear in Incoming Stock.'}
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

                {canManageApprovals && (
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">

                  {req.status === 'Pending' && (
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={!hasEnoughStock}
                        onClick={() => onApprove(req.id)}
                        aria-label={`Approve request ${code}`}
                        title={
                          hasEnoughStock
                            ? 'Approve Request'
                            : 'Insufficient central stock to approve'
                        }
                        className="size-8 text-[#175441] hover:bg-[#175441]/10 hover:text-[#175441] disabled:opacity-40"
                      >
                        <Check className="size-4" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => onReject(req.id)}
                        aria-label={`Reject request ${code}`}
                        title="Reject Request"
                        className="size-8 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <X className="size-4" aria-hidden="true" />
                      </Button>
                    </div>
                  )}

                  {req.status === 'Approved' && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => onOpenTransferForRequest(req)}
                      aria-label={`Transfer stock for ${code}`}
                      title="Transfer Stock"
                      className="size-8 text-[#175441] hover:bg-[#175441]/10 hover:text-[#175441]"
                    >
                      <ArrowRightLeft className="size-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>
                )}
              </div>
            )
          })
        )}
      </CardContent>
    </Card>
  )
}
