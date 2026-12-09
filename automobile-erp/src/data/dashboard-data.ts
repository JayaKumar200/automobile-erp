import {
  AlertCircle,
  ArrowRightLeft,
  Bell,
  Boxes,
  CarFront,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileSpreadsheet,
  IndianRupee,
  KeyRound,
  LayoutDashboard,
  Package,
  Settings,
  ShieldCheck,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react'
import type {
  AppointmentRecord,
  InvoiceRecord,
  JobCardRecord,
  KpiStat,
  LowStockAlertItem,
  MonthlyRevenuePoint,
  NavGroup,
  SalesExpensePoint,
  TimeRangeKey,
} from '@/types/dashboard'

export const COMPANY_OPTIONS = ['AutoPulse Mobility Pvt Ltd'] as const

export const BRANCH_OPTIONS = [
  'Pune — Baner Hub',
  'Mumbai — Andheri',
  'Bengaluru — Indiranagar',
] as const

/**
 * Separated sidebar navigation config so custom sidebar menus
 * can be swapped without modifying dashboard UI components.
 */
export const DEFAULT_SIDEBAR_NAV_GROUPS: NavGroup[] = [
  {
    id: 'main',
    label: 'Operations',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        icon: LayoutDashboard,
        description:
          'Real-time workshop throughput, sales revenue, and branch inventory health.',
      },
      {
        id: 'crm',
        label: 'CRM & Customers',
        icon: Users,
      },
      {
        id: 'vehicles',
        label: 'Vehicle Management',
        icon: CarFront,
      },
      {
        id: 'job-cards',
        label: 'Job Cards',
        icon: ClipboardList,
      },
      {
        id: 'inventory',
        label: 'Spare Parts & Inventory',
        icon: Boxes,
      },
      {
        id: 'stock-transfer',
        label: 'Transfer Stock',
        icon: ArrowRightLeft,
      },
      {
        id: 'vehicle-sales',
        label: 'Vehicle Sales',
        icon: CarFront,
      },
      {
        id: 'invoices',
        label: 'Invoices & Billing',
        icon: FileSpreadsheet,
      },
      {
        id: 'users',
        label: 'User Management',
        icon: ShieldCheck,
      },
      {
        id: 'roles',
        label: 'Role Management',
        icon: KeyRound,
      },
      {
        id: 'notifications',
        label: 'Notifications',
        icon: Bell,
        badge: '7',
      },
      {
        id: 'settings',
        label: 'Settings',
        icon: Settings,
      },
    ],
  },
]

export const KPI_STATS_BY_RANGE: Record<TimeRangeKey, KpiStat[]> = {
  month: [
    {
      id: 'total-revenue',
      title: 'Total Revenue',
      value: '₹48,92,400',
      badgeText: '+14.2%',
      tone: 'success',
      icon: IndianRupee,
    },
    {
      id: 'todays-sales',
      title: "Today's Sales",
      value: '₹2,18,650',
      badgeText: '18 bills',
      tone: 'success',
      icon: TrendingUp,
    },
    {
      id: 'total-service-jobs',
      title: 'Total Service Jobs',
      value: '342',
      badgeText: '+9.1%',
      tone: 'info',
      icon: Wrench,
    },
    {
      id: 'pending-job-cards',
      title: 'Pending Job Cards',
      value: '29',
      badgeText: '6 overdue',
      tone: 'warning',
      icon: Clock,
    },
    {
      id: 'completed-services',
      title: 'Completed Services',
      value: '313',
      badgeText: '91.5% SLA',
      tone: 'success',
      icon: CheckCircle2,
    },
    {
      id: 'total-customers',
      title: 'Total Customers',
      value: '4,815',
      badgeText: '+118 new',
      tone: 'info',
      icon: Users,
    },
    {
      id: 'inventory-value',
      title: 'Inventory Value',
      value: '₹31,40,800',
      badgeText: '14 low stock',
      tone: 'danger',
      icon: Package,
    },
    {
      id: 'outstanding-payments',
      title: 'Outstanding Payments',
      value: '₹4,62,900',
      badgeText: '11 invoices',
      tone: 'danger',
      icon: AlertCircle,
    },
  ],
  week: [
    {
      id: 'total-revenue',
      title: 'Total Revenue',
      value: '₹12,46,800',
      badgeText: '+11.4%',
      tone: 'success',
      icon: IndianRupee,
    },
    {
      id: 'todays-sales',
      title: "Today's Sales",
      value: '₹2,18,650',
      badgeText: '18 bills',
      tone: 'success',
      icon: TrendingUp,
    },
    {
      id: 'total-service-jobs',
      title: 'Total Service Jobs',
      value: '89',
      badgeText: '+6.8%',
      tone: 'info',
      icon: Wrench,
    },
    {
      id: 'pending-job-cards',
      title: 'Pending Job Cards',
      value: '29',
      badgeText: '6 overdue',
      tone: 'warning',
      icon: Clock,
    },
    {
      id: 'completed-services',
      title: 'Completed Services',
      value: '78',
      badgeText: '87.6% SLA',
      tone: 'success',
      icon: CheckCircle2,
    },
    {
      id: 'total-customers',
      title: 'Total Customers',
      value: '4,815',
      badgeText: '+31 new',
      tone: 'info',
      icon: Users,
    },
    {
      id: 'inventory-value',
      title: 'Inventory Value',
      value: '₹31,40,800',
      badgeText: '14 low stock',
      tone: 'danger',
      icon: Package,
    },
    {
      id: 'outstanding-payments',
      title: 'Outstanding Payments',
      value: '₹4,62,900',
      badgeText: '11 invoices',
      tone: 'danger',
      icon: AlertCircle,
    },
  ],
  today: [
    {
      id: 'total-revenue',
      title: 'Total Revenue',
      value: '₹2,18,650',
      badgeText: '+8.5%',
      tone: 'success',
      icon: IndianRupee,
    },
    {
      id: 'todays-sales',
      title: "Today's Sales",
      value: '₹2,18,650',
      badgeText: '18 bills',
      tone: 'success',
      icon: TrendingUp,
    },
    {
      id: 'total-service-jobs',
      title: 'Total Service Jobs',
      value: '24',
      badgeText: '+4 vs avg',
      tone: 'info',
      icon: Wrench,
    },
    {
      id: 'pending-job-cards',
      title: 'Pending Job Cards',
      value: '14',
      badgeText: '3 overdue',
      tone: 'warning',
      icon: Clock,
    },
    {
      id: 'completed-services',
      title: 'Completed Services',
      value: '10',
      badgeText: 'On schedule',
      tone: 'success',
      icon: CheckCircle2,
    },
    {
      id: 'total-customers',
      title: 'Total Customers',
      value: '4,815',
      badgeText: '+5 today',
      tone: 'info',
      icon: Users,
    },
    {
      id: 'inventory-value',
      title: 'Inventory Value',
      value: '₹31,40,800',
      badgeText: '14 low stock',
      tone: 'danger',
      icon: Package,
    },
    {
      id: 'outstanding-payments',
      title: 'Outstanding Payments',
      value: '₹4,62,900',
      badgeText: '11 invoices',
      tone: 'danger',
      icon: AlertCircle,
    },
  ],
  custom: [
    {
      id: 'total-revenue',
      title: 'Total Revenue',
      value: '₹48,92,400',
      badgeText: '+14.2%',
      tone: 'success',
      icon: IndianRupee,
    },
    {
      id: 'todays-sales',
      title: "Today's Sales",
      value: '₹2,18,650',
      badgeText: '18 bills',
      tone: 'success',
      icon: TrendingUp,
    },
    {
      id: 'total-service-jobs',
      title: 'Total Service Jobs',
      value: '342',
      badgeText: '+9.1%',
      tone: 'info',
      icon: Wrench,
    },
    {
      id: 'pending-job-cards',
      title: 'Pending Job Cards',
      value: '29',
      badgeText: '6 overdue',
      tone: 'warning',
      icon: Clock,
    },
    {
      id: 'completed-services',
      title: 'Completed Services',
      value: '313',
      badgeText: '91.5% SLA',
      tone: 'success',
      icon: CheckCircle2,
    },
    {
      id: 'total-customers',
      title: 'Total Customers',
      value: '4,815',
      badgeText: '+118 new',
      tone: 'info',
      icon: Users,
    },
    {
      id: 'inventory-value',
      title: 'Inventory Value',
      value: '₹31,40,800',
      badgeText: '14 low stock',
      tone: 'danger',
      icon: Package,
    },
    {
      id: 'outstanding-payments',
      title: 'Outstanding Payments',
      value: '₹4,62,900',
      badgeText: '11 invoices',
      tone: 'danger',
      icon: AlertCircle,
    },
  ],
}

export const MONTHLY_REVENUE_DATA: MonthlyRevenuePoint[] = [
  { month: 'Jul', service: 2950000, partsAndSales: 3820000 },
  { month: 'Aug', service: 3320000, partsAndSales: 4210000 },
  { month: 'Sep', service: 3580000, partsAndSales: 4460000 },
  { month: 'Oct', service: 4050000, partsAndSales: 4720000 },
  { month: 'Nov', service: 4420000, partsAndSales: 4950000 },
  { month: 'Dec', service: 4680000, partsAndSales: 5340000 },
]

export const SALES_EXPENSES_DATA: SalesExpensePoint[] = [
  { month: 'Jul', sales: 3250000, expenses: 2410000 },
  { month: 'Aug', sales: 3680000, expenses: 2620000 },
  { month: 'Sep', sales: 3590000, expenses: 2580000 },
  { month: 'Oct', sales: 4180000, expenses: 2940000 },
  { month: 'Nov', sales: 4520000, expenses: 3190000 },
  { month: 'Dec', sales: 4892400, expenses: 3502900 },
]

export const RECENT_JOB_CARDS: JobCardRecord[] = [
  {
    id: 'JC-2026-0842',
    vehicle: 'Hyundai Creta SX',
    customer: 'Rohan Kulkarni',
    status: 'In Service',
    estimateInr: 14850,
  },
  {
    id: 'JC-2026-0841',
    vehicle: 'Toyota Fortuner',
    customer: 'Meera Joshi',
    status: 'Pending Approval',
    estimateInr: 28400,
  },
  {
    id: 'JC-2026-0840',
    vehicle: 'Honda City ZX',
    customer: 'Vikram Patel',
    status: 'Completed',
    estimateInr: 9120,
  },
  {
    id: 'JC-2026-0839',
    vehicle: 'Tata Harrier XZ+',
    customer: 'Sneha Nair',
    status: 'In Service',
    estimateInr: 18400,
  },
]

export const TODAYS_APPOINTMENTS: AppointmentRecord[] = [
  {
    id: 'APT-01',
    time: '10:30 AM',
    vehicle: 'Tata Harrier XZ+',
    customer: 'Sneha Nair',
    serviceNote: '30,000 km Periodic Service',
    status: 'Arrived',
  },
  {
    id: 'APT-02',
    time: '12:00 PM',
    vehicle: 'Royal Enfield Classic 350',
    customer: 'Aditya Verma',
    serviceNote: 'Chain & Brake Check',
    status: 'Confirmed',
  },
  {
    id: 'APT-03',
    time: '02:30 PM',
    vehicle: 'Maruti Brezza ZXi',
    customer: 'Kiran Shah',
    serviceNote: 'AC Cooling Inspection',
    status: 'Requested',
  },
]

export const RECENT_INVOICES: InvoiceRecord[] = [
  {
    id: 'INV-26-1894',
    customer: 'Vikram Patel',
    amountInr: 9120,
    status: 'Paid',
  },
  {
    id: 'INV-26-1893',
    customer: 'FleetCorp Logistics',
    amountInr: 42600,
    status: 'Partial',
  },
  {
    id: 'INV-26-1892',
    customer: 'Meera Joshi',
    amountInr: 28400,
    status: 'Pending',
  },
]

export const LOW_STOCK_ALERTS: LowStockAlertItem[] = [
  {
    sku: 'SKU-OF204',
    name: 'Bosch Oil Filter OF-204',
    location: 'Main Bay',
    inStock: 3,
    reorderLevel: 15,
  },
  {
    sku: 'SKU-CE530',
    name: 'Castrol Edge 5W-30 (4L)',
    location: 'Lube Store',
    inStock: 6,
    reorderLevel: 20,
  },
  {
    sku: 'SKU-BP118',
    name: 'Brembo Front Brake Pad Set',
    location: 'Spares Rack B2',
    inStock: 2,
    reorderLevel: 10,
  },
]
