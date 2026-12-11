import { useCallback, useEffect, useMemo, useState } from 'react'
import { format } from 'date-fns'
import { CheckCircle2, Plus } from 'lucide-react'
import type { DateRange } from 'react-day-picker'
import type { AuthenticatedUser } from '@/components/LoginPage'
import { AppointmentsPage } from '@/components/appointments/AppointmentsPage'
import { AttendancePage } from '@/components/attendance/AttendancePage'
import { CrmCustomersPage } from '@/components/crm/CrmCustomersPage'
import { CustomersDirectoryPage } from '@/components/customers/CustomersDirectoryPage'
import { AppSidebar } from '@/components/dashboard/AppSidebar'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { LowStockAlertsCard } from '@/components/dashboard/LowStockAlertsCard'
import { MonthlyRevenueChartCard } from '@/components/dashboard/MonthlyRevenueChartCard'
import { RecentInvoicesCard } from '@/components/dashboard/RecentInvoicesCard'
import { RecentJobCardsCard } from '@/components/dashboard/RecentJobCardsCard'
import { SalesVsExpensesChartCard } from '@/components/dashboard/SalesVsExpensesChartCard'
import { StatCard } from '@/components/dashboard/StatCard'
import { TodaysAppointmentsCard } from '@/components/dashboard/TodaysAppointmentsCard'
import { IncomingStockPage } from '@/components/inventory/IncomingStockPage'
import { SparePartsInventoryPage } from '@/components/inventory/SparePartsInventoryPage'
import { StockTransferPage } from '@/components/inventory/StockTransferPage'
import { InvoicesBillingPage } from '@/components/invoices/InvoicesBillingPage'
import { JobCardsPage } from '@/components/job-cards/JobCardsPage'
import { NotificationsPage } from '@/components/notifications/NotificationsPage'
import { RoleManagementPage } from '@/components/roles/RoleManagementPage'
import { SettingsPage } from '@/components/settings/SettingsPage'
import { UsersManagementPage } from '@/components/users/UsersManagementPage'
import { VehicleSalesPage } from '@/components/vehicle-sales/VehicleSalesPage'
import { VehicleManagementPage } from '@/components/vehicles/VehicleManagementPage'
import { Button } from '@/components/ui/button'
import { DateRangePicker } from '@/components/ui/date-range-picker'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { DEFAULT_SIDEBAR_NAV_GROUPS } from '@/data/dashboard-data'
import { INITIAL_OFFICE_SETTINGS } from '@/data/settings-data'
import { DEFAULT_ROLES, getDefaultModulesForRole } from '@/data/users-data'
import {
  computeDashboardKpis,
  computeMonthlyRevenueSeries,
  computeSalesExpensesSeries,
  deriveLowStockAlerts,
  deriveRecentInvoices,
  deriveRecentJobCards,
  deriveTodaysAppointments,
} from '@/lib/dashboard-analytics'
import { purgeLegacyErpLocalStorage } from '@/lib/erp-storage'
import {
  getModuleIdFromPathname,
  getModulePath,
  syncBrowserPath,
} from '@/lib/navigation'
import {
  createCustomerApi,
  fetchCustomersApi,
  updateCustomerApi,
  updateCustomerLeadStatusApi,
} from '@/lib/customers-api'
import {
  adjustPartApi,
  createPartApi,
  createTransferApi,
  fetchPartsApi,
  fetchTransfersApi,
  respondTransferApi,
  updateTransferStatusApi,
} from '@/lib/inventory-api'
import { fetchInvoicesApi, saveInvoiceApi } from '@/lib/invoices-api'
import {
  createRoleApi,
  deleteRoleApi,
  fetchRolesApi,
  updateRoleApi,
} from '@/lib/roles-api'
import { fetchSettingsApi, updateSettingsApi } from '@/lib/settings-api'
import {
  createVehicleApi,
  fetchVehiclesApi,
  updateVehicleApi,
} from '@/lib/vehicles-api'
import {
  createAppointmentApi,
  deleteAppointmentApi,
  fetchAppointmentsApi,
  updateAppointmentStatusApi,
} from '@/lib/appointments-api'
import {
  approveLeaveRequestApi,
  createLeaveRequestApi,
  deleteAttendanceRecordApi,
  fetchAttendanceOverviewApi,
  markAttendanceApi,
  rejectLeaveRequestApi,
} from '@/lib/attendance-api'
import {
  createJobCardApi,
  deleteJobCardApi,
  fetchJobCardsApi,
  updateJobCardApi,
  updateJobCardStatusApi,
} from '@/lib/job-cards-api'
import {
  deleteNotificationApi,
  fetchNotificationsApi,
  markAllNotificationsReadApi,
  markNotificationReadApi,
} from '@/lib/notifications-api'
import { createErpSocket } from '@/lib/socket-client'
import {
  approveStockRequestApi,
  cancelIncomingStockApi,
  confirmIncomingStockApi,
  createStockRequestApi,
  fetchStockRequestsApi,
  rejectStockRequestApi,
} from '@/lib/stock-requests-api'
import {
  createUserApi,
  deleteUserApi,
  fetchUsersApi,
  updateUserApi,
} from '@/lib/users-api'
import {
  createVehicleSaleApi,
  deleteVehicleSaleApi,
  fetchVehicleSalesApi,
  updateVehicleSaleApi,
  updateVehicleSaleStageApi,
} from '@/lib/vehicle-sales-api'
import {
  createWorkshopBayApi,
  createWorkshopTechnicianApi,
  deleteWorkshopBayApi,
  deleteWorkshopTechnicianApi,
  fetchWorkshopOverviewApi,
  updateWorkshopBayApi,
  updateWorkshopTechnicianApi,
} from '@/lib/workshop-api'
import type {
  AppointmentRecord,
  AppointmentStatus,
  CreateAppointmentValues,
} from '@/types/appointments'
import type {
  AttendanceRecordItem,
  CreateLeaveValues,
  LeaveRequestItem,
  MarkAttendanceValues,
  UserAttendanceSummary,
} from '@/types/attendance'
import type {
  CustomerFormValues,
  CustomerRecord,
  LeadStatus,
} from '@/types/crm'
import type { NavGroup, TimeRangeKey } from '@/types/dashboard'
import type { InvoiceRecord } from '@/types/invoices'
import type {
  JobCardFormValues,
  JobCardItem,
  JobCardWorkflowStatus,
} from '@/types/job-cards'
import type { ErpNotificationItem } from '@/types/notifications'
import type { OfficeSettings } from '@/types/settings'
import type {
  CreateStockRequestValues,
  SparePartFormValues,
  SparePartRecord,
  StockAdjustmentValues,
  StockRequestRecord,
  StockTransferRecord,
  StockTransferValues,
  TransferStatus,
} from '@/types/spare-parts'
import type {
  ErpUserFormValues,
  ErpUserRecord,
  RoleFormValues,
  RoleRecord,
} from '@/types/users'
import type { VehicleRecord } from '@/types/vehicles'
import type {
  VehicleSaleFormValues,
  VehicleSaleItem,
  VehicleSaleStage,
} from '@/types/vehicle-sales'
import type {
  WorkshopBayFormValues,
  WorkshopBayItem,
  WorkshopTechnicianFormValues,
  WorkshopTechnicianItem,
} from '@/types/workshop'

interface DashboardPageProps {
  user: AuthenticatedUser
  onSignOut: () => void | Promise<void>
  isSigningOut?: boolean
  navGroups?: NavGroup[]
}

const PRESET_RANGES: Array<{ key: Exclude<TimeRangeKey, 'custom'>; label: string }> = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
]

export function DashboardPage({
  user,
  onSignOut,
  isSigningOut = false,
  navGroups = DEFAULT_SIDEBAR_NAV_GROUPS,
}: DashboardPageProps) {
  const [requestedNavId, setRequestedNavId] = useState(() => {
    const urlModule = getModuleIdFromPathname(window.location.pathname)
    const isAdmin = user.role.trim().toLowerCase() === 'super admin'
    if (isAdmin) {
      if (urlModule && urlModule !== 'incoming-stock') {
        return urlModule
      }
      return 'dashboard'
    }
    const roleModules =
      user.allowedModules && user.allowedModules.length > 0
        ? user.allowedModules
        : getDefaultModulesForRole(user.role, DEFAULT_ROLES)
    if (urlModule) {
      if (roleModules.length === 0 || roleModules.includes(urlModule)) {
        return urlModule
      }
    }
    if (roleModules.length > 0 && !roleModules.includes('dashboard')) {
      return roleModules[0]
    }
    return 'dashboard'
  })
  const [timeRange, setTimeRange] = useState<TimeRangeKey>('month')
  const [customDateRange, setCustomDateRange] = useState<DateRange | undefined>(() => {
    const now = new Date()
    return {
      from: new Date(now.getFullYear(), now.getMonth(), 1),
      to: now,
    }
  })
  const [searchQuery, setSearchQuery] = useState('')
  const [actionNotice, setActionNotice] = useState<string | null>(null)
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false)

  // Dynamic persistent ERP state (MongoDB via backend APIs)
  const [customers, setCustomers] = useState<CustomerRecord[]>([])
  const [vehicles, setVehicles] = useState<VehicleRecord[]>([])
  const [parts, setParts] = useState<SparePartRecord[]>([])
  const [stockRequests, setStockRequests] = useState<StockRequestRecord[]>([])
  const [stockRequestsLoading, setStockRequestsLoading] = useState(true)
  const [stockRequestsError, setStockRequestsError] = useState<string | null>(
    null,
  )
  const [notifications, setNotifications] = useState<ErpNotificationItem[]>([])
  const [notificationsLoading, setNotificationsLoading] = useState(true)
  const [notificationsError, setNotificationsError] = useState<string | null>(
    null,
  )
  const [socketConnected, setSocketConnected] = useState(false)
  const [stockTransfers, setStockTransfers] = useState<StockTransferRecord[]>(
    [],
  )
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([])
  const [roles, setRoles] = useState<RoleRecord[]>(DEFAULT_ROLES)
  const [erpUsers, setErpUsers] = useState<ErpUserRecord[]>([])
  const [erpUsersLoading, setErpUsersLoading] = useState(true)
  const [erpUsersError, setErpUsersError] = useState<string | null>(null)
  const [officeSettings, setOfficeSettings] = useState<OfficeSettings>(
    INITIAL_OFFICE_SETTINGS,
  )
  const [jobCards, setJobCards] = useState<JobCardItem[]>([])
  const [jobCardsLoading, setJobCardsLoading] = useState(true)
  const [jobCardsError, setJobCardsError] = useState<string | null>(null)
  const [workshopBays, setWorkshopBays] = useState<WorkshopBayItem[]>([])
  const [workshopTechnicians, setWorkshopTechnicians] = useState<
    WorkshopTechnicianItem[]
  >([])
  const [workshopLoading, setWorkshopLoading] = useState(true)
  const [workshopError, setWorkshopError] = useState<string | null>(null)
  const [vehicleSales, setVehicleSales] = useState<VehicleSaleItem[]>([])
  const [vehicleSalesLoading, setVehicleSalesLoading] = useState(true)
  const [vehicleSalesError, setVehicleSalesError] = useState<string | null>(
    null,
  )
  const [attendanceMonth, setAttendanceMonth] = useState(() =>
    new Date().toISOString().slice(0, 7),
  )
  const [attendanceRecords, setAttendanceRecords] = useState<
    AttendanceRecordItem[]
  >([])
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequestItem[]>([])
  const [attendanceSummaries, setAttendanceSummaries] = useState<
    UserAttendanceSummary[]
  >([])
  const [attendanceLoading, setAttendanceLoading] = useState(true)
  const [attendanceError, setAttendanceError] = useState<string | null>(null)
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([])
  const [appointmentsLoading, setAppointmentsLoading] = useState(true)
  const [appointmentsError, setAppointmentsError] = useState<string | null>(
    null,
  )
  const [preselectedTransferReq, setPreselectedTransferReq] =
    useState<StockRequestRecord | null>(null)

  const refreshJobCards = useCallback(async () => {
    setJobCardsLoading(true)
    setJobCardsError(null)
    try {
      const data = await fetchJobCardsApi({ limit: 100 }, user.token)
      setJobCards(data.jobCards)
    } catch (error) {
      setJobCardsError(
        error instanceof Error
          ? error.message
          : 'Failed to load job cards from backend.',
      )
    } finally {
      setJobCardsLoading(false)
    }
  }, [user.token])

  const refreshVehicleSales = useCallback(async () => {
    setVehicleSalesLoading(true)
    setVehicleSalesError(null)
    try {
      const data = await fetchVehicleSalesApi(user.token)
      setVehicleSales(data)
    } catch (error) {
      setVehicleSalesError(
        error instanceof Error
          ? error.message
          : 'Failed to load vehicle sales from backend.',
      )
    } finally {
      setVehicleSalesLoading(false)
    }
  }, [user.token])

  const refreshStockRequests = useCallback(async () => {
    setStockRequestsLoading(true)
    setStockRequestsError(null)
    try {
      const data = await fetchStockRequestsApi(user.token)
      setStockRequests(data)
    } catch (error) {
      setStockRequestsError(
        error instanceof Error
          ? error.message
          : 'Failed to load stock requests from backend.',
      )
    } finally {
      setStockRequestsLoading(false)
    }
  }, [user.token])

  const refreshNotifications = useCallback(async () => {
    setNotificationsLoading(true)
    setNotificationsError(null)
    try {
      const data = await fetchNotificationsApi(user.token)
      setNotifications(data.notifications)
    } catch (error) {
      setNotificationsError(
        error instanceof Error
          ? error.message
          : 'Failed to load notifications from backend.',
      )
    } finally {
      setNotificationsLoading(false)
    }
  }, [user.token])

  const refreshErpUsers = useCallback(async () => {
    setErpUsersLoading(true)
    setErpUsersError(null)
    try {
      const users = await fetchUsersApi(user.token)
      setErpUsers(users)
    } catch (error) {
      setErpUsersError(
        error instanceof Error
          ? error.message
          : 'Failed to load users from database.',
      )
    } finally {
      setErpUsersLoading(false)
    }
  }, [user.token])

  const refreshAppointments = useCallback(async () => {
    setAppointmentsLoading(true)
    setAppointmentsError(null)
    try {
      const list = await fetchAppointmentsApi(user.token)
      setAppointments(list)
    } catch (error) {
      setAppointmentsError(
        error instanceof Error
          ? error.message
          : 'Failed to load appointments.',
      )
    } finally {
      setAppointmentsLoading(false)
    }
  }, [user.token])

  const filterAppointments = useCallback(
    (query: string) => fetchAppointmentsApi(user.token, query),
    [user.token],
  )

  const filterCustomers = useCallback(
    (query: string) => fetchCustomersApi(user.token, query),
    [user.token],
  )

  const filterCustomerDirectory = useCallback(
    async (query: string) => {
      const params = new URLSearchParams(query)
      const search = params.get('search') ?? ''
      const source = params.get('source') ?? ''
      const searchOnly = search
        ? new URLSearchParams({ search }).toString()
        : ''
      const leadParams = new URLSearchParams(searchOnly)
      leadParams.set('leadStatus', 'Converted')
      const leadQuery = leadParams.toString()

      const [crmLeads, filteredVehicles, filteredSales] = await Promise.all([
        !source || source === 'Converted Lead'
          ? fetchCustomersApi(user.token, leadQuery)
          : Promise.resolve([]),
        !source || source === 'Vehicle Management'
          ? fetchVehiclesApi(user.token, searchOnly)
          : Promise.resolve([]),
        !source || source === 'Vehicle Sales'
          ? fetchVehicleSalesApi(user.token, searchOnly)
          : Promise.resolve([]),
      ])
      return {
        crmLeads,
        crmLookup: customers,
        vehicles: filteredVehicles,
        vehicleSales: filteredSales,
      }
    },
    [customers, user.token],
  )

  const filterVehicles = useCallback(
    (query: string) => fetchVehiclesApi(user.token, query),
    [user.token],
  )

  const filterParts = useCallback(
    (query: string) => fetchPartsApi(user.token, query),
    [user.token],
  )

  const filterTransfers = useCallback(
    (query: string) => fetchTransfersApi(user.token, query),
    [user.token],
  )

  const filterInvoices = useCallback(
    (query: string) => fetchInvoicesApi(user.token, query),
    [user.token],
  )

  const filterRoles = useCallback(
    (query: string) => fetchRolesApi(user.token, query),
    [user.token],
  )

  const filterUsers = useCallback(
    (query: string) => fetchUsersApi(user.token, query),
    [user.token],
  )

  const filterStockRequests = useCallback(
    (query: string) => fetchStockRequestsApi(user.token, query),
    [user.token],
  )

  const filterNotifications = useCallback(
    async (query: string) =>
      (await fetchNotificationsApi(user.token, query)).notifications,
    [user.token],
  )

  const filterJobCards = useCallback(
    async (query: string) => {
      const params = new URLSearchParams(query)
      const data = await fetchJobCardsApi(
        {
          search: params.get('search') ?? undefined,
          status: params.get('status') ?? undefined,
          priority: params.get('priority') ?? undefined,
          branchName: params.get('branchName') ?? undefined,
          limit: 100,
        },
        user.token,
      )
      return data.jobCards
    },
    [user.token],
  )

  const filterVehicleSales = useCallback(
    (query: string) => fetchVehicleSalesApi(user.token, query),
    [user.token],
  )

  const filterAttendance = useCallback(
    (query: string) =>
      fetchAttendanceOverviewApi(undefined, user.token, query),
    [user.token],
  )

  const refreshAttendance = useCallback(
    async (monthOverride?: string) => {
      const targetMonth = monthOverride ?? attendanceMonth
      setAttendanceLoading(true)
      setAttendanceError(null)
      try {
        const data = await fetchAttendanceOverviewApi(targetMonth, user.token)
        setAttendanceRecords(data.records)
        setLeaveRequests(data.leaves)
        setAttendanceSummaries(data.userSummaries)
      } catch (error) {
        setAttendanceError(
          error instanceof Error
            ? error.message
            : 'Failed to load attendance and leave data.',
        )
      } finally {
        setAttendanceLoading(false)
      }
    },
    [attendanceMonth, user.token],
  )

  useEffect(() => {
    let cancelled = false
    fetchJobCardsApi({ limit: 100 }, user.token)
      .then((data) => {
        if (cancelled) return
        setJobCards(data.jobCards)
        setJobCardsError(null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setJobCardsError(
          error instanceof Error
            ? error.message
            : 'Failed to load job cards from backend.',
        )
      })
      .finally(() => {
        if (!cancelled) setJobCardsLoading(false)
      })

    fetchWorkshopOverviewApi(user.token)
      .then((data) => {
        if (cancelled) return
        setWorkshopBays(data.bays)
        setWorkshopTechnicians(data.technicians)
        setWorkshopError(null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setWorkshopError(
          error instanceof Error
            ? error.message
            : 'Failed to load workshop bays and technicians.',
        )
      })
      .finally(() => {
        if (!cancelled) setWorkshopLoading(false)
      })

    fetchVehicleSalesApi(user.token)
      .then((data) => {
        if (cancelled) return
        setVehicleSales(data)
        setVehicleSalesError(null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setVehicleSalesError(
          error instanceof Error
            ? error.message
            : 'Failed to load vehicle sales from backend.',
        )
      })
      .finally(() => {
        if (!cancelled) setVehicleSalesLoading(false)
      })

    fetchStockRequestsApi(user.token)
      .then((data) => {
        if (cancelled) return
        setStockRequests(data)
        setStockRequestsError(null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setStockRequestsError(
          error instanceof Error
            ? error.message
            : 'Failed to load stock requests from backend.',
        )
      })
      .finally(() => {
        if (!cancelled) setStockRequestsLoading(false)
      })

    fetchNotificationsApi(user.token)
      .then((data) => {
        if (cancelled) return
        setNotifications(data.notifications)
        setNotificationsError(null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setNotificationsError(
          error instanceof Error
            ? error.message
            : 'Failed to load notifications from backend.',
        )
      })
      .finally(() => {
        if (!cancelled) setNotificationsLoading(false)
      })

    purgeLegacyErpLocalStorage()

    fetchUsersApi(user.token)
      .then((users) => {
        if (cancelled) return
        setErpUsers(users)
        setErpUsersError(null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setErpUsersError(
          error instanceof Error
            ? error.message
            : 'Failed to load users from database.',
        )
      })
      .finally(() => {
        if (!cancelled) setErpUsersLoading(false)
      })

    fetchSettingsApi(user.token)
      .then((savedSettings) => {
        if (cancelled) return
        setOfficeSettings(savedSettings)
      })
      .catch(() => {
        // Keep fallback if settings unavailable
      })

    fetchRolesApi(user.token)
      .then((dbRoles) => {
        if (cancelled) return
        setRoles(dbRoles)
      })
      .catch(() => {
        // Keep fallback roles if unavailable
      })

    fetchCustomersApi(user.token)
      .then((dbCustomers) => {
        if (cancelled) return
        setCustomers(dbCustomers)
      })
      .catch(() => {
        // Keep empty list if unavailable
      })

    fetchVehiclesApi(user.token)
      .then((dbVehicles) => {
        if (cancelled) return
        setVehicles(dbVehicles)
      })
      .catch(() => {
        // Keep empty list if unavailable
      })

    fetchPartsApi(user.token)
      .then((dbParts) => {
        if (cancelled) return
        setParts(dbParts)
      })
      .catch(() => {
        // Keep empty list if unavailable
      })

    fetchTransfersApi(user.token)
      .then((dbTransfers) => {
        if (cancelled) return
        setStockTransfers(dbTransfers)
      })
      .catch(() => {
        // Keep empty list if unavailable
      })

    fetchInvoicesApi(user.token)
      .then((dbInvoices) => {
        if (cancelled) return
        setInvoices(dbInvoices)
      })
      .catch(() => {
        // Keep empty list if unavailable
      })

    fetchAppointmentsApi(user.token)
      .then((dbAppointments) => {
        if (cancelled) return
        setAppointments(dbAppointments)
        setAppointmentsError(null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setAppointmentsError(
          error instanceof Error
            ? error.message
            : 'Failed to load appointments.',
        )
      })
      .finally(() => {
        if (!cancelled) setAppointmentsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [user.token])

  useEffect(() => {
    let cancelled = false
    fetchAttendanceOverviewApi(attendanceMonth, user.token)
      .then((data) => {
        if (cancelled) return
        setAttendanceRecords(data.records)
        setLeaveRequests(data.leaves)
        setAttendanceSummaries(data.userSummaries)
        setAttendanceError(null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setAttendanceError(
          error instanceof Error
            ? error.message
            : 'Failed to load attendance and leave data.',
        )
      })
      .finally(() => {
        if (!cancelled) setAttendanceLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [user.token, attendanceMonth])

  useEffect(() => {
    if (!user.token) return
    const socket = createErpSocket(user.token)

    socket.on('connect', () => {
      setSocketConnected(true)
    })
    socket.on('disconnect', () => {
      setSocketConnected(false)
    })
    socket.on('notification:new', (incoming: ErpNotificationItem) => {
      setNotifications((prev) => {
        if (prev.some((item) => item.id === incoming.id)) return prev
        return [incoming, ...prev]
      })
    })
    socket.on(
      'stock-request:updated',
      (payload: { stockRequest?: StockRequestRecord }) => {
        const updatedReq = payload?.stockRequest
        if (!updatedReq) return
        setStockRequests((prev) => {
          const exists = prev.some((r) => r.id === updatedReq.id)
          if (exists) {
            return prev.map((r) => (r.id === updatedReq.id ? updatedReq : r))
          }
          return [updatedReq, ...prev]
        })
      },
    )
    socket.on(
      'stock-transfer:updated',
      (payload: { transfer?: StockTransferRecord; part?: SparePartRecord }) => {
        if (payload?.transfer) {
          const updatedTrf = payload.transfer
          setStockTransfers((prev) => {
            const exists = prev.some((t) => t.id === updatedTrf.id)
            if (exists) {
              return prev.map((t) => (t.id === updatedTrf.id ? updatedTrf : t))
            }
            return [updatedTrf, ...prev]
          })
        }
        if (payload?.part) {
          const updatedPart = payload.part
          setParts((prev) =>
            prev.map((p) => (p.id === updatedPart.id ? updatedPart : p)),
          )
        }
      },
    )
    socket.on('attendance:updated', () => {
      void fetchAttendanceOverviewApi(attendanceMonth, user.token)
        .then((data) => {
          setAttendanceRecords(data.records)
          setLeaveRequests(data.leaves)
          setAttendanceSummaries(data.userSummaries)
        })
        .catch(() => {
          // Ignore background refresh error
        })
    })
    socket.on(
      'appointment:updated',
      (payload: {
        type?: string
        id?: string
        appointment?: AppointmentRecord
        updatedCustomer?: CustomerRecord
      }) => {
        if (payload?.type === 'deleted' && payload.id) {
          setAppointments((prev) => prev.filter((a) => a.id !== payload.id))
          return
        }
        if (payload?.appointment) {
          const updatedApt = payload.appointment
          setAppointments((prev) => {
            const exists = prev.some((a) => a.id === updatedApt.id)
            if (exists) {
              return prev.map((a) => (a.id === updatedApt.id ? updatedApt : a))
            }
            return [updatedApt, ...prev]
          })
        }
        if (payload?.updatedCustomer) {
          const cust = payload.updatedCustomer
          setCustomers((prev) => prev.map((c) => (c.id === cust.id ? cust : c)))
        }
      },
    )

    return () => {
      socket.disconnect()
      setSocketConnected(false)
    }
  }, [user.token, attendanceMonth])

  const isSuperAdminRole = user.role.trim().toLowerCase() === 'super admin'

  const effectiveAllowedModules = useMemo(() => {
    if (isSuperAdminRole) return null
    const matchedUser = erpUsers.find(
      (u) => u.email.trim().toLowerCase() === user.email.trim().toLowerCase(),
    )
    if (matchedUser?.allowedModules && matchedUser.allowedModules.length > 0) {
      return matchedUser.allowedModules
    }
    if (user.allowedModules && user.allowedModules.length > 0) {
      return user.allowedModules
    }
    const matchedRole = roles.find(
      (r) => r.name.trim().toLowerCase() === user.role.trim().toLowerCase(),
    )
    return matchedRole?.modules ?? []
  }, [
    isSuperAdminRole,
    erpUsers,
    user.email,
    user.allowedModules,
    user.role,
    roles,
  ])

  // Role-based access check: Incoming Stock is strictly hidden from Super Admin and shown for Inventory Manager roles
  const canAccessIncomingStock = useMemo(() => {
    if (isSuperAdminRole) return false
    if (user.role.trim().toLowerCase().includes('inventory')) return true
    return Boolean(effectiveAllowedModules?.includes('incoming-stock'))
  }, [isSuperAdminRole, user.role, effectiveAllowedModules])

  const visibleNavGroups = useMemo(() => {
    return navGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          if (item.id === 'incoming-stock') {
            return canAccessIncomingStock
          }
          if (isSuperAdminRole) {
            return true
          }
          if (effectiveAllowedModules && effectiveAllowedModules.length > 0) {
            return effectiveAllowedModules.includes(item.id)
          }
          return true
        }),
      }))
      .filter((group) => group.items.length > 0)
  }, [
    navGroups,
    canAccessIncomingStock,
    isSuperAdminRole,
    effectiveAllowedModules,
  ])

  const resolveAllowedModuleId = useCallback(
    (candidateId: string): string => {
      if (candidateId === 'incoming-stock' && !canAccessIncomingStock) {
        return 'inventory'
      }
      if (
        !isSuperAdminRole &&
        effectiveAllowedModules &&
        effectiveAllowedModules.length > 0 &&
        !effectiveAllowedModules.includes(candidateId)
      ) {
        return effectiveAllowedModules[0]
      }
      return candidateId
    },
    [canAccessIncomingStock, isSuperAdminRole, effectiveAllowedModules],
  )

  const activeNavId = useMemo(
    () => resolveAllowedModuleId(requestedNavId),
    [requestedNavId, resolveAllowedModuleId],
  )

  const navigateToModule = useCallback(
    (navId: string) => {
      const targetId = resolveAllowedModuleId(navId)
      setRequestedNavId(targetId)
      syncBrowserPath(getModulePath(targetId), 'push')
    },
    [resolveAllowedModuleId],
  )

  // Keep browser URL path in sync with active module and handle browser Back/Forward
  useEffect(() => {
    syncBrowserPath(getModulePath(activeNavId), 'replace')
  }, [activeNavId])

  useEffect(() => {
    const handlePopState = () => {
      const fromUrl = getModuleIdFromPathname(window.location.pathname)
      if (!fromUrl) {
        const fallback = resolveAllowedModuleId('dashboard')
        setRequestedNavId(fallback)
        syncBrowserPath(getModulePath(fallback), 'replace')
        return
      }
      const allowed = resolveAllowedModuleId(fromUrl)
      setRequestedNavId(allowed)
      if (allowed !== fromUrl) {
        syncBrowserPath(getModulePath(allowed), 'replace')
      }
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [resolveAllowedModuleId])

  // Dynamic derived lists & analytics
  const availableBranches = useMemo(() => {
    const set = new Set<string>(
      [
        officeSettings.officeName,
        user.branch,
        ...erpUsers.map((u) => u.branch),
        ...invoices.map((inv) => inv.branchName),
        ...jobCards.map((jc) => jc.branchName),
        ...vehicleSales.map((vs) => vs.branchName),
        ...stockTransfers.map((trf) => trf.targetBranch),
      ].filter((b): b is string => Boolean(b && b.trim())),
    )
    return Array.from(set)
  }, [
    officeSettings.officeName,
    user.branch,
    erpUsers,
    invoices,
    jobCards,
    vehicleSales,
    stockTransfers,
  ])

  const inventoryManagerUsers = useMemo(() => {
    return erpUsers
      .filter(
        (u) =>
          u.status === 'Active' &&
          u.role.trim().toLowerCase().includes('inventory'),
      )
      .map((u) => ({
        name: u.name,
        email: u.email,
        branch: u.branch,
      }))
  }, [erpUsers])

  const inventoryManagers = useMemo(() => {
    return Array.from(new Set(inventoryManagerUsers.map((m) => m.name)))
  }, [inventoryManagerUsers])

  const activeBranchLabel =
    officeSettings.officeName || user.branch || 'All Service Centers'

  const kpiStats = useMemo(
    () =>
      computeDashboardKpis({
        customers,
        jobCards,
        parts,
        invoices,
        timeRange,
        customDateRange,
      }),
    [customers, jobCards, parts, invoices, timeRange, customDateRange],
  )

  const monthlyRevenueSeries = useMemo(
    () => computeMonthlyRevenueSeries(invoices),
    [invoices],
  )
  const salesExpensesSeries = useMemo(
    () => computeSalesExpensesSeries(invoices, parts),
    [invoices, parts],
  )
  const recentJobCards = useMemo(() => deriveRecentJobCards(jobCards), [jobCards])
  const todaysAppointments = useMemo(
    () => deriveTodaysAppointments(vehicles, stockRequests, appointments),
    [vehicles, stockRequests, appointments],
  )
  const recentInvoices = useMemo(() => deriveRecentInvoices(invoices), [invoices])
  const lowStockAlerts = useMemo(() => deriveLowStockAlerts(parts), [parts])

  const notificationCount = useMemo(() => {
    const unreadAlerts = notifications.filter((n) => !n.isRead).length
    return unreadAlerts + lowStockAlerts.length
  }, [notifications, lowStockAlerts.length])

  const activeRangeSummary =
    timeRange === 'custom' && customDateRange?.from
      ? customDateRange.to
        ? `${format(customDateRange.from, 'LLL dd, y')} – ${format(customDateRange.to, 'LLL dd, y')}`
        : format(customDateRange.from, 'LLL dd, y')
      : null

  const handleCreateJobCard = async (
    values: JobCardFormValues,
  ): Promise<JobCardItem> => {
    const { jobCard } = await createJobCardApi(values, user.token)
    setJobCards((prev) => [jobCard, ...prev])
    return jobCard
  }

  const handleUpdateJobCard = async (
    id: string,
    values: JobCardFormValues,
  ): Promise<JobCardItem> => {
    const { jobCard } = await updateJobCardApi(id, values, user.token)
    setJobCards((prev) => prev.map((item) => (item.id === id ? jobCard : item)))
    return jobCard
  }

  const handleUpdateJobCardStatus = async (
    id: string,
    status: JobCardWorkflowStatus,
  ): Promise<JobCardItem> => {
    const { jobCard } = await updateJobCardStatusApi(id, status, user.token)
    setJobCards((prev) => prev.map((item) => (item.id === id ? jobCard : item)))
    return jobCard
  }

  const handleDeleteJobCard = async (id: string): Promise<void> => {
    await deleteJobCardApi(id, user.token)
    setJobCards((prev) => prev.filter((item) => item.id !== id))
  }

  const handleSaveWorkshopBay = async (
    values: WorkshopBayFormValues,
    existingId?: string,
  ): Promise<void> => {
    if (existingId) {
      const updated = await updateWorkshopBayApi(existingId, values, user.token)
      setWorkshopBays((prev) =>
        prev.map((b) => (b.id === existingId ? updated : b)),
      )
      return
    }
    const created = await createWorkshopBayApi(values, user.token)
    setWorkshopBays((prev) => [...prev, created])
  }

  const handleDeleteWorkshopBay = async (id: string): Promise<void> => {
    await deleteWorkshopBayApi(id, user.token)
    setWorkshopBays((prev) => prev.filter((b) => b.id !== id))
  }

  const handleSaveWorkshopTechnician = async (
    values: WorkshopTechnicianFormValues,
    existingId?: string,
  ): Promise<void> => {
    if (existingId) {
      const updated = await updateWorkshopTechnicianApi(
        existingId,
        values,
        user.token,
      )
      setWorkshopTechnicians((prev) =>
        prev.map((t) => (t.id === existingId ? updated : t)),
      )
      return
    }
    const created = await createWorkshopTechnicianApi(values, user.token)
    setWorkshopTechnicians((prev) => [...prev, created])
  }

  const handleDeleteWorkshopTechnician = async (id: string): Promise<void> => {
    await deleteWorkshopTechnicianApi(id, user.token)
    setWorkshopTechnicians((prev) => prev.filter((t) => t.id !== id))
  }

  const handleCreateVehicleSale = async (
    values: VehicleSaleFormValues,
  ): Promise<VehicleSaleItem> => {
    const created = await createVehicleSaleApi(values, user.token)
    setVehicleSales((prev) => [created, ...prev])
    return created
  }

  const handleUpdateVehicleSale = async (
    id: string,
    values: VehicleSaleFormValues,
  ): Promise<VehicleSaleItem> => {
    const updated = await updateVehicleSaleApi(id, values, user.token)
    setVehicleSales((prev) =>
      prev.map((item) => (item.id === id ? updated : item)),
    )
    return updated
  }

  const handleUpdateVehicleSaleStage = async (
    id: string,
    stage: VehicleSaleStage,
  ): Promise<VehicleSaleItem> => {
    const updated = await updateVehicleSaleStageApi(id, stage, user.token)
    setVehicleSales((prev) =>
      prev.map((item) => (item.id === id ? updated : item)),
    )
    return updated
  }

  const handleDeleteVehicleSale = async (id: string): Promise<void> => {
    await deleteVehicleSaleApi(id, user.token)
    setVehicleSales((prev) => prev.filter((item) => item.id !== id))
  }

  const handleAddSparePart = async (
    values: SparePartFormValues,
  ): Promise<SparePartRecord> => {
    const created = await createPartApi(values, user.token)
    setParts((prev) => [created, ...prev])
    return created
  }

  const handleAdjustSparePart = async (
    partId: string,
    values: StockAdjustmentValues,
  ): Promise<void> => {
    const updated = await adjustPartApi(partId, values, user.token)
    setParts((prev) => prev.map((part) => (part.id === partId ? updated : part)))
  }

  const handleCreateStockRequest = async (values: CreateStockRequestValues) => {
    const created = await createStockRequestApi(values, user.token)
    setStockRequests((prev) =>
      prev.some((r) => r.id === created.id) ? prev : [created, ...prev],
    )
  }

  const handleApproveRequest = (requestId: string) => {
    setStockRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: 'Approved',
              incomingStatus: 'Pending Confirmation',
              approvedBy: user.name,
            }
          : r,
      ),
    )
    void approveStockRequestApi(requestId, user.name, user.token).then(
      (updated) => {
        setStockRequests((prev) =>
          prev.map((r) => (r.id === updated.id ? updated : r)),
        )
      },
    )
  }

  const handleRejectRequest = (requestId: string) => {
    setStockRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? { ...r, status: 'Rejected', approvedBy: user.name }
          : r,
      ),
    )
    void rejectStockRequestApi(requestId, user.name, '', user.token).then(
      (updated) => {
        setStockRequests((prev) =>
          prev.map((r) => (r.id === updated.id ? updated : r)),
        )
      },
    )
  }

  const handleConfirmIncomingStock = async (
    requestId: string,
    note?: string,
  ) => {
    const updated = await confirmIncomingStockApi(
      requestId,
      user.name,
      note,
      user.token,
    )
    setStockRequests((prev) =>
      prev.map((r) => (r.id === updated.id ? updated : r)),
    )
  }

  const handleCancelIncomingStock = async (
    requestId: string,
    note?: string,
  ) => {
    const updated = await cancelIncomingStockApi(
      requestId,
      user.name,
      note,
      user.token,
    )
    setStockRequests((prev) =>
      prev.map((r) => (r.id === updated.id ? updated : r)),
    )
  }

  const handleMarkNotificationRead = async (id: string) => {
    const updated = await markNotificationReadApi(id, user.token)
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? updated : item)),
    )
  }

  const handleMarkAllNotificationsRead = async () => {
    await markAllNotificationsReadApi(user.token)
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })))
  }

  const handleDeleteNotification = async (id: string) => {
    await deleteNotificationApi(id, user.token)
    setNotifications((prev) => prev.filter((item) => item.id !== id))
  }

  const handleMarkAttendance = async (values: MarkAttendanceValues) => {
    await markAttendanceApi(values, user.token)
    await refreshAttendance()
  }

  const handleDeleteAttendanceRecord = async (id: string) => {
    await deleteAttendanceRecordApi(id, user.token)
    await refreshAttendance()
  }

  const handleApplyLeave = async (values: CreateLeaveValues) => {
    await createLeaveRequestApi(values, user.token)
    await refreshAttendance()
  }

  const handleApproveLeave = async (id: string) => {
    await approveLeaveRequestApi(id, user.name, '', user.token)
    await refreshAttendance()
  }

  const handleRejectLeave = async (id: string) => {
    await rejectLeaveRequestApi(id, user.name, '', user.token)
    await refreshAttendance()
  }

  const handleConfirmTransfer = async (
    values: StockTransferValues,
  ): Promise<void> => {
    const { transfer, part } = await createTransferApi(values, user.token)
    if (part) {
      setParts((prev) => prev.map((p) => (p.id === part.id ? part : p)))
    }
    if (values.requestId) {
      setStockRequests((prev) =>
        prev.map((r) =>
          r.id === values.requestId
            ? {
                ...r,
                status: 'Transferred',
                incomingStatus: 'Pending Confirmation',
              }
            : r,
        ),
      )
    }
    setStockTransfers((prev) => [transfer, ...prev])
    setPreselectedTransferReq(null)
  }

  const handleUpdateTransferStatus = async (
    transferId: string,
    status: TransferStatus,
  ): Promise<void> => {
    const updated = await updateTransferStatusApi(transferId, status, user.token)
    setStockTransfers((prev) =>
      prev.map((trf) => (trf.id === transferId ? updated : trf)),
    )
  }

  const handleRespondTransfer = async (
    transferId: string,
    decision: 'Accepted' | 'Rejected',
    note?: string,
  ): Promise<void> => {
    const { transfer, part } = await respondTransferApi(
      transferId,
      decision,
      user.name,
      note,
      user.token,
    )
    setStockTransfers((prev) =>
      prev.map((trf) => (trf.id === transfer.id ? transfer : trf)),
    )
    if (part) {
      setParts((prev) => prev.map((p) => (p.id === part.id ? part : p)))
    }
  }

  const handleSaveRole = async (
    values: RoleFormValues,
    existingId?: string,
  ): Promise<void> => {
    if (existingId) {
      const updated = await updateRoleApi(existingId, values, user.token)
      setRoles((prev) =>
        prev.map((role) => (role.id === existingId ? updated : role)),
      )
      return
    }
    const created = await createRoleApi(values, user.token)
    setRoles((prev) => [...prev, created])
  }

  const handleDeleteRole = async (roleId: string): Promise<void> => {
    await deleteRoleApi(roleId, user.token)
    setRoles((prev) => prev.filter((r) => r.id !== roleId || r.isDefault))
  }

  const handleCreateCustomer = async (
    values: CustomerFormValues,
  ): Promise<CustomerRecord> => {
    const created = await createCustomerApi(values, user.token)
    setCustomers((prev) => [created, ...prev])
    return created
  }

  const handleUpdateCustomer = async (
    id: string,
    values: CustomerFormValues,
  ): Promise<CustomerRecord> => {
    const updated = await updateCustomerApi(id, values, user.token)
    setCustomers((prev) => prev.map((c) => (c.id === id ? updated : c)))
    return updated
  }

  const handleUpdateLeadStatus = async (
    id: string,
    leadStatus: LeadStatus,
  ): Promise<void> => {
    const updated = await updateCustomerLeadStatusApi(id, leadStatus, user.token)
    setCustomers((prev) => prev.map((c) => (c.id === id ? updated : c)))
  }

  const handleCreateVehicle = async (
    payload: Omit<VehicleRecord, 'id'>,
  ): Promise<VehicleRecord> => {
    const created = await createVehicleApi(payload, user.token)
    setVehicles((prev) => [created, ...prev])
    return created
  }

  const handleUpdateVehicle = async (
    id: string,
    updates: Partial<VehicleRecord>,
  ): Promise<VehicleRecord> => {
    const updated = await updateVehicleApi(id, updates, user.token)
    setVehicles((prev) => prev.map((v) => (v.id === id ? updated : v)))
    return updated
  }

  const handleSaveInvoice = async (
    record: InvoiceRecord,
  ): Promise<InvoiceRecord> => {
    const saved = await saveInvoiceApi(record, user.token)
    setInvoices((prev) => {
      const exists = prev.some((inv) => inv.id === saved.id)
      if (exists) {
        return prev.map((inv) => (inv.id === saved.id ? saved : inv))
      }
      return [saved, ...prev]
    })
    return saved
  }

  const handleSaveSettings = async (next: OfficeSettings): Promise<void> => {
    const saved = await updateSettingsApi(next, user.token)
    setOfficeSettings(saved)
  }

  const handleBookAppointment = async (
    values: CreateAppointmentValues,
  ): Promise<void> => {
    const created = await createAppointmentApi(values, user.token)
    setAppointments((prev) =>
      prev.some((a) => a.id === created.id) ? prev : [created, ...prev],
    )
  }

  const handleUpdateAppointmentStatus = async (
    id: string,
    status: AppointmentStatus,
  ): Promise<void> => {
    const { appointment, updatedCustomer } = await updateAppointmentStatusApi(
      id,
      status,
      user.token,
    )
    setAppointments((prev) =>
      prev.map((a) => (a.id === appointment.id ? appointment : a)),
    )
    if (updatedCustomer) {
      setCustomers((prev) =>
        prev.map((c) => (c.id === updatedCustomer.id ? updatedCustomer : c)),
      )
    }
  }

  const handleDeleteAppointment = async (id: string): Promise<void> => {
    await deleteAppointmentApi(id, user.token)
    setAppointments((prev) => prev.filter((a) => a.id !== id))
  }

  const handleSaveUser = async (
    values: ErpUserFormValues,
    existingId?: string,
  ): Promise<ErpUserRecord> => {
    if (existingId) {
      const updated = await updateUserApi(existingId, values, user.token)
      setErpUsers((prev) =>
        prev.map((u) => (u.id === existingId ? updated : u)),
      )
      return updated
    }

    const created = await createUserApi(values, user.token)
    setErpUsers((prev) => [created, ...prev])
    return created
  }

  const handleDeleteUser = async (id: string): Promise<void> => {
    await deleteUserApi(id, user.token)
    setErpUsers((prev) => prev.filter((u) => u.id !== id))
  }

  return (
    <SidebarProvider>
      <AppSidebar
        navGroups={visibleNavGroups}
        activeItemId={activeNavId}
        onSelectItem={(id) => {
          navigateToModule(id)
          setActionNotice(null)
          if (id !== 'stock-transfer') {
            setPreselectedTransferReq(null)
          }
        }}
        user={user}
        brandName={officeSettings.organizationName}
        brandTagline={officeSettings.tagline}
        logoUrl={officeSettings.logoUrl}
        profileImageUrl={officeSettings.profileImageUrl}
        notificationCount={notificationCount}
        onSignOut={() => setSignOutConfirmOpen(true)}
        isSigningOut={isSigningOut}
      />

      <SidebarInset>
        <DashboardHeader
          userName={user.name}
          profileImageUrl={officeSettings.profileImageUrl}
          notificationCount={notificationCount}
          notifications={notifications}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenNotifications={() => navigateToModule('notifications')}
          onSelectNotification={(item) => {
            if (!item.isRead) {
              void handleMarkNotificationRead(item.id)
            }
            navigateToModule('notifications')
          }}
        />

        <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 p-4 sm:p-6">
          {activeNavId === 'crm' ? (
            <CrmCustomersPage
              globalSearchQuery={searchQuery}
              customers={customers}
              appointments={appointments}
              availableBranches={availableBranches}
              operatorName={user.name}
              onCreateCustomer={handleCreateCustomer}
              onUpdateCustomer={handleUpdateCustomer}
              onUpdateLeadStatus={handleUpdateLeadStatus}
              onBookAppointment={handleBookAppointment}
              onFilterCustomers={filterCustomers}
            />
          ) : activeNavId === 'appointments' ? (
            <AppointmentsPage
              appointments={appointments}
              isLoading={appointmentsLoading}
              loadError={appointmentsError}
              availableBranches={availableBranches}
              operatorName={user.name}
              globalSearchQuery={searchQuery}
              onRefresh={refreshAppointments}
              onFilterAppointments={filterAppointments}
              onBookAppointment={handleBookAppointment}
              onStatusChange={handleUpdateAppointmentStatus}
              onDeleteAppointment={handleDeleteAppointment}
            />
          ) : activeNavId === 'customers' ? (
            <CustomersDirectoryPage
              crmLeads={customers}
              vehicles={vehicles}
              vehicleSales={vehicleSales}
              invoices={invoices}
              globalSearchQuery={searchQuery}
              onFilterDirectory={filterCustomerDirectory}
              onCreateCustomer={handleCreateCustomer}
            />
          ) : activeNavId === 'users' ? (
            <UsersManagementPage
              users={erpUsers}
              roles={roles}
              branchSuggestions={availableBranches}
              currentUserId={user.id}
              isLoading={erpUsersLoading}
              loadError={erpUsersError}
              globalSearchQuery={searchQuery}
              onRefresh={refreshErpUsers}
              onFilterUsers={filterUsers}
              onSaveUser={handleSaveUser}
              onDeleteUser={handleDeleteUser}
            />
          ) : activeNavId === 'roles' ? (
            <RoleManagementPage
              roles={roles}
              globalSearchQuery={searchQuery}
              onFilterRoles={filterRoles}
              onSaveRole={handleSaveRole}
              onDeleteRole={handleDeleteRole}
            />
          ) : activeNavId === 'vehicles' ? (
            <VehicleManagementPage
              globalSearchQuery={searchQuery}
              vehicles={vehicles}
              onFilterVehicles={filterVehicles}
              canTrackService={
                isSuperAdminRole ||
                user.role.trim().toLowerCase().includes('service manager')
              }
              onCreateVehicle={handleCreateVehicle}
              onUpdateVehicle={handleUpdateVehicle}
            />
          ) : activeNavId === 'job-cards' ? (
            <JobCardsPage
              jobCards={jobCards}
              isLoading={jobCardsLoading}
              loadError={jobCardsError}
              customers={customers}
              vehicles={vehicles}
              parts={parts}
              erpUsers={erpUsers}
              workshopBays={workshopBays}
              workshopTechnicians={workshopTechnicians}
              availableBranches={availableBranches}
              defaultAdvisorName={user.name}
              defaultAdvisorRole={user.role}
              authToken={user.token}
              globalSearchQuery={searchQuery}
              onRefresh={refreshJobCards}
              onFilterJobCards={filterJobCards}
              onCreateJobCard={handleCreateJobCard}
              onUpdateJobCard={handleUpdateJobCard}
              onUpdateStatus={handleUpdateJobCardStatus}
              onDeleteJobCard={handleDeleteJobCard}
              onOpenWorkshopSetup={() => navigateToModule('settings')}
            />
          ) : activeNavId === 'vehicle-sales' ? (
            <VehicleSalesPage
              sales={vehicleSales}
              isLoading={vehicleSalesLoading}
              loadError={vehicleSalesError}
              customers={customers}
              erpUsers={erpUsers}
              availableBranches={availableBranches}
              defaultExecutiveName={user.name}
              authToken={user.token}
              globalSearchQuery={searchQuery}
              onRefresh={refreshVehicleSales}
              onFilterSales={filterVehicleSales}
              onCreateSale={handleCreateVehicleSale}
              onUpdateSale={handleUpdateVehicleSale}
              onUpdateStage={handleUpdateVehicleSaleStage}
              onDeleteSale={handleDeleteVehicleSale}
            />
          ) : activeNavId === 'invoices' ? (
            <InvoicesBillingPage
              customers={customers}
              vehicles={vehicles}
              vehicleSales={vehicleSales}
              jobCards={jobCards}
              officeSettings={officeSettings}
              invoices={invoices}
              onSaveInvoice={(record) => handleSaveInvoice(record)}
              availableBranches={availableBranches}
              globalSearchQuery={searchQuery}
              onFilterInvoices={filterInvoices}
            />
          ) : activeNavId === 'inventory' ? (
            <SparePartsInventoryPage
              parts={parts}
              requests={stockRequests}
              isSuperAdmin={isSuperAdminRole}
              operatorName={user.name}
              availableBranches={availableBranches}
              globalSearchQuery={searchQuery}
              onFilterParts={filterParts}
              onFilterStockRequests={filterStockRequests}
              onAddPart={handleAddSparePart}
              onAdjustPart={handleAdjustSparePart}
              onCreateRequest={handleCreateStockRequest}
              onApproveRequest={handleApproveRequest}
              onRejectRequest={handleRejectRequest}
              onNavigateToTransfer={(req) => {
                setPreselectedTransferReq(req ?? null)
                navigateToModule('stock-transfer')
              }}
            />
          ) : activeNavId === 'stock-transfer' ? (
            <StockTransferPage
              parts={parts}
              requests={stockRequests}
              transfers={stockTransfers}
              inventoryManagers={inventoryManagers}
              inventoryManagerUsers={inventoryManagerUsers}
              availableBranches={availableBranches}
              preselectedRequest={preselectedTransferReq}
              globalSearchQuery={searchQuery}
              onFilterTransfers={filterTransfers}
              onFilterRequests={filterStockRequests}
              onConfirmTransfer={handleConfirmTransfer}
              onUpdateTransferStatus={handleUpdateTransferStatus}
              onApproveRequest={isSuperAdminRole ? handleApproveRequest : undefined}
              onRejectRequest={isSuperAdminRole ? handleRejectRequest : undefined}
              onBackToInventory={() => {
                setPreselectedTransferReq(null)
                navigateToModule('inventory')
              }}
            />
          ) : activeNavId === 'incoming-stock' && canAccessIncomingStock ? (
            <IncomingStockPage
              requests={stockRequests}
              transfers={stockTransfers}
              operatorName={user.name}
              currentUserEmail={user.email}
              isLoading={stockRequestsLoading}
              loadError={stockRequestsError}
              globalSearchQuery={searchQuery}
              onFilterIncoming={filterStockRequests}
              onRefresh={async () => {
                await Promise.all([
                  refreshStockRequests(),
                  fetchTransfersApi(user.token).then(setStockTransfers),
                ])
              }}
              onConfirmIncoming={handleConfirmIncomingStock}
              onCancelIncoming={handleCancelIncomingStock}
              onRespondTransfer={handleRespondTransfer}
            />
          ) : activeNavId === 'attendance' ? (
            <AttendancePage
              currentUser={{
                name: user.name,
                email: user.email,
                role: user.role,
                branch: user.branch,
              }}
              records={attendanceRecords}
              leaves={leaveRequests}
              userSummaries={attendanceSummaries}
              erpUsers={erpUsers}
              workshopTechnicians={workshopTechnicians}
              availableBranches={availableBranches}
              selectedMonth={attendanceMonth}
              isLoading={attendanceLoading}
              loadError={attendanceError}
              globalSearchQuery={searchQuery}
              onFilterAttendance={filterAttendance}
              onMonthChange={(nextMonth) => setAttendanceMonth(nextMonth)}
              onRefresh={() => refreshAttendance()}
              onMarkAttendance={handleMarkAttendance}
              onDeleteRecord={handleDeleteAttendanceRecord}
              onApplyLeave={handleApplyLeave}
              onApproveLeave={handleApproveLeave}
              onRejectLeave={handleRejectLeave}
            />
          ) : activeNavId === 'notifications' ? (
            <NotificationsPage
              notifications={notifications}
              isLoading={notificationsLoading}
              loadError={notificationsError}
              socketConnected={socketConnected}
              globalSearchQuery={searchQuery}
              onRefresh={refreshNotifications}
              onFilterNotifications={filterNotifications}
              onMarkRead={handleMarkNotificationRead}
              onMarkAllRead={handleMarkAllNotificationsRead}
              onDelete={handleDeleteNotification}
              onNavigateModule={(navId) => navigateToModule(navId)}
            />
          ) : activeNavId === 'settings' ? (
            <SettingsPage
              settings={officeSettings}
              operatorName={user.name}
              onSaveSettings={handleSaveSettings}
              workshopBays={workshopBays}
              workshopTechnicians={workshopTechnicians}
              availableBranches={availableBranches}
              workshopLoading={workshopLoading}
              workshopError={workshopError}
              onSaveBay={handleSaveWorkshopBay}
              onDeleteBay={handleDeleteWorkshopBay}
              onSaveTechnician={handleSaveWorkshopTechnician}
              onDeleteTechnician={handleDeleteWorkshopTechnician}
            />
          ) : (
            <>
              <div className="flex flex-col gap-3.5">
                <div>
                  <h1 className="text-xl font-semibold tracking-tight text-foreground">
                    Executive Operations Dashboard
                  </h1>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    Workshop throughput, revenue, and branch inventory for{' '}
                    {activeBranchLabel}
                    {activeRangeSummary ? ` (${activeRangeSummary})` : ''}.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {PRESET_RANGES.map((range) => {
                    const isSelected = timeRange === range.key
                    return (
                      <Button
                        key={range.key}
                        type="button"
                        size="sm"
                        variant={isSelected ? 'default' : 'outline'}
                        onClick={() => setTimeRange(range.key)}
                        className={
                          isSelected
                            ? 'bg-[#175441] text-white hover:bg-[#114233]'
                            : 'bg-card text-muted-foreground hover:text-foreground'
                        }
                      >
                        {range.label}
                      </Button>
                    )
                  })}

                  <DateRangePicker
                    value={customDateRange}
                    onChange={setCustomDateRange}
                    isActive={timeRange === 'custom'}
                    onActivate={() => setTimeRange('custom')}
                    placeholder="Custom Range"
                  />

                  <Button
                    type="button"
                    size="sm"
                    onClick={() => navigateToModule('job-cards')}
                    className="bg-[#175441] font-medium text-white hover:bg-[#114233]"
                  >
                    <Plus className="size-4" aria-hidden="true" />
                    New Job Card
                  </Button>
                </div>
              </div>

              {actionNotice && (
                <div
                  role="status"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2
                      className="size-4 text-emerald-700"
                      aria-hidden="true"
                    />
                    <span>{actionNotice}</span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setActionNotice(null)}
                    className="h-7 px-2 text-xs text-emerald-800"
                  >
                    Dismiss
                  </Button>
                </div>
              )}

              <section
                aria-label="Key performance indicators"
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
              >
                {kpiStats.map((stat) => (
                  <StatCard key={stat.id} stat={stat} />
                ))}
              </section>

              <section
                aria-label="Revenue and expense analytics"
                className="grid grid-cols-1 gap-5 xl:grid-cols-[1.35fr_1fr]"
              >
                <MonthlyRevenueChartCard data={monthlyRevenueSeries} />
                <SalesVsExpensesChartCard data={salesExpensesSeries} />
              </section>

              <section
                aria-label="Job cards and today's appointments"
                className="grid grid-cols-1 gap-5 xl:grid-cols-[1.35fr_1fr]"
              >
                <RecentJobCardsCard
                  records={recentJobCards}
                  searchQuery={searchQuery}
                  onViewAll={() => navigateToModule('job-cards')}
                />
                <TodaysAppointmentsCard
                  appointments={todaysAppointments}
                  onOpenSchedule={() => navigateToModule('appointments')}
                />
              </section>

              <section
                aria-label="Invoices and low stock alerts"
                className="grid grid-cols-1 gap-5 lg:grid-cols-2"
              >
                <RecentInvoicesCard
                  invoices={recentInvoices}
                  onOpenBilling={() => navigateToModule('invoices')}
                />
                <LowStockAlertsCard
                  items={lowStockAlerts}
                  onReorderAll={() => navigateToModule('inventory')}
                />
              </section>
            </>
          )}
        </div>

        <footer className="border-t border-border bg-card px-6 py-3.5 text-center text-xs text-muted-foreground sm:text-left">
          &copy; {new Date().getFullYear()} {officeSettings.organizationName}. All rights reserved.
        </footer>
      </SidebarInset>

      <ConfirmDialog
        open={signOutConfirmOpen}
        onOpenChange={setSignOutConfirmOpen}
        title="Sign out of AutoPulse ERP?"
        description="Are you sure you want to end your current session? You will need to sign in again to continue."
        confirmLabel="Sign Out"
        cancelLabel="Stay Signed In"
        variant="destructive"
        icon="logout"
        isConfirming={isSigningOut}
        onConfirm={onSignOut}
      />
    </SidebarProvider>
  )
}
