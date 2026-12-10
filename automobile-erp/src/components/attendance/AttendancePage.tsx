import { useMemo, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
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
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { DatePicker } from '@/components/ui/date-picker'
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
import { getTodayIso } from '@/lib/date-utils'
import {
  ATTENDANCE_STATUSES,
  LEAVE_STATUSES,
  LEAVE_TYPES,
  type AttendanceRecordItem,
  type AttendanceStatus,
  type CreateLeaveValues,
  type LeaveRequestItem,
  type LeaveRequestStatus,
  type LeaveType,
  type MarkAttendanceValues,
  type UserAttendanceSummary,
} from '@/types/attendance'
import type { ErpUserRecord } from '@/types/users'
import type { WorkshopTechnicianItem } from '@/types/workshop'

interface StaffDirectoryEntry {
  staffKey: string
  userName: string
  userEmail: string
  userRole: string
  branchName: string
}

interface AttendancePageProps {
  currentUser: {
    name: string
    email: string
    role: string
    branch: string
  }
  records: AttendanceRecordItem[]
  leaves: LeaveRequestItem[]
  userSummaries: UserAttendanceSummary[]
  erpUsers: ErpUserRecord[]
  workshopTechnicians: WorkshopTechnicianItem[]
  availableBranches: string[]
  selectedMonth: string
  isLoading: boolean
  loadError: string | null
  globalSearchQuery?: string
  onMonthChange: (month: string) => void
  onRefresh: () => Promise<void>
  onMarkAttendance: (values: MarkAttendanceValues) => Promise<void>
  onDeleteRecord: (id: string) => Promise<void>
  onApplyLeave: (values: CreateLeaveValues) => Promise<void>
  onApproveLeave: (id: string) => Promise<void>
  onRejectLeave: (id: string) => Promise<void>
}

function getAttendanceBadgeVariant(status: AttendanceStatus) {
  switch (status) {
    case 'Present':
      return 'success'
    case 'Late':
    case 'Half Day':
      return 'warning'
    case 'On Leave':
      return 'info'
    case 'Absent':
      return 'destructive'
  }
}

function getLeaveBadgeVariant(status: LeaveRequestStatus) {
  switch (status) {
    case 'Approved':
      return 'success'
    case 'Pending':
      return 'warning'
    case 'Rejected':
      return 'destructive'
  }
}

function getCurrentTimeHHMM(): string {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

function computeInclusiveDays(fromIso: string, toIso: string): number {
  if (!fromIso || !toIso || toIso < fromIso) return 0
  const [fy, fm, fd] = fromIso.split('-').map(Number)
  const [ty, tm, td] = toIso.split('-').map(Number)
  const start = new Date(Date.UTC(fy, fm - 1, fd))
  const end = new Date(Date.UTC(ty, tm - 1, td))
  return Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1)
}

export function AttendancePage({
  currentUser,
  records,
  leaves,
  userSummaries,
  erpUsers,
  workshopTechnicians,
  availableBranches,
  selectedMonth,
  isLoading,
  loadError,
  globalSearchQuery = '',
  onMonthChange,
  onRefresh,
  onMarkAttendance,
  onDeleteRecord,
  onApplyLeave,
  onApproveLeave,
  onRejectLeave,
}: AttendancePageProps) {
  const isSuperAdmin =
    currentUser.role.trim().toLowerCase() === 'super admin'

  const [activeTab, setActiveTab] = useState<'summary' | 'logs' | 'leaves'>(
    'summary',
  )
  const [searchInput, setSearchInput] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | AttendanceStatus>(
    'All',
  )
  const [leaveStatusFilter, setLeaveStatusFilter] = useState<
    'All' | LeaveRequestStatus
  >('All')
  const [selectedStaffKey, setSelectedStaffKey] = useState<string>('All')

  const [summaryPage, setSummaryPage] = useState(1)
  const [logsPage, setLogsPage] = useState(1)
  const [leavesPage, setLeavesPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [markModalOpen, setMarkModalOpen] = useState(false)
  const [leaveModalOpen, setLeaveModalOpen] = useState(false)
  const [deleteRecordTarget, setDeleteRecordTarget] =
    useState<AttendanceRecordItem | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const debouncedSearch = useDebounce(searchInput, 250)
  const debouncedGlobal = useDebounce(globalSearchQuery, 250)
  const effectiveSearch = (debouncedSearch || debouncedGlobal).trim().toLowerCase()

  const staffDirectory = useMemo<StaffDirectoryEntry[]>(() => {
    const map = new Map<string, StaffDirectoryEntry>()

    const addEntry = (entry: StaffDirectoryEntry) => {
      const key = entry.staffKey.trim().toLowerCase()
      if (!key || map.has(key)) return
      map.set(key, { ...entry, staffKey: key })
    }

    addEntry({
      staffKey: (currentUser.email || currentUser.name).toLowerCase(),
      userName: currentUser.name,
      userEmail: currentUser.email.toLowerCase(),
      userRole: currentUser.role,
      branchName: currentUser.branch,
    })

    if (isSuperAdmin) {
      for (const s of userSummaries) {
        addEntry({
          staffKey: s.staffKey,
          userName: s.userName,
          userEmail: s.userEmail,
          userRole: s.userRole,
          branchName: s.branchName,
        })
      }
      for (const u of erpUsers) {
        addEntry({
          staffKey: (u.email || u.name).toLowerCase(),
          userName: u.name,
          userEmail: u.email.toLowerCase(),
          userRole: u.role,
          branchName: u.branch,
        })
      }
      for (const tech of workshopTechnicians) {
        addEntry({
          staffKey: tech.name.toLowerCase(),
          userName: tech.name,
          userEmail: '',
          userRole: `Technician (${tech.specialization})`,
          branchName: tech.branchName,
        })
      }
    }

    return Array.from(map.values()).sort((a, b) =>
      a.userName.localeCompare(b.userName),
    )
  }, [
    currentUser,
    isSuperAdmin,
    userSummaries,
    erpUsers,
    workshopTechnicians,
  ])

  const mergedSummaries = useMemo<UserAttendanceSummary[]>(() => {
    const map = new Map<string, UserAttendanceSummary>()
    for (const s of userSummaries) {
      map.set(s.staffKey, s)
    }
    if (isSuperAdmin) {
      for (const staff of staffDirectory) {
        if (!map.has(staff.staffKey)) {
          map.set(staff.staffKey, {
            staffKey: staff.staffKey,
            userEmail: staff.userEmail,
            userName: staff.userName,
            userRole: staff.userRole,
            branchName: staff.branchName,
            presentCount: 0,
            halfDayCount: 0,
            lateCount: 0,
            absentCount: 0,
            leaveCount: 0,
            pendingLeaveRequests: 0,
            approvedLeaveRequests: 0,
            totalMarkedDays: 0,
          })
        }
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.userName.localeCompare(b.userName),
    )
  }, [userSummaries, staffDirectory, isSuperAdmin])

  const todayIso = getTodayIso()
  const myStaffKey = (currentUser.email || currentUser.name)
    .trim()
    .toLowerCase()

  const myTodayRecord = useMemo(
    () =>
      records.find((r) => r.staffKey === myStaffKey && r.date === todayIso) ??
      null,
    [records, myStaffKey, todayIso],
  )

  const mySummary = useMemo(
    () => mergedSummaries.find((s) => s.staffKey === myStaffKey) ?? null,
    [mergedSummaries, myStaffKey],
  )

  const filteredSummaries = useMemo(() => {
    return mergedSummaries.filter((s) => {
      if (selectedStaffKey !== 'All' && s.staffKey !== selectedStaffKey) {
        return false
      }
      if (!effectiveSearch) return true
      return (
        s.userName.toLowerCase().includes(effectiveSearch) ||
        s.userEmail.toLowerCase().includes(effectiveSearch) ||
        s.userRole.toLowerCase().includes(effectiveSearch) ||
        s.branchName.toLowerCase().includes(effectiveSearch)
      )
    })
  }, [mergedSummaries, selectedStaffKey, effectiveSearch])

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (selectedStaffKey !== 'All' && r.staffKey !== selectedStaffKey) {
        return false
      }
      if (statusFilter !== 'All' && r.status !== statusFilter) return false
      if (!effectiveSearch) return true
      return (
        r.userName.toLowerCase().includes(effectiveSearch) ||
        r.userRole.toLowerCase().includes(effectiveSearch) ||
        r.date.includes(effectiveSearch) ||
        r.notes.toLowerCase().includes(effectiveSearch)
      )
    })
  }, [records, selectedStaffKey, statusFilter, effectiveSearch])

  const filteredLeaves = useMemo(() => {
    return leaves.filter((l) => {
      if (selectedStaffKey !== 'All' && l.staffKey !== selectedStaffKey) {
        return false
      }
      if (leaveStatusFilter !== 'All' && l.status !== leaveStatusFilter) {
        return false
      }
      if (!effectiveSearch) return true
      return (
        l.leaveCode.toLowerCase().includes(effectiveSearch) ||
        l.userName.toLowerCase().includes(effectiveSearch) ||
        l.leaveType.toLowerCase().includes(effectiveSearch) ||
        l.reason.toLowerCase().includes(effectiveSearch)
      )
    })
  }, [leaves, selectedStaffKey, leaveStatusFilter, effectiveSearch])

  const kpiStats = useMemo(() => {
    const todayPresent = records.filter(
      (r) =>
        r.date === todayIso &&
        (r.status === 'Present' || r.status === 'Late' || r.status === 'Half Day'),
    ).length
    const totalPresentDays = mergedSummaries.reduce(
      (sum, s) => sum + s.presentCount,
      0,
    )
    const totalLeaveDays = mergedSummaries.reduce(
      (sum, s) => sum + s.leaveCount,
      0,
    )
    const pendingLeaves = leaves.filter((l) => l.status === 'Pending').length
    return { todayPresent, totalPresentDays, totalLeaveDays, pendingLeaves }
  }, [records, todayIso, mergedSummaries, leaves])

  const handleQuickSelfAttendance = async (mode: 'in' | 'out') => {
    setActionError(null)
    setBusyId('quick-self')
    const nowTime = getCurrentTimeHHMM()
    try {
      await onMarkAttendance({
        userName: currentUser.name,
        userEmail: currentUser.email,
        userRole: currentUser.role,
        branchName: currentUser.branch,
        date: todayIso,
        status: myTodayRecord?.status ?? 'Present',
        checkInTime: myTodayRecord?.checkInTime || nowTime,
        checkOutTime:
          mode === 'out' ? nowTime : myTodayRecord?.checkOutTime || '',
        notes: myTodayRecord?.notes || 'Self check-in',
      })
      setToast(
        mode === 'in'
          ? `Checked in at ${nowTime} (${todayIso}).`
          : `Checked out at ${nowTime} (${todayIso}).`,
      )
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to record attendance.',
      )
    } finally {
      setBusyId(null)
    }
  }

  const totalSummaryPages = Math.max(
    1,
    Math.ceil(filteredSummaries.length / pageSize),
  )
  const safeSummaryPage = Math.min(summaryPage, totalSummaryPages)
  const paginatedSummaries = useMemo(() => {
    const start = (safeSummaryPage - 1) * pageSize
    return filteredSummaries.slice(start, start + pageSize)
  }, [filteredSummaries, safeSummaryPage, pageSize])

  const totalLogPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize))
  const safeLogsPage = Math.min(logsPage, totalLogPages)
  const paginatedLogs = useMemo(() => {
    const start = (safeLogsPage - 1) * pageSize
    return filteredRecords.slice(start, start + pageSize)
  }, [filteredRecords, safeLogsPage, pageSize])

  const totalLeavePages = Math.max(1, Math.ceil(filteredLeaves.length / pageSize))
  const safeLeavesPage = Math.min(leavesPage, totalLeavePages)
  const paginatedLeaves = useMemo(() => {
    const start = (safeLeavesPage - 1) * pageSize
    return filteredLeaves.slice(start, start + pageSize)
  }, [filteredLeaves, safeLeavesPage, pageSize])

  const selectedStaffName = useMemo(() => {
    if (selectedStaffKey === 'All') return null
    return (
      mergedSummaries.find((s) => s.staffKey === selectedStaffKey)?.userName ??
      selectedStaffKey
    )
  }, [mergedSummaries, selectedStaffKey])

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Attendance &amp; Leave Management
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Track daily staff check-ins, leave approvals, and per-user Present
            &amp; Leave counts across all roles.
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

          {!myTodayRecord ? (
            <Button
              type="button"
              size="sm"
              disabled={busyId === 'quick-self'}
              onClick={() => void handleQuickSelfAttendance('in')}
              className="bg-[#175441] text-white hover:bg-[#114233]"
            >
              <LogIn className="size-4" />
              Check In Today
            </Button>
          ) : !myTodayRecord.checkOutTime ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busyId === 'quick-self'}
              onClick={() => void handleQuickSelfAttendance('out')}
              className="border-[#175441]/40 text-[#175441] hover:bg-[#175441]/10"
            >
              <LogOut className="size-4" />
              Check Out
            </Button>
          ) : null}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setLeaveModalOpen(true)}
          >
            <CalendarCheck className="size-4" />
            Apply Leave
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={() => setMarkModalOpen(true)}
            className="bg-[#175441] font-medium text-white hover:bg-[#114233]"
          >
            <Plus className="size-4" />
            Mark Attendance
          </Button>
        </div>
      </div>

      {/* Feedback */}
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

      {/* Personal Status Banner for Logged-In User */}
      <Card className="border-[#175441]/25 bg-[#175441]/5 shadow-none">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex size-9 items-center justify-center rounded-lg bg-[#175441] text-white">
              <UserCheck className="size-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-foreground">
                {currentUser.name}{' '}
                <span className="font-normal text-muted-foreground">
                  ({currentUser.role})
                </span>
              </p>
              <p className="text-xs text-muted-foreground">
                Today ({todayIso}):{' '}
                <strong className="text-foreground">
                  {myTodayRecord ? myTodayRecord.status : 'Not checked in yet'}
                </strong>
                {myTodayRecord?.checkInTime
                  ? ` · In ${myTodayRecord.checkInTime}`
                  : ''}
                {myTodayRecord?.checkOutTime
                  ? ` · Out ${myTodayRecord.checkOutTime}`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm">
            <div className="rounded-md border border-border bg-card px-3 py-1.5 text-center">
              <span className="block text-[11px] font-medium text-muted-foreground">
                My Present Count
              </span>
              <span className="font-bold tabular-nums text-[#175441]">
                {mySummary?.presentCount ?? 0}
              </span>
            </div>
            <div className="rounded-md border border-border bg-card px-3 py-1.5 text-center">
              <span className="block text-[11px] font-medium text-muted-foreground">
                My Leave Count
              </span>
              <span className="font-bold tabular-nums text-foreground">
                {mySummary?.leaveCount ?? 0}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Overall KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Present Today
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-[#175441]">
              {kpiStats.todayPresent}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Total Present Days
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
              {kpiStats.totalPresentDays}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Total Leave Days
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">
              {kpiStats.totalLeaveDays}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/80">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Pending Leave Approvals
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-amber-600">
              {kpiStats.pendingLeaves}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Card with Tabs + Filters */}
      <Card className="border-border/80">
        <CardHeader className="flex flex-col gap-3 px-4 pt-4 pb-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <CardTitle>
              {activeTab === 'summary'
                ? 'Per-User Present & Leave Counts'
                : activeTab === 'logs'
                  ? 'Daily Attendance Log'
                  : 'Leave Requests & Approvals'}
            </CardTitle>
            <CardDescription>
              {selectedStaffName
                ? `Filtered for ${selectedStaffName}. Click Reset User Filter to view all.`
                : 'Select any user in the summary table to inspect their individual records.'}
            </CardDescription>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <Button
              type="button"
              size="sm"
              variant={activeTab === 'summary' ? 'default' : 'outline'}
              onClick={() => setActiveTab('summary')}
              className={
                activeTab === 'summary'
                  ? 'bg-[#175441] text-white hover:bg-[#114233]'
                  : ''
              }
            >
              User Counts ({filteredSummaries.length})
            </Button>
            <Button
              type="button"
              size="sm"
              variant={activeTab === 'logs' ? 'default' : 'outline'}
              onClick={() => setActiveTab('logs')}
              className={
                activeTab === 'logs'
                  ? 'bg-[#175441] text-white hover:bg-[#114233]'
                  : ''
              }
            >
              Attendance Log ({filteredRecords.length})
            </Button>
            <Button
              type="button"
              size="sm"
              variant={activeTab === 'leaves' ? 'default' : 'outline'}
              onClick={() => setActiveTab('leaves')}
              className={
                activeTab === 'leaves'
                  ? 'bg-[#175441] text-white hover:bg-[#114233]'
                  : ''
              }
            >
              Leave Requests ({filteredLeaves.length})
            </Button>
          </div>
        </CardHeader>
        <Separator />
        <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
          {/* Filters */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <Field className="lg:col-span-4">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value)
                    setSummaryPage(1)
                    setLogsPage(1)
                    setLeavesPage(1)
                  }}
                  placeholder="Search user, role, date, leave #..."
                  className="pl-9"
                />
              </div>
            </Field>

            <Field className="lg:col-span-3">
              <Input
                type="month"
                aria-label="Filter by month"
                value={selectedMonth}
                onChange={(e) => {
                  onMonthChange(e.target.value)
                  setSummaryPage(1)
                  setLogsPage(1)
                }}
              />
            </Field>

            {isSuperAdmin && (
              <Field className="lg:col-span-3">
                <Select
                  value={selectedStaffKey}
                  onValueChange={(val) => {
                    setSelectedStaffKey(val)
                    setSummaryPage(1)
                    setLogsPage(1)
                    setLeavesPage(1)
                  }}
                >
                  <SelectTrigger aria-label="Filter by particular user">
                    <SelectValue placeholder="All Users / Staff" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Users / Staff</SelectItem>
                    {staffDirectory.map((st) => (
                      <SelectItem key={st.staffKey} value={st.staffKey}>
                        {st.userName} ({st.userRole})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}

            {activeTab === 'logs' && (
              <Field className="lg:col-span-2">
                <Select
                  value={statusFilter}
                  onValueChange={(val) => {
                    setStatusFilter(val as 'All' | AttendanceStatus)
                    setLogsPage(1)
                  }}
                >
                  <SelectTrigger aria-label="Filter attendance status">
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Status</SelectItem>
                    {ATTENDANCE_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}

            {activeTab === 'leaves' && (
              <Field className="lg:col-span-2">
                <Select
                  value={leaveStatusFilter}
                  onValueChange={(val) => {
                    setLeaveStatusFilter(val as 'All' | LeaveRequestStatus)
                    setLeavesPage(1)
                  }}
                >
                  <SelectTrigger aria-label="Filter leave status">
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Status</SelectItem>
                    {LEAVE_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}

            {(searchInput ||
              selectedStaffKey !== 'All' ||
              statusFilter !== 'All' ||
              leaveStatusFilter !== 'All') && (
              <div className="flex items-center justify-end lg:col-span-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchInput('')
                    setSelectedStaffKey('All')
                    setStatusFilter('All')
                    setLeaveStatusFilter('All')
                  }}
                >
                  <RotateCcw className="size-3.5" />
                  Reset
                </Button>
              </div>
            )}
          </div>

          {isLoading && records.length === 0 && leaves.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
              <Spinner className="size-5 text-[#175441]" />
              <span>Loading attendance &amp; leave records...</span>
            </div>
          ) : activeTab === 'summary' ? (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User / Staff Name</TableHead>
                    <TableHead>Role &amp; Branch</TableHead>
                    <TableHead className="text-right">Present Count</TableHead>
                    <TableHead className="text-right">Half Day / Late</TableHead>
                    <TableHead className="text-right">Absent Count</TableHead>
                    <TableHead className="text-right">Leave Count</TableHead>
                    <TableHead className="text-right">Pending Leaves</TableHead>
                    <TableHead className="text-right">Total Days</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedSummaries.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={8}
                        className="py-10 text-center text-sm text-muted-foreground"
                      >
                        No staff attendance records found for this filter.
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedSummaries.map((item) => (
                      <TableRow
                        key={item.staffKey}
                        onClick={() => {
                          setSelectedStaffKey(
                            selectedStaffKey === item.staffKey
                              ? 'All'
                              : item.staffKey,
                          )
                          setLogsPage(1)
                          setLeavesPage(1)
                        }}
                        className="cursor-pointer"
                      >
                        <TableCell>
                          <div className="font-semibold text-foreground">
                            {item.userName}
                          </div>
                          {item.userEmail && (
                            <div className="text-xs text-muted-foreground">
                              {item.userEmail}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="text-sm text-foreground">
                            {item.userRole}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {item.branchName || 'All Branches'}
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-bold tabular-nums text-[#175441]">
                          {item.presentCount}
                        </TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground">
                          {item.halfDayCount} / {item.lateCount}
                        </TableCell>
                        <TableCell className="text-right font-medium tabular-nums text-rose-600">
                          {item.absentCount}
                        </TableCell>
                        <TableCell className="text-right font-bold tabular-nums text-foreground">
                          {item.leaveCount}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {item.pendingLeaveRequests > 0 ? (
                            <Badge variant="warning">
                              {item.pendingLeaveRequests} pending
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              0
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-medium tabular-nums text-foreground">
                          {item.totalMarkedDays}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>

              <DataTablePagination
                currentPage={safeSummaryPage}
                totalPages={totalSummaryPages}
                pageSize={pageSize}
                totalItems={filteredSummaries.length}
                onPageChange={setSummaryPage}
                onPageSizeChange={(nextSize) => {
                  setPageSize(nextSize)
                  setSummaryPage(1)
                }}
                itemLabel="staff members"
              />
            </>
          ) : activeTab === 'logs' ? (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Staff Member</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Check-In / Out</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead>Marked By</TableHead>
                    {isSuperAdmin && (
                      <TableHead className="text-right">Actions</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedLogs.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={isSuperAdmin ? 7 : 6}
                        className="py-10 text-center text-sm text-muted-foreground"
                      >
                        No attendance logs recorded for this selection.
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedLogs.map((rec) => (
                      <TableRow key={rec.id}>
                        <TableCell className="whitespace-nowrap font-mono text-[13px] font-medium text-foreground">
                          {rec.date}
                        </TableCell>
                        <TableCell>
                          <div className="font-medium text-foreground">
                            {rec.userName}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {rec.userRole}
                            {rec.branchName ? ` · ${rec.branchName}` : ''}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getAttendanceBadgeVariant(rec.status)}>
                            {rec.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="whitespace-nowrap font-mono text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="size-3" />
                            {rec.checkInTime || '--:--'} /{' '}
                            {rec.checkOutTime || '--:--'}
                          </span>
                        </TableCell>
                        <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                          {rec.notes || '—'}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {rec.markedBy || '—'}
                        </TableCell>
                        {isSuperAdmin && (
                          <TableCell className="text-right">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              disabled={busyId === rec.id}
                              onClick={() => setDeleteRecordTarget(rec)}
                              aria-label={`Delete record for ${rec.userName}`}
                              className="size-8 text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>

              <DataTablePagination
                currentPage={safeLogsPage}
                totalPages={totalLogPages}
                pageSize={pageSize}
                totalItems={filteredRecords.length}
                onPageChange={setLogsPage}
                onPageSizeChange={(nextSize) => {
                  setPageSize(nextSize)
                  setLogsPage(1)
                }}
                itemLabel="attendance logs"
              />
            </>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Leave #</TableHead>
                    <TableHead>Employee</TableHead>
                    <TableHead>Leave Type</TableHead>
                    <TableHead>Dates</TableHead>
                    <TableHead>Days</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Status</TableHead>
                    {isSuperAdmin && (
                      <TableHead className="text-right">Actions</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedLeaves.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={isSuperAdmin ? 8 : 7}
                        className="py-10 text-center text-sm text-muted-foreground"
                      >
                        No leave requests submitted yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedLeaves.map((lv) => (
                      <TableRow key={lv.id}>
                        <TableCell className="whitespace-nowrap font-mono text-[13px] font-semibold text-[#175441]">
                          {lv.leaveCode}
                        </TableCell>
                        <TableCell>
                          <div className="font-medium text-foreground">
                            {lv.userName}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {lv.userRole}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-foreground">
                          {lv.leaveType}
                        </TableCell>
                        <TableCell className="whitespace-nowrap font-mono text-xs text-muted-foreground">
                          {lv.fromDate} → {lv.toDate}
                        </TableCell>
                        <TableCell className="whitespace-nowrap font-semibold tabular-nums">
                          {lv.daysCount}
                        </TableCell>
                        <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                          {lv.reason}
                        </TableCell>
                        <TableCell>
                          <Badge variant={getLeaveBadgeVariant(lv.status)}>
                            {lv.status}
                          </Badge>
                          {lv.reviewedBy && (
                            <div className="mt-1 text-[11px] text-muted-foreground">
                              By {lv.reviewedBy}
                            </div>
                          )}
                        </TableCell>
                        {isSuperAdmin && (
                          <TableCell className="whitespace-nowrap text-right">
                            {lv.status === 'Pending' ? (
                              <div className="flex items-center justify-end gap-1.5">
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={busyId === lv.id}
                                  onClick={async () => {
                                    setBusyId(lv.id)
                                    setActionError(null)
                                    try {
                                      await onApproveLeave(lv.id)
                                      setToast(
                                        `Approved leave ${lv.leaveCode} for ${lv.userName}.`,
                                      )
                                    } catch (err) {
                                      setActionError(
                                        err instanceof Error
                                          ? err.message
                                          : 'Failed to approve leave.',
                                      )
                                    } finally {
                                      setBusyId(null)
                                    }
                                  }}
                                  className="h-8 bg-[#175441] px-2.5 text-xs text-white hover:bg-[#114233]"
                                >
                                  <Check className="size-3.5" />
                                  Approve
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={busyId === lv.id}
                                  onClick={async () => {
                                    setBusyId(lv.id)
                                    setActionError(null)
                                    try {
                                      await onRejectLeave(lv.id)
                                      setToast(
                                        `Rejected leave ${lv.leaveCode} for ${lv.userName}.`,
                                      )
                                    } catch (err) {
                                      setActionError(
                                        err instanceof Error
                                          ? err.message
                                          : 'Failed to reject leave.',
                                      )
                                    } finally {
                                      setBusyId(null)
                                    }
                                  }}
                                  className="h-8 border-rose-200 px-2.5 text-xs text-rose-700 hover:bg-rose-50"
                                >
                                  <X className="size-3.5" />
                                  Reject
                                </Button>
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                {lv.reviewedAt || 'Reviewed'}
                              </span>
                            )}
                          </TableCell>
                        )}
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>

              <DataTablePagination
                currentPage={safeLeavesPage}
                totalPages={totalLeavePages}
                pageSize={pageSize}
                totalItems={filteredLeaves.length}
                onPageChange={setLeavesPage}
                onPageSizeChange={(nextSize) => {
                  setPageSize(nextSize)
                  setLeavesPage(1)
                }}
                itemLabel="leave requests"
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Mark Attendance Dialog */}
      <MarkAttendanceModal
        open={markModalOpen}
        onOpenChange={setMarkModalOpen}
        isSuperAdmin={isSuperAdmin}
        currentUser={currentUser}
        staffDirectory={staffDirectory}
        availableBranches={availableBranches}
        onSubmit={async (values) => {
          await onMarkAttendance(values)
          setToast(
            `Saved attendance (${values.status}) for ${values.userName} on ${values.date}.`,
          )
        }}
      />

      {/* Apply Leave Dialog */}
      <ApplyLeaveModal
        open={leaveModalOpen}
        onOpenChange={setLeaveModalOpen}
        isSuperAdmin={isSuperAdmin}
        currentUser={currentUser}
        staffDirectory={staffDirectory}
        onSubmit={async (values) => {
          await onApplyLeave(values)
          setToast(`Submitted ${values.leaveType} request for ${values.userName}.`)
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteRecordTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteRecordTarget(null)
        }}
        title="Delete Attendance Record?"
        description={
          deleteRecordTarget
            ? `Are you sure you want to delete the attendance record for ${deleteRecordTarget.userName} on ${deleteRecordTarget.date}?`
            : ''
        }
        confirmLabel="Delete Record"
        variant="destructive"
        icon="delete"
        onConfirm={async () => {
          if (!deleteRecordTarget) return
          setBusyId(deleteRecordTarget.id)
          try {
            await onDeleteRecord(deleteRecordTarget.id)
            setToast('Attendance entry deleted.')
          } finally {
            setBusyId(null)
          }
        }}
      />
    </div>
  )
}

function MarkAttendanceModal({
  open,
  onOpenChange,
  isSuperAdmin,
  currentUser,
  staffDirectory,
  availableBranches,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  isSuperAdmin: boolean
  currentUser: { name: string; email: string; role: string; branch: string }
  staffDirectory: StaffDirectoryEntry[]
  availableBranches: string[]
  onSubmit: (values: MarkAttendanceValues) => Promise<void>
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-lg"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {open && (
          <MarkAttendanceBody
            isSuperAdmin={isSuperAdmin}
            currentUser={currentUser}
            staffDirectory={staffDirectory}
            availableBranches={availableBranches}
            onClose={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function MarkAttendanceBody({
  isSuperAdmin,
  currentUser,
  staffDirectory,
  availableBranches,
  onClose,
  onSubmit,
}: {
  isSuperAdmin: boolean
  currentUser: { name: string; email: string; role: string; branch: string }
  staffDirectory: StaffDirectoryEntry[]
  availableBranches: string[]
  onClose: () => void
  onSubmit: (values: MarkAttendanceValues) => Promise<void>
}) {
  const defaultKey = (currentUser.email || currentUser.name).toLowerCase()
  const [selectedStaffKey, setSelectedStaffKey] = useState(defaultKey)
  const [userName, setUserName] = useState(currentUser.name)
  const [userEmail, setUserEmail] = useState(currentUser.email)
  const [userRole, setUserRole] = useState(currentUser.role)
  const [branchName, setBranchName] = useState(
    currentUser.branch || availableBranches[0] || '',
  )
  const [date, setDate] = useState(getTodayIso())
  const [status, setStatus] = useState<AttendanceStatus>('Present')
  const [checkInTime, setCheckInTime] = useState(getCurrentTimeHHMM())
  const [checkOutTime, setCheckOutTime] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSelectStaff = (key: string) => {
    setSelectedStaffKey(key)
    const found = staffDirectory.find((s) => s.staffKey === key)
    if (!found) return
    setUserName(found.userName)
    setUserEmail(found.userEmail)
    setUserRole(found.userRole)
    if (found.branchName) setBranchName(found.branchName)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!userName.trim()) {
      setError('Staff member name is required.')
      return
    }
    if (!date) {
      setError('Attendance date is required.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      await onSubmit({
        userName: userName.trim(),
        userEmail: userEmail.trim(),
        userRole: userRole.trim(),
        branchName: branchName.trim(),
        date,
        status,
        checkInTime,
        checkOutTime,
        notes: notes.trim(),
      })
      onClose()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save attendance.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Mark Staff Attendance</DialogTitle>
        <DialogDescription>
          Record daily presence, half-day, late arrival, or absence.
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={handleSubmit} noValidate>
        <FieldGroup>
          {error && <FieldError>{error}</FieldError>}

          {isSuperAdmin && staffDirectory.length > 0 && (
            <Field>
              <FieldLabel htmlFor="att-staff">Select User / Staff *</FieldLabel>
              <Select
                value={selectedStaffKey}
                onValueChange={handleSelectStaff}
              >
                <SelectTrigger id="att-staff">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {staffDirectory.map((st) => (
                    <SelectItem key={st.staffKey} value={st.staffKey}>
                      {st.userName} ({st.userRole})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="att-date">Date *</FieldLabel>
              <DatePicker id="att-date" value={date} onChange={setDate} />
            </Field>
            <Field>
              <FieldLabel htmlFor="att-status">Status *</FieldLabel>
              <Select
                value={status}
                onValueChange={(v) => setStatus(v as AttendanceStatus)}
              >
                <SelectTrigger id="att-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ATTENDANCE_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="att-in">Check-In Time</FieldLabel>
              <Input
                id="att-in"
                type="time"
                value={checkInTime}
                onChange={(e) => setCheckInTime(e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="att-out">Check-Out Time</FieldLabel>
              <Input
                id="att-out"
                type="time"
                value={checkOutTime}
                onChange={(e) => setCheckOutTime(e.target.value)}
              />
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="att-notes">Remarks (Optional)</FieldLabel>
            <Textarea
              id="att-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Shift timing or note"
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
              Save Attendance
            </Button>
          </DialogFooter>
        </FieldGroup>
      </form>
    </>
  )
}

function ApplyLeaveModal({
  open,
  onOpenChange,
  isSuperAdmin,
  currentUser,
  staffDirectory,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  isSuperAdmin: boolean
  currentUser: { name: string; email: string; role: string; branch: string }
  staffDirectory: StaffDirectoryEntry[]
  onSubmit: (values: CreateLeaveValues) => Promise<void>
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-lg"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {open && (
          <ApplyLeaveBody
            isSuperAdmin={isSuperAdmin}
            currentUser={currentUser}
            staffDirectory={staffDirectory}
            onClose={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function ApplyLeaveBody({
  isSuperAdmin,
  currentUser,
  staffDirectory,
  onClose,
  onSubmit,
}: {
  isSuperAdmin: boolean
  currentUser: { name: string; email: string; role: string; branch: string }
  staffDirectory: StaffDirectoryEntry[]
  onClose: () => void
  onSubmit: (values: CreateLeaveValues) => Promise<void>
}) {
  const defaultKey = (currentUser.email || currentUser.name).toLowerCase()
  const [selectedStaffKey, setSelectedStaffKey] = useState(defaultKey)
  const [userName, setUserName] = useState(currentUser.name)
  const [userEmail, setUserEmail] = useState(currentUser.email)
  const [userRole, setUserRole] = useState(currentUser.role)
  const [branchName, setBranchName] = useState(currentUser.branch)

  const [leaveType, setLeaveType] = useState<LeaveType>('Casual Leave')
  const [fromDate, setFromDate] = useState(getTodayIso())
  const [toDate, setToDate] = useState(getTodayIso())
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const daysCount = computeInclusiveDays(fromDate, toDate)

  const handleSelectStaff = (key: string) => {
    setSelectedStaffKey(key)
    const found = staffDirectory.find((s) => s.staffKey === key)
    if (!found) return
    setUserName(found.userName)
    setUserEmail(found.userEmail)
    setUserRole(found.userRole)
    setBranchName(found.branchName)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!fromDate || !toDate) {
      setError('Both From Date and To Date are required.')
      return
    }
    if (toDate < fromDate) {
      setError('To Date cannot be earlier than From Date.')
      return
    }
    if (!reason.trim() || reason.trim().length < 4) {
      setError('Please enter a leave reason (min 4 characters).')
      return
    }

    setSaving(true)
    setError(null)
    try {
      await onSubmit({
        userName: userName.trim(),
        userEmail: userEmail.trim(),
        userRole: userRole.trim(),
        branchName: branchName.trim(),
        leaveType,
        fromDate,
        toDate,
        reason: reason.trim(),
      })
      onClose()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to submit leave request.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Apply for Leave</DialogTitle>
        <DialogDescription>
          Submit a leave request. Super Admin approval automatically updates
          attendance leave counts.
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={handleSubmit} noValidate>
        <FieldGroup>
          {error && <FieldError>{error}</FieldError>}

          {isSuperAdmin && staffDirectory.length > 0 && (
            <Field>
              <FieldLabel htmlFor="lv-staff">Employee / Staff *</FieldLabel>
              <Select
                value={selectedStaffKey}
                onValueChange={handleSelectStaff}
              >
                <SelectTrigger id="lv-staff">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {staffDirectory.map((st) => (
                    <SelectItem key={st.staffKey} value={st.staffKey}>
                      {st.userName} ({st.userRole})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}

          <Field>
            <FieldLabel htmlFor="lv-type">Leave Type</FieldLabel>
            <Select
              value={leaveType}
              onValueChange={(v) => setLeaveType(v as LeaveType)}
            >
              <SelectTrigger id="lv-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LEAVE_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="lv-from">From Date *</FieldLabel>
              <DatePicker
                id="lv-from"
                value={fromDate}
                onChange={(iso) => {
                  setFromDate(iso)
                  if (toDate && iso > toDate) setToDate(iso)
                }}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="lv-to">To Date *</FieldLabel>
              <DatePicker
                id="lv-to"
                value={toDate}
                minDate={fromDate}
                onChange={setToDate}
              />
            </Field>
          </div>

          <div className="rounded-md bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            Total Leave Duration:{' '}
            <strong className="text-foreground">
              {daysCount} {daysCount === 1 ? 'day' : 'days'}
            </strong>
          </div>

          <Field>
            <FieldLabel htmlFor="lv-reason">Reason *</FieldLabel>
            <Textarea
              id="lv-reason"
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value)
                setError(null)
              }}
              placeholder="Reason for leave request..."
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
              Submit Leave Request
            </Button>
          </DialogFooter>
        </FieldGroup>
      </form>
    </>
  )
}
