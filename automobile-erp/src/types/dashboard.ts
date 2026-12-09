import type { LucideIcon } from 'lucide-react'

export interface NavSubItem {
  id: string
  label: string
}

export interface NavItem {
  id: string
  label: string
  icon: LucideIcon
  badge?: string
  description?: string
  children?: NavSubItem[]
}

export interface NavGroup {
  id: string
  label: string
  items: NavItem[]
}

export type KpiTone = 'success' | 'info' | 'warning' | 'danger' | 'neutral'

export interface KpiStat {
  id: string
  title: string
  value: string
  badgeText: string
  tone: KpiTone
  icon: LucideIcon
}

export type TimeRangeKey = 'today' | 'week' | 'month' | 'custom'

export interface MonthlyRevenuePoint {
  month: string
  service: number
  partsAndSales: number
}

export interface SalesExpensePoint {
  month: string
  sales: number
  expenses: number
}

export type JobCardStatus = 'In Service' | 'Pending Approval' | 'Completed'

export interface JobCardRecord {
  id: string
  vehicle: string
  customer: string
  status: JobCardStatus
  estimateInr: number
}

export type AppointmentStatus = 'Arrived' | 'Confirmed' | 'Requested'

export interface AppointmentRecord {
  id: string
  time: string
  vehicle: string
  customer: string
  serviceNote: string
  status: AppointmentStatus
}

export type InvoiceStatus = 'Paid' | 'Partial' | 'Pending'

export interface InvoiceRecord {
  id: string
  customer: string
  amountInr: number
  status: InvoiceStatus
}

export interface LowStockAlertItem {
  sku: string
  name: string
  location: string
  inStock: number
  reorderLevel: number
}
