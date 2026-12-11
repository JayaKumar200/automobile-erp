import {
  AlertCircle,
  CheckCircle2,
  Clock,
  IndianRupee,
  Package,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react'
import type { DateRange } from 'react-day-picker'
import { getRecentMonthSlots, getTodayIso } from '@/lib/date-utils'
import type { AppointmentRecord as BookedAppointmentRecord } from '@/types/appointments'
import type { CustomerRecord } from '@/types/crm'
import type {
  AppointmentRecord,
  InvoiceRecord as DashboardInvoicePreview,
  JobCardRecord,
  KpiStat,
  LowStockAlertItem,
  MonthlyRevenuePoint,
  SalesExpensePoint,
  TimeRangeKey,
} from '@/types/dashboard'
import type { InvoiceRecord } from '@/types/invoices'
import type { JobCardItem } from '@/types/job-cards'
import type { SparePartRecord, StockRequestRecord } from '@/types/spare-parts'
import type { VehicleRecord } from '@/types/vehicles'

function formatInrCompact(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`
}

function isInvoiceInTimeRange(
  invoiceDate: string,
  timeRange: TimeRangeKey,
  customRange?: DateRange,
): boolean {
  if (!invoiceDate) return false
  const todayIso = getTodayIso()
  if (timeRange === 'today') {
    return invoiceDate === todayIso
  }

  const invDate = new Date(`${invoiceDate}T00:00:00`)
  if (Number.isNaN(invDate.getTime())) return false

  const now = new Date()
  if (timeRange === 'week') {
    const weekAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6)
    return invDate >= weekAgo && invDate <= now
  }

  if (timeRange === 'month') {
    return (
      invDate.getFullYear() === now.getFullYear() &&
      invDate.getMonth() === now.getMonth()
    )
  }

  if (timeRange === 'custom' && customRange?.from) {
    const from = new Date(
      customRange.from.getFullYear(),
      customRange.from.getMonth(),
      customRange.from.getDate(),
    )
    const toDate = customRange.to ?? customRange.from
    const to = new Date(
      toDate.getFullYear(),
      toDate.getMonth(),
      toDate.getDate(),
      23,
      59,
      59,
    )
    return invDate >= from && invDate <= to
  }

  return true
}

export function computeDashboardKpis({
  customers,
  jobCards = [],
  parts,
  invoices,
  timeRange,
  customDateRange,
}: {
  customers: CustomerRecord[]
  jobCards?: JobCardItem[]
  parts: SparePartRecord[]
  invoices: InvoiceRecord[]
  timeRange: TimeRangeKey
  customDateRange?: DateRange
}): KpiStat[] {
  const nonDraftInvoices = invoices.filter((inv) => inv.paymentStatus !== 'Draft')
  const rangeInvoices = nonDraftInvoices.filter((inv) =>
    isInvoiceInTimeRange(inv.invoiceDate, timeRange, customDateRange),
  )

  const totalRevenue = rangeInvoices.reduce(
    (sum, inv) => sum + inv.totalAmount,
    0,
  )

  const todayIso = getTodayIso()
  const todaysInvoices = nonDraftInvoices.filter(
    (inv) => inv.invoiceDate === todayIso,
  )
  const todaysSales = todaysInvoices.reduce(
    (sum, inv) => sum + inv.totalAmount,
    0,
  )

  const activeJobs = jobCards.filter((jc) => jc.status !== 'Cancelled')
  const totalServiceJobs = activeJobs.length
  const inServiceCount = activeJobs.filter(
    (jc) => jc.status === 'In Service',
  ).length
  const pendingJobCards = activeJobs.filter(
    (jc) =>
      jc.status !== 'Completed' && jc.status !== 'Ready for Delivery',
  ).length
  const completedServices = activeJobs.filter(
    (jc) =>
      jc.status === 'Completed' || jc.status === 'Ready for Delivery',
  ).length

  const vipCustomers = customers.filter((c) => c.status === 'VIP').length
  const inventoryValue = parts.reduce(
    (sum, p) => sum + p.availableCount * p.purchasingPrice,
    0,
  )
  const lowStockCount = parts.filter(
    (p) => p.availableCount <= p.minCount,
  ).length

  const unpaidInvoices = nonDraftInvoices.filter(
    (inv) => inv.totalAmount - inv.paidAmount > 0,
  )
  const outstandingAmount = unpaidInvoices.reduce(
    (sum, inv) => sum + Math.max(0, inv.totalAmount - inv.paidAmount),
    0,
  )

  return [
    {
      id: 'total-revenue',
      title: 'Total Revenue',
      value: formatInrCompact(totalRevenue),
      badgeText: `${rangeInvoices.length} bills`,
      tone: 'success',
      icon: IndianRupee,
    },
    {
      id: 'todays-sales',
      title: "Today's Sales",
      value: formatInrCompact(todaysSales),
      badgeText: `${todaysInvoices.length} bills`,
      tone: 'success',
      icon: TrendingUp,
    },
    {
      id: 'total-service-jobs',
      title: 'Total Service Jobs',
      value: String(totalServiceJobs),
      badgeText: `${inServiceCount} active`,
      tone: 'info',
      icon: Wrench,
    },
    {
      id: 'pending-job-cards',
      title: 'Pending Job Cards',
      value: String(pendingJobCards),
      badgeText: pendingJobCards > 0 ? 'In queue' : 'Clear',
      tone: pendingJobCards > 0 ? 'warning' : 'success',
      icon: Clock,
    },
    {
      id: 'completed-services',
      title: 'Completed Services',
      value: String(completedServices),
      badgeText:
        totalServiceJobs > 0
          ? `${Math.round((completedServices / totalServiceJobs) * 100)}% ready`
          : '0% ready',
      tone: 'success',
      icon: CheckCircle2,
    },
    {
      id: 'total-customers',
      title: 'Total Customers',
      value: customers.length.toLocaleString('en-IN'),
      badgeText: `${vipCustomers} VIP`,
      tone: 'info',
      icon: Users,
    },
    {
      id: 'inventory-value',
      title: 'Inventory Value',
      value: formatInrCompact(inventoryValue),
      badgeText: `${lowStockCount} low stock`,
      tone: lowStockCount > 0 ? 'danger' : 'success',
      icon: Package,
    },
    {
      id: 'outstanding-payments',
      title: 'Outstanding Payments',
      value: formatInrCompact(outstandingAmount),
      badgeText: `${unpaidInvoices.length} invoices`,
      tone: unpaidInvoices.length > 0 ? 'danger' : 'success',
      icon: AlertCircle,
    },
  ]
}

export function computeMonthlyRevenueSeries(
  invoices: InvoiceRecord[],
): MonthlyRevenuePoint[] {
  const slots = getRecentMonthSlots(6)
  const byMonth = new Map<string, { service: number; partsAndSales: number }>()
  slots.forEach((slot) => byMonth.set(slot.key, { service: 0, partsAndSales: 0 }))

  for (const inv of invoices) {
    if (inv.paymentStatus === 'Draft') continue
    const monthKey = inv.invoiceDate.slice(0, 7)
    const bucket = byMonth.get(monthKey)
    if (!bucket) continue

    if (inv.invoiceType === 'Service Invoice') {
      bucket.service += inv.totalAmount
    } else {
      bucket.partsAndSales += inv.totalAmount
    }
  }

  return slots.map((slot) => {
    const bucket = byMonth.get(slot.key) ?? { service: 0, partsAndSales: 0 }
    return {
      month: slot.label,
      service: Math.round(bucket.service),
      partsAndSales: Math.round(bucket.partsAndSales),
    }
  })
}

export function computeSalesExpensesSeries(
  invoices: InvoiceRecord[],
  parts: SparePartRecord[],
): SalesExpensePoint[] {
  const slots = getRecentMonthSlots(6)
  const byMonth = new Map<string, { sales: number; expenses: number }>()
  slots.forEach((slot) => byMonth.set(slot.key, { sales: 0, expenses: 0 }))

  const avgCostRatio =
    parts.length > 0
      ? parts.reduce(
          (sum, p) =>
            sum + (p.sellingPrice > 0 ? p.purchasingPrice / p.sellingPrice : 0.7),
          0,
        ) / parts.length
      : 0.7

  for (const inv of invoices) {
    if (inv.paymentStatus === 'Draft') continue
    const monthKey = inv.invoiceDate.slice(0, 7)
    const bucket = byMonth.get(monthKey)
    if (!bucket) continue

    bucket.sales += inv.totalAmount
    bucket.expenses += Math.round(inv.subtotal * avgCostRatio)
  }

  return slots.map((slot) => {
    const bucket = byMonth.get(slot.key) ?? { sales: 0, expenses: 0 }
    return {
      month: slot.label,
      sales: Math.round(bucket.sales),
      expenses: Math.round(bucket.expenses),
    }
  })
}

export function deriveRecentJobCards(
  jobCards: JobCardItem[],
): JobCardRecord[] {
  return jobCards.slice(0, 5).map((jc) => ({
    id: jc.jobCardNumber,
    vehicle: `${jc.vehicleRegNo} · ${jc.vehicleModel}`,
    customer: jc.customerName,
    status:
      jc.status === 'Completed' || jc.status === 'Ready for Delivery'
        ? 'Completed'
        : jc.status === 'Pending Approval' || jc.status === 'Parts Waiting'
          ? 'Pending Approval'
          : 'In Service',
    estimateInr: jc.estimatedCost,
  }))
}

export function deriveTodaysAppointments(
  vehicles: VehicleRecord[],
  stockRequests: StockRequestRecord[],
  bookedAppointments: BookedAppointmentRecord[] = [],
): AppointmentRecord[] {
  if (bookedAppointments.length > 0) {
    return bookedAppointments.slice(0, 4).map((apt) => ({
      id: apt.appointmentCode || apt.id,
      time: `${apt.appointmentDate} · ${apt.timeSlot}`,
      vehicle:
        [apt.vehicleRegNo, apt.vehicleModel].filter(Boolean).join(' · ') ||
        apt.serviceType,
      customer: apt.customerName,
      serviceNote: apt.serviceType,
      status:
        apt.status === 'Converted' || apt.status === 'Completed'
          ? 'Confirmed'
          : apt.status === 'Cancelled'
            ? 'Requested'
            : 'Arrived',
    }))
  }

  const fromVehicles: AppointmentRecord[] = vehicles.slice(0, 3).map((v) => ({
    id: v.id,
    time: v.timeline[0]?.date ?? 'Today',
    vehicle: `${v.regNo} · ${v.model}`,
    customer: v.ownerName,
    serviceNote: v.timeline[0]?.title ?? 'Service Check-In',
    status:
      v.serviceStatus === 'Ready'
        ? 'Arrived'
        : v.serviceStatus === 'In Service'
          ? 'Confirmed'
          : 'Requested',
  }))

  if (fromVehicles.length > 0) return fromVehicles

  return stockRequests.slice(0, 3).map((req) => ({
    id: req.id,
    time: req.requestedAt,
    vehicle: req.partName,
    customer: req.requestedBy,
    serviceNote: `${req.requestedQty} units · ${req.targetBranch}`,
    status: req.status === 'Approved' ? 'Confirmed' : 'Requested',
  }))
}

export function deriveRecentInvoices(
  invoices: InvoiceRecord[],
): DashboardInvoicePreview[] {
  return invoices.slice(0, 5).map((inv) => ({
    id: inv.invoiceNumber,
    customer: inv.customerName,
    amountInr: inv.totalAmount,
    status:
      inv.paymentStatus === 'Paid'
        ? 'Paid'
        : inv.paymentStatus === 'Partial'
          ? 'Partial'
          : 'Pending',
  }))
}

export function deriveLowStockAlerts(
  parts: SparePartRecord[],
): LowStockAlertItem[] {
  return parts
    .filter((p) => p.availableCount <= p.minCount)
    .map((p) => ({
      sku: p.sku,
      name: p.name,
      location: p.binLocation,
      inStock: p.availableCount,
      reorderLevel: p.minCount,
    }))
}
