import {
  ArrowRightLeft,
  Bell,
  Boxes,
  CalendarCheck,
  CalendarClock,
  CarFront,
  ClipboardList,
  FileSpreadsheet,
  KeyRound,
  LayoutDashboard,
  PackageCheck,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react'
import type { NavGroup } from '@/types/dashboard'

export const DEFAULT_SIDEBAR_NAV_GROUPS: NavGroup[] = [
  {
    id: 'main',
    label: 'Operations',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        icon: LayoutDashboard,
      },
      {
        id: 'crm',
        label: 'CRM & Leads',
        icon: Users,
      },
      {
        id: 'customers',
        label: 'Customers',
        icon: UserCheck,
      },
      {
        id: 'appointments',
        label: 'Appointments',
        icon: CalendarClock,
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
        id: 'incoming-stock',
        label: 'Incoming Stock',
        icon: PackageCheck,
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
        id: 'attendance',
        label: 'Attendance & Leave',
        icon: CalendarCheck,
      },
      {
        id: 'notifications',
        label: 'Notifications',
        icon: Bell,
      },
      {
        id: 'settings',
        label: 'Settings',
        icon: Settings,
      },
    ],
  },
]
