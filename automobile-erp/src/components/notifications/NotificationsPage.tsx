import { useMemo, useState } from 'react'
import {
  AlertCircle,
  Bell,
  Check,
  CheckCheck,
  ExternalLink,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Wifi,
  WifiOff,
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
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Field } from '@/components/ui/field'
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
import { useDebounce } from '@/hooks/use-debounce'
import {
  NOTIFICATION_CATEGORIES,
  type ErpNotificationItem,
  type NotificationCategory,
  type NotificationSeverity,
} from '@/types/notifications'

interface NotificationsPageProps {
  notifications: ErpNotificationItem[]
  isLoading: boolean
  loadError: string | null
  socketConnected: boolean
  globalSearchQuery?: string
  onRefresh: () => Promise<void>
  onMarkRead: (id: string) => Promise<void>
  onMarkAllRead: () => Promise<void>
  onDelete: (id: string) => Promise<void>
  onNavigateModule: (navId: string) => void
}

function getSeverityVariant(severity: NotificationSeverity) {
  switch (severity) {
    case 'success':
      return 'success'
    case 'warning':
      return 'warning'
    case 'danger':
      return 'destructive'
    case 'info':
      return 'info'
  }
}

function formatTimestamp(iso: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function NotificationsPage({
  notifications,
  isLoading,
  loadError,
  socketConnected,
  globalSearchQuery = '',
  onRefresh,
  onMarkRead,
  onMarkAllRead,
  onDelete,
  onNavigateModule,
}: NotificationsPageProps) {
  const [searchInput, setSearchInput] = useState('')
  const [readFilter, setReadFilter] = useState<'all' | 'unread' | 'read'>('all')
  const [categoryFilter, setCategoryFilter] = useState<
    'All' | NotificationCategory
  >('All')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [actionBusyId, setActionBusyId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] =
    useState<ErpNotificationItem | null>(null)

  const debouncedSearch = useDebounce(searchInput, 250)
  const debouncedGlobal = useDebounce(globalSearchQuery, 250)
  const effectiveSearch = (debouncedSearch || debouncedGlobal).trim().toLowerCase()

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications],
  )
  const stockAlertsCount = useMemo(
    () =>
      notifications.filter(
        (n) =>
          n.category === 'Stock Request' ||
          n.category === 'Incoming Stock' ||
          n.category === 'Low Stock',
      ).length,
    [notifications],
  )

  const filtered = useMemo(() => {
    return notifications.filter((item) => {
      const matchesRead =
        readFilter === 'all' ||
        (readFilter === 'unread' && !item.isRead) ||
        (readFilter === 'read' && item.isRead)

      const matchesCategory =
        categoryFilter === 'All' || item.category === categoryFilter

      const matchesSearch =
        !effectiveSearch ||
        item.title.toLowerCase().includes(effectiveSearch) ||
        item.message.toLowerCase().includes(effectiveSearch) ||
        item.category.toLowerCase().includes(effectiveSearch) ||
        item.referenceId.toLowerCase().includes(effectiveSearch) ||
        item.actorName.toLowerCase().includes(effectiveSearch)

      return matchesRead && matchesCategory && matchesSearch
    })
  }, [notifications, readFilter, categoryFilter, effectiveSearch])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, safePage, pageSize])

  const hasFilters =
    Boolean(searchInput) || readFilter !== 'all' || categoryFilter !== 'All'

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Notifications &amp; Live Alerts
            </h1>
            <Badge variant={socketConnected ? 'success' : 'warning'}>
              {socketConnected ? (
                <span className="inline-flex items-center gap-1">
                  <Wifi className="size-3" />
                  Live Socket.IO
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <WifiOff className="size-3" />
                  Reconnecting
                </span>
              )}
            </Badge>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Real-time alerts across Stock Requests, Incoming Stock confirmations,
            Job Cards, and Vehicle Sales.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
          {unreadCount > 0 && (
            <Button
              type="button"
              size="sm"
              onClick={() => void onMarkAllRead()}
              className="bg-[#175441] text-white hover:bg-[#114233]"
            >
              <CheckCheck className="size-4" />
              Mark All Read
            </Button>
          )}
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            <span>{loadError}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void onRefresh()}
            className="h-7 px-2.5 text-xs"
          >
            Retry
          </Button>
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Unread Notifications
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-[#175441]">
              {unreadCount}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Total Notifications
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
              {notifications.length}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Inventory &amp; Stock Alerts
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
              {stockAlertsCount}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/80">
        <CardHeader className="px-4 pt-4 pb-3 sm:px-5">
          <CardTitle>Activity Feed</CardTitle>
          <CardDescription>
            Live Socket.IO updates arrive automatically without refreshing.
          </CardDescription>
        </CardHeader>
        <Separator />
        <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <Field className="lg:col-span-5">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value)
                    setCurrentPage(1)
                  }}
                  placeholder="Search notifications, request code, actor..."
                  className="pl-9"
                />
              </div>
            </Field>

            <Field className="lg:col-span-3">
              <Select
                value={categoryFilter}
                onValueChange={(val) => {
                  setCategoryFilter(val as 'All' | NotificationCategory)
                  setCurrentPage(1)
                }}
              >
                <SelectTrigger aria-label="Filter by category">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Categories</SelectItem>
                  {NOTIFICATION_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field className="lg:col-span-2">
              <Select
                value={readFilter}
                onValueChange={(val) => {
                  setReadFilter(val as 'all' | 'unread' | 'read')
                  setCurrentPage(1)
                }}
              >
                <SelectTrigger aria-label="Filter by read status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="unread">Unread Only</SelectItem>
                  <SelectItem value="read">Read Only</SelectItem>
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
                    setReadFilter('all')
                    setCategoryFilter('All')
                    setCurrentPage(1)
                  }}
                >
                  <RotateCcw className="size-3.5" />
                  Reset
                </Button>
              )}
            </div>
          </div>

          {isLoading && notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
              <Spinner className="size-5 text-[#175441]" />
              <span>Loading notifications...</span>
            </div>
          ) : paginated.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
              <Bell className="size-7 text-muted-foreground/60" />
              <span>
                {notifications.length === 0
                  ? 'No notifications yet. Live updates from Stock Requests, Incoming Stock, Job Cards, and Sales will appear here.'
                  : 'No notifications match your current filters.'}
              </span>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {paginated.map((item) => (
                <div
                  key={item.id}
                  className={
                    item.isRead
                      ? 'flex flex-col justify-between gap-3 rounded-lg border border-border/70 bg-card p-3.5 sm:flex-row sm:items-center'
                      : 'flex flex-col justify-between gap-3 rounded-lg border border-[#175441]/30 bg-[#175441]/5 p-3.5 sm:flex-row sm:items-center'
                  }
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!item.isRead && (
                        <span
                          aria-label="Unread"
                          className="size-2 shrink-0 rounded-full bg-[#175441]"
                        />
                      )}
                      <span className="text-sm font-semibold text-foreground">
                        {item.title}
                      </span>
                      <Badge variant={getSeverityVariant(item.severity)}>
                        {item.category}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {item.message}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      By <strong className="text-foreground">{item.actorName}</strong>{' '}
                      &bull; {formatTimestamp(item.createdAt)}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {item.targetNavId && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          if (!item.isRead) {
                            await onMarkRead(item.id)
                          }
                          onNavigateModule(item.targetNavId)
                        }}
                        className="h-8 gap-1 px-2.5 text-xs"
                      >
                        <ExternalLink className="size-3.5" />
                        Open
                      </Button>
                    )}

                    {!item.isRead && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={actionBusyId === item.id}
                        onClick={async () => {
                          setActionBusyId(item.id)
                          try {
                            await onMarkRead(item.id)
                          } finally {
                            setActionBusyId(null)
                          }
                        }}
                        className="h-8 px-2.5 text-xs text-[#175441]"
                      >
                        <Check className="size-3.5" />
                        Read
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={actionBusyId === item.id}
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Delete notification ${item.title}`}
                      className="size-8 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <DataTablePagination
            currentPage={safePage}
            totalPages={totalPages}
            pageSize={pageSize}
            totalItems={filtered.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize)
              setCurrentPage(1)
            }}
            itemLabel="notifications"
          />
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title="Delete Notification?"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}"? This notification will be permanently removed.`
            : ''
        }
        confirmLabel="Delete Notification"
        variant="destructive"
        icon="delete"
        onConfirm={async () => {
          if (!deleteTarget) return
          setActionBusyId(deleteTarget.id)
          try {
            await onDelete(deleteTarget.id)
          } finally {
            setActionBusyId(null)
          }
        }}
      />
    </div>
  )
}
