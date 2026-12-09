import { useState } from 'react'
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
import { RoleManagementPage } from '@/components/roles/RoleManagementPage'
import { SettingsPage } from '@/components/settings/SettingsPage'
import { UsersManagementPage } from '@/components/users/UsersManagementPage'
import { VehicleManagementPage } from '@/components/vehicles/VehicleManagementPage'
import { Button } from '@/components/ui/button'
import { DateRangePicker } from '@/components/ui/date-range-picker'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import {
  BRANCH_OPTIONS,
  DEFAULT_SIDEBAR_NAV_GROUPS,
  KPI_STATS_BY_RANGE,
  LOW_STOCK_ALERTS,
  MONTHLY_REVENUE_DATA,
  RECENT_INVOICES,
  RECENT_JOB_CARDS,
  SALES_EXPENSES_DATA,
  TODAYS_APPOINTMENTS,
} from '@/data/dashboard-data'
import { INITIAL_CUSTOMERS } from '@/data/crm-customers-data'
import {
  INITIAL_SPARE_PARTS,
  INITIAL_STOCK_REQUESTS,
  INITIAL_STOCK_TRANSFERS,
} from '@/data/spare-parts-data'
import { INITIAL_OFFICE_SETTINGS } from '@/data/settings-data'
import { DEFAULT_ROLES, INITIAL_ERP_USERS } from '@/data/users-data'
import { INITIAL_VEHICLES } from '@/data/vehicles-data'
import type { CustomerRecord } from '@/types/crm'
import type { NavGroup, TimeRangeKey } from '@/types/dashboard'
import type { OfficeSettings } from '@/types/settings'
import type { VehicleRecord } from '@/types/vehicles'
import type {
  ErpUserFormValues,
  ErpUserRecord,
  RoleFormValues,
  RoleRecord,
} from '@/types/users'
import type {
  SparePartFormValues,
  SparePartRecord,
  StockAdjustmentValues,
  StockRequestRecord,
  StockTransferRecord,
  StockTransferValues,
  TransferStatus,
} from '@/types/spare-parts'

interface DashboardPageProps {
  user: AuthenticatedUser
  onSignOut: () => void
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
  navGroups = DEFAULT_SIDEBAR_NAV_GROUPS,
}: DashboardPageProps) {
  const [activeNavId, setActiveNavId] = useState('dashboard')
  const [selectedBranch] = useState<string>(BRANCH_OPTIONS[0])
  const [timeRange, setTimeRange] = useState<TimeRangeKey>('month')
  const [customDateRange, setCustomDateRange] = useState<DateRange | undefined>({
    from: new Date(2026, 11, 1),
    to: new Date(2026, 11, 15),
  })
  const [searchQuery, setSearchQuery] = useState('')
  const [actionNotice, setActionNotice] = useState<string | null>(null)

  // Shared inventory & stock transfer state
  const [parts, setParts] = useState<SparePartRecord[]>(INITIAL_SPARE_PARTS)
  const [stockRequests, setStockRequests] = useState<StockRequestRecord[]>(
    INITIAL_STOCK_REQUESTS,
  )
  const [stockTransfers, setStockTransfers] = useState<StockTransferRecord[]>(
    INITIAL_STOCK_TRANSFERS,
  )
  const [preselectedTransferReq, setPreselectedTransferReq] =
    useState<StockRequestRecord | null>(null)

  // Shared CRM customers, vehicles, roles, users & settings
  const [customers, setCustomers] = useState<CustomerRecord[]>(INITIAL_CUSTOMERS)
  const [vehicles, setVehicles] = useState<VehicleRecord[]>(INITIAL_VEHICLES)
  const [roles, setRoles] = useState<RoleRecord[]>(DEFAULT_ROLES)
  const [erpUsers, setErpUsers] = useState<ErpUserRecord[]>(INITIAL_ERP_USERS)
  const [officeSettings, setOfficeSettings] = useState<OfficeSettings>(
    INITIAL_OFFICE_SETTINGS,
  )

  const kpiStats = KPI_STATS_BY_RANGE[timeRange]

  const activeRangeSummary =
    timeRange === 'custom' && customDateRange?.from
      ? customDateRange.to
        ? `${format(customDateRange.from, 'LLL dd, y')} – ${format(customDateRange.to, 'LLL dd, y')}`
        : format(customDateRange.from, 'LLL dd, y')
      : null

  const triggerAction = (label: string) => {
    setActionNotice(`${label} opened for ${selectedBranch}.`)
  }

  const handleAddSparePart = (values: SparePartFormValues): SparePartRecord => {
    const newPart: SparePartRecord = {
      id: `PRT-${500 + parts.length + 1}`,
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
      lastUpdated: 'Today',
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
          lastUpdated: 'Today',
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
              lastUpdated: 'Today',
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
      transferredAt: '02 Dec 2026 · Just now',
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
      createdAt: 'Today',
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
          createdAt: 'Today',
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
      createdAt: '02 Dec 2026',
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
        onSignOut={onSignOut}
      />

      <SidebarInset>
        <DashboardHeader
          userName={user.name}
          profileImageUrl={officeSettings.profileImageUrl}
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
          ) : activeNavId === 'invoices' ? (
            <InvoicesBillingPage
              customers={customers}
              vehicles={vehicles}
              officeSettings={officeSettings}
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
                    {selectedBranch}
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
                    onClick={() => triggerAction('New Job Card')}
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
                <MonthlyRevenueChartCard data={MONTHLY_REVENUE_DATA} />
                <SalesVsExpensesChartCard data={SALES_EXPENSES_DATA} />
              </section>

              <section
                aria-label="Job cards and today's appointments"
                className="grid grid-cols-1 gap-5 xl:grid-cols-[1.35fr_1fr]"
              >
                <RecentJobCardsCard
                  records={RECENT_JOB_CARDS}
                  searchQuery={searchQuery}
                  onViewAll={() => triggerAction('All Job Cards')}
                />
                <TodaysAppointmentsCard
                  appointments={TODAYS_APPOINTMENTS}
                  onOpenSchedule={() => triggerAction('Appointments Schedule')}
                />
              </section>

              <section
                aria-label="Invoices and low stock alerts"
                className="grid grid-cols-1 gap-5 lg:grid-cols-2"
              >
                <RecentInvoicesCard
                  invoices={RECENT_INVOICES}
                  onOpenBilling={() => triggerAction('Invoices & Billing')}
                />
                <LowStockAlertsCard
                  items={LOW_STOCK_ALERTS}
                  onReorderAll={() => triggerAction('Bulk Spare Parts Reorder')}
                />
              </section>
            </>
          )}
        </div>

        <footer className="border-t border-border bg-card px-6 py-3.5 text-center text-xs text-muted-foreground sm:text-left">
          &copy; {new Date().getFullYear()} Automobile ERP. All rights reserved.
        </footer>
      </SidebarInset>
    </SidebarProvider>
  )
}
