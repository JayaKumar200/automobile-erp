import { useCallback, useEffect, useMemo, useState } from 'react'
import { format } from 'date-fns'
import { CheckCircle2, Plus } from 'lucide-react'
import type { DateRange } from 'react-day-picker'
import type { AuthenticatedUser } from '@/components/LoginPage'
import { CrmCustomersPage } from '@/components/crm/CrmCustomersPage'
import { AppSidebar } from '@/components/dashboard/AppSidebar'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { LowStockAlertsCard } from '@/components/dashboard/LowStockAlertsCard'
import { MonthlyRevenueChartCard } from '@/components/dashboard/MonthlyRevenueChartCard'
import { RecentInvoicesCard } from '@/components/dashboard/RecentInvoicesCard'
import { RecentJobCardsCard } from '@/components/dashboard/RecentJobCardsCard'
import { SalesVsExpensesChartCard } from '@/components/dashboard/SalesVsExpensesChartCard'
import { StatCard } from '@/components/dashboard/StatCard'
import { TodaysAppointmentsCard } from '@/components/dashboard/TodaysAppointmentsCard'
import { SparePartsInventoryPage } from '@/components/inventory/SparePartsInventoryPage'
import { StockTransferPage } from '@/components/inventory/StockTransferPage'
import { InvoicesBillingPage } from '@/components/invoices/InvoicesBillingPage'
import { JobCardsPage } from '@/components/job-cards/JobCardsPage'
import { RoleManagementPage } from '@/components/roles/RoleManagementPage'
import { SettingsPage } from '@/components/settings/SettingsPage'
import { UsersManagementPage } from '@/components/users/UsersManagementPage'
import { VehicleManagementPage } from '@/components/vehicles/VehicleManagementPage'
import { Button } from '@/components/ui/button'
import { DateRangePicker } from '@/components/ui/date-range-picker'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { INITIAL_CUSTOMERS } from '@/data/crm-customers-data'
import { DEFAULT_SIDEBAR_NAV_GROUPS } from '@/data/dashboard-data'
import { INITIAL_INVOICES } from '@/data/invoices-data'
import { INITIAL_OFFICE_SETTINGS } from '@/data/settings-data'
import {
  INITIAL_SPARE_PARTS,
  INITIAL_STOCK_REQUESTS,
  INITIAL_STOCK_TRANSFERS,
} from '@/data/spare-parts-data'
import { DEFAULT_ROLES, INITIAL_ERP_USERS } from '@/data/users-data'
import { INITIAL_VEHICLES } from '@/data/vehicles-data'
import {
  computeDashboardKpis,
  computeMonthlyRevenueSeries,
  computeSalesExpensesSeries,
  deriveLowStockAlerts,
  deriveRecentInvoices,
  deriveRecentJobCards,
  deriveTodaysAppointments,
} from '@/lib/dashboard-analytics'
import { formatDateTime, formatShortDate } from '@/lib/date-utils'
import {
  ERP_STORAGE_KEYS,
  loadStoredList,
  loadStoredObject,
  saveStoredList,
  saveStoredObject,
} from '@/lib/erp-storage'
import {
  createJobCardApi,
  deleteJobCardApi,
  fetchJobCardsApi,
  updateJobCardApi,
  updateJobCardStatusApi,
} from '@/lib/job-cards-api'
import type { CustomerRecord } from '@/types/crm'
import type { NavGroup, TimeRangeKey } from '@/types/dashboard'
import type { InvoiceRecord } from '@/types/invoices'
import type {
  JobCardFormValues,
  JobCardItem,
  JobCardWorkflowStatus,
} from '@/types/job-cards'
import type { OfficeSettings } from '@/types/settings'
import type {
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

interface DashboardPageProps {
  user: AuthenticatedUser
  onSignOut: () => void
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
  const [activeNavId, setActiveNavId] = useState('dashboard')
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

  // Dynamic persistent ERP state
  const [customers, setCustomers] = useState<CustomerRecord[]>(() =>
    loadStoredList(ERP_STORAGE_KEYS.customers, INITIAL_CUSTOMERS),
  )
  const [vehicles, setVehicles] = useState<VehicleRecord[]>(() =>
    loadStoredList(ERP_STORAGE_KEYS.vehicles, INITIAL_VEHICLES),
  )
  const [parts, setParts] = useState<SparePartRecord[]>(() =>
    loadStoredList(ERP_STORAGE_KEYS.parts, INITIAL_SPARE_PARTS),
  )
  const [stockRequests, setStockRequests] = useState<StockRequestRecord[]>(() =>
    loadStoredList(ERP_STORAGE_KEYS.stockRequests, INITIAL_STOCK_REQUESTS),
  )
  const [stockTransfers, setStockTransfers] = useState<StockTransferRecord[]>(() =>
    loadStoredList(ERP_STORAGE_KEYS.stockTransfers, INITIAL_STOCK_TRANSFERS),
  )
  const [invoices, setInvoices] = useState<InvoiceRecord[]>(() =>
    loadStoredList(ERP_STORAGE_KEYS.invoices, INITIAL_INVOICES),
  )
  const [roles, setRoles] = useState<RoleRecord[]>(() =>
    loadStoredList(ERP_STORAGE_KEYS.roles, DEFAULT_ROLES),
  )
  const [erpUsers, setErpUsers] = useState<ErpUserRecord[]>(() =>
    loadStoredList(ERP_STORAGE_KEYS.users, INITIAL_ERP_USERS),
  )
  const [officeSettings, setOfficeSettings] = useState<OfficeSettings>(() =>
    loadStoredObject(ERP_STORAGE_KEYS.settings, INITIAL_OFFICE_SETTINGS),
  )
  const [jobCards, setJobCards] = useState<JobCardItem[]>([])
  const [jobCardsLoading, setJobCardsLoading] = useState(true)
  const [jobCardsError, setJobCardsError] = useState<string | null>(null)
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

    return () => {
      cancelled = true
    }
  }, [user.token])

  useEffect(() => {
    saveStoredList(ERP_STORAGE_KEYS.customers, customers)
  }, [customers])
  useEffect(() => {
    saveStoredList(ERP_STORAGE_KEYS.vehicles, vehicles)
  }, [vehicles])
  useEffect(() => {
    saveStoredList(ERP_STORAGE_KEYS.parts, parts)
  }, [parts])
  useEffect(() => {
    saveStoredList(ERP_STORAGE_KEYS.stockRequests, stockRequests)
  }, [stockRequests])
  useEffect(() => {
    saveStoredList(ERP_STORAGE_KEYS.stockTransfers, stockTransfers)
  }, [stockTransfers])
  useEffect(() => {
    saveStoredList(ERP_STORAGE_KEYS.invoices, invoices)
  }, [invoices])
  useEffect(() => {
    saveStoredList(ERP_STORAGE_KEYS.roles, roles)
  }, [roles])
  useEffect(() => {
    saveStoredList(ERP_STORAGE_KEYS.users, erpUsers)
  }, [erpUsers])
  useEffect(() => {
    saveStoredObject(ERP_STORAGE_KEYS.settings, officeSettings)
  }, [officeSettings])

  // Dynamic derived lists & analytics
  const availableBranches = useMemo(() => {
    const set = new Set<string>(
      [
        officeSettings.officeName,
        user.branch,
        ...erpUsers.map((u) => u.branch),
        ...invoices.map((inv) => inv.branchName),
        ...jobCards.map((jc) => jc.branchName),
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
    stockTransfers,
  ])

  const inventoryManagers = useMemo(() => {
    const managers = erpUsers
      .filter((u) => u.role === 'Inventory Manager' && u.status === 'Active')
      .map((u) => u.name)
    return Array.from(new Set(managers))
  }, [erpUsers])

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
    () => deriveTodaysAppointments(vehicles, stockRequests),
    [vehicles, stockRequests],
  )
  const recentInvoices = useMemo(() => deriveRecentInvoices(invoices), [invoices])
  const lowStockAlerts = useMemo(() => deriveLowStockAlerts(parts), [parts])

  const notificationCount = useMemo(() => {
    const pendingRequests = stockRequests.filter(
      (r) => r.status === 'Pending',
    ).length
    const unpaidInvoices = invoices.filter(
      (inv) =>
        inv.paymentStatus !== 'Draft' && inv.totalAmount - inv.paidAmount > 0,
    ).length
    return lowStockAlerts.length + pendingRequests + unpaidInvoices
  }, [lowStockAlerts.length, stockRequests, invoices])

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

  const handleAddSparePart = (values: SparePartFormValues): SparePartRecord => {
    const nextNum =
      parts.reduce((max, p) => {
        const n = Number(p.id.replace(/\D/g, ''))
        return Number.isNaN(n) ? max : Math.max(max, n)
      }, 500) + 1
    const newPart: SparePartRecord = {
      id: `PRT-${nextNum}`,
      name: values.name,
      sku: values.sku,
      barcode: values.barcode,
      category: values.category,
      brand: values.brand,
      binLocation: values.binLocation,
      availableCount: Number(values.availableCount),
      minCount: Number(values.minCount),
      maxCount: Number(values.maxCount),
      purchasingPrice: Number(values.purchasingPrice),
      sellingPrice: Number(values.sellingPrice),
      lastUpdated: formatShortDate(),
    }
    setParts((prev) => [newPart, ...prev])
    return newPart
  }

  const handleAdjustSparePart = (
    partId: string,
    values: StockAdjustmentValues,
  ) => {
    const qty = Number(values.quantity) || 0
    setParts((prev) =>
      prev.map((part) => {
        if (part.id !== partId) return part
        const nextCount =
          values.mode === 'add'
            ? part.availableCount + qty
            : Math.max(0, part.availableCount - qty)
        return {
          ...part,
          availableCount: nextCount,
          minCount: Number(values.minCount),
          maxCount: Number(values.maxCount),
          purchasingPrice: Number(values.purchasingPrice),
          sellingPrice: Number(values.sellingPrice),
          lastUpdated: formatShortDate(),
        }
      }),
    )
  }

  const handleApproveRequest = (requestId: string) => {
    setStockRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status: 'Approved' } : r)),
    )
  }

  const handleRejectRequest = (requestId: string) => {
    setStockRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status: 'Rejected' } : r)),
    )
  }

  const handleConfirmTransfer = (values: StockTransferValues) => {
    const qty = Number(values.quantity) || 0
    const part = parts.find((p) => p.id === values.partId)

    setParts((prev) =>
      prev.map((p) =>
        p.id === values.partId
          ? {
              ...p,
              availableCount: Math.max(0, p.availableCount - qty),
              lastUpdated: formatShortDate(),
            }
          : p,
      ),
    )

    if (values.requestId) {
      setStockRequests((prev) =>
        prev.map((r) =>
          r.id === values.requestId ? { ...r, status: 'Transferred' } : r,
        ),
      )
    }

    const nextNum =
      stockTransfers.reduce((max, item) => {
        const n = Number(item.id.replace(/\D/g, ''))
        return Number.isNaN(n) ? max : Math.max(max, n)
      }, 200) + 1

    const newTransfer: StockTransferRecord = {
      id: `TRF-${nextNum}`,
      transferredAt: formatDateTime(),
      partId: values.partId,
      partName: part?.name ?? 'Spare Part',
      barcode: part?.barcode ?? '',
      quantity: qty,
      targetManager: values.targetManager,
      targetBranch: values.targetBranch,
      requestId: values.requestId || undefined,
      note: values.note || 'Stock transfer dispatch',
      status: 'Dispatched',
    }
    setStockTransfers((prev) => [newTransfer, ...prev])
    setPreselectedTransferReq(null)
  }

  const handleUpdateTransferStatus = (
    transferId: string,
    status: TransferStatus,
  ) => {
    setStockTransfers((prev) =>
      prev.map((trf) => (trf.id === transferId ? { ...trf, status } : trf)),
    )
  }

  const handleSaveRole = (values: RoleFormValues, existingId?: string) => {
    if (existingId) {
      setRoles((prev) =>
        prev.map((role) =>
          role.id === existingId && !role.isDefault
            ? {
                ...role,
                name: values.name,
                description: values.description,
                modules: values.modules,
              }
            : role,
        ),
      )
      return
    }

    const nextNum =
      roles.reduce((max, r) => {
        const n = Number(r.id.replace(/\D/g, ''))
        return Number.isNaN(n) ? max : Math.max(max, n)
      }, 0) + 1
    const newRole: RoleRecord = {
      id: `ROL-${String(nextNum).padStart(2, '0')}`,
      name: values.name,
      description: values.description,
      isDefault: false,
      modules: values.modules,
      createdAt: formatShortDate(),
    }
    setRoles((prev) => [...prev, newRole])
  }

  const handleDeleteRole = (roleId: string) => {
    setRoles((prev) => prev.filter((r) => r.id !== roleId || r.isDefault))
  }

  const handleSaveUser = (
    values: ErpUserFormValues,
    existingId?: string,
  ): ErpUserRecord => {
    if (existingId) {
      let updatedUser: ErpUserRecord | undefined
      setErpUsers((prev) =>
        prev.map((u) => {
          if (u.id !== existingId) return u
          updatedUser = {
            ...u,
            name: values.name,
            email: values.email,
            mobile: values.mobile,
            role: values.role,
            branch: values.branch,
            status: values.status,
            allowedModules: values.allowedModules,
          }
          return updatedUser
        }),
      )
      return (
        updatedUser ?? {
          id: existingId,
          name: values.name,
          email: values.email,
          mobile: values.mobile,
          role: values.role,
          branch: values.branch,
          status: values.status,
          allowedModules: values.allowedModules,
          createdAt: formatShortDate(),
        }
      )
    }

    const nextNum =
      erpUsers.reduce((max, u) => {
        const n = Number(u.id.replace(/\D/g, ''))
        return Number.isNaN(n) ? max : Math.max(max, n)
      }, 100) + 1
    const newUser: ErpUserRecord = {
      id: `USR-${nextNum}`,
      name: values.name,
      email: values.email,
      mobile: values.mobile,
      role: values.role,
      branch: values.branch,
      status: values.status,
      allowedModules: values.allowedModules,
      createdAt: formatShortDate(),
    }
    setErpUsers((prev) => [newUser, ...prev])
    return newUser
  }

  return (
    <SidebarProvider>
      <AppSidebar
        navGroups={navGroups}
        activeItemId={activeNavId}
        onSelectItem={(id) => {
          setActiveNavId(id)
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
        onSignOut={onSignOut}
        isSigningOut={isSigningOut}
      />

      <SidebarInset>
        <DashboardHeader
          userName={user.name}
          profileImageUrl={officeSettings.profileImageUrl}
          notificationCount={notificationCount}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 p-4 sm:p-6">
          {activeNavId === 'crm' ? (
            <CrmCustomersPage
              globalSearchQuery={searchQuery}
              customers={customers}
              onCustomersChange={setCustomers}
            />
          ) : activeNavId === 'users' ? (
            <UsersManagementPage
              users={erpUsers}
              roles={roles}
              branchSuggestions={availableBranches}
              globalSearchQuery={searchQuery}
              onSaveUser={handleSaveUser}
            />
          ) : activeNavId === 'roles' ? (
            <RoleManagementPage
              roles={roles}
              globalSearchQuery={searchQuery}
              onSaveRole={handleSaveRole}
              onDeleteRole={handleDeleteRole}
            />
          ) : activeNavId === 'vehicles' ? (
            <VehicleManagementPage
              globalSearchQuery={searchQuery}
              vehicles={vehicles}
              onVehiclesChange={setVehicles}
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
              availableBranches={availableBranches}
              defaultAdvisorName={user.name}
              authToken={user.token}
              globalSearchQuery={searchQuery}
              onRefresh={refreshJobCards}
              onCreateJobCard={handleCreateJobCard}
              onUpdateJobCard={handleUpdateJobCard}
              onUpdateStatus={handleUpdateJobCardStatus}
              onDeleteJobCard={handleDeleteJobCard}
            />
          ) : activeNavId === 'invoices' ? (
            <InvoicesBillingPage
              customers={customers}
              vehicles={vehicles}
              officeSettings={officeSettings}
              invoices={invoices}
              onInvoicesChange={setInvoices}
              availableBranches={availableBranches}
              globalSearchQuery={searchQuery}
            />
          ) : activeNavId === 'inventory' ? (
            <SparePartsInventoryPage
              parts={parts}
              requests={stockRequests}
              globalSearchQuery={searchQuery}
              onAddPart={handleAddSparePart}
              onAdjustPart={handleAdjustSparePart}
              onApproveRequest={handleApproveRequest}
              onRejectRequest={handleRejectRequest}
              onNavigateToTransfer={(req) => {
                setPreselectedTransferReq(req ?? null)
                setActiveNavId('stock-transfer')
              }}
            />
          ) : activeNavId === 'stock-transfer' ? (
            <StockTransferPage
              parts={parts}
              requests={stockRequests}
              transfers={stockTransfers}
              inventoryManagers={inventoryManagers}
              availableBranches={availableBranches}
              preselectedRequest={preselectedTransferReq}
              globalSearchQuery={searchQuery}
              onConfirmTransfer={handleConfirmTransfer}
              onUpdateTransferStatus={handleUpdateTransferStatus}
              onBackToInventory={() => {
                setPreselectedTransferReq(null)
                setActiveNavId('inventory')
              }}
            />
          ) : activeNavId === 'settings' ? (
            <SettingsPage
              settings={officeSettings}
              operatorName={user.name}
              onSaveSettings={setOfficeSettings}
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
                    onClick={() => setActiveNavId('job-cards')}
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
                  onViewAll={() => setActiveNavId('job-cards')}
                />
                <TodaysAppointmentsCard
                  appointments={todaysAppointments}
                  onOpenSchedule={() => setActiveNavId('vehicles')}
                />
              </section>

              <section
                aria-label="Invoices and low stock alerts"
                className="grid grid-cols-1 gap-5 lg:grid-cols-2"
              >
                <RecentInvoicesCard
                  invoices={recentInvoices}
                  onOpenBilling={() => setActiveNavId('invoices')}
                />
                <LowStockAlertsCard
                  items={lowStockAlerts}
                  onReorderAll={() => setActiveNavId('inventory')}
                />
              </section>
            </>
          )}
        </div>

        <footer className="border-t border-border bg-card px-6 py-3.5 text-center text-xs text-muted-foreground sm:text-left">
          &copy; {new Date().getFullYear()} {officeSettings.organizationName}. All rights reserved.
        </footer>
      </SidebarInset>
    </SidebarProvider>
  )
}
