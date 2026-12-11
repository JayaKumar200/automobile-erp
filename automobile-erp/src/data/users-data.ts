import type {
  ErpModuleOption,
  ErpUserRecord,
  RoleRecord,
} from '@/types/users'

export const ERP_MODULE_OPTIONS: ErpModuleOption[] = [
  { id: 'dashboard', label: 'Dashboard', category: 'Core' },
  { id: 'crm', label: 'CRM & Leads', category: 'Core' },
  { id: 'customers', label: 'Customers', category: 'Core' },
  { id: 'appointments', label: 'Appointments', category: 'Core' },
  { id: 'vehicles', label: 'Vehicle Management', category: 'Core' },
  { id: 'job-cards', label: 'Job Cards', category: 'Workshop' },
  {
    id: 'inventory',
    label: 'Spare Parts & Inventory',
    category: 'Inventory & Sales',
  },
  { id: 'stock-transfer', label: 'Transfer Stock', category: 'Inventory & Sales' },
  { id: 'incoming-stock', label: 'Incoming Stock', category: 'Inventory & Sales' },
  { id: 'vehicle-sales', label: 'Vehicle Sales', category: 'Inventory & Sales' },
  { id: 'invoices', label: 'Invoices & Billing', category: 'Finance & Admin' },
  { id: 'users', label: 'User Management', category: 'Finance & Admin' },
  { id: 'roles', label: 'Role Management', category: 'Finance & Admin' },
  { id: 'attendance', label: 'Attendance & Leave', category: 'Core' },
  { id: 'notifications', label: 'Notifications', category: 'Finance & Admin' },
  { id: 'settings', label: 'Settings', category: 'Finance & Admin' },
]

export const ALL_ERP_MODULE_IDS = ERP_MODULE_OPTIONS.map((m) => m.id)

export const DEFAULT_ROLES: RoleRecord[] = [
  {
    id: 'ROL-01',
    name: 'Super Admin',
    description:
      'Full administrative access across Automobile ERP modules (excluding Inventory Manager Incoming Stock).',
    isDefault: true,
    modules: ALL_ERP_MODULE_IDS.filter((id) => id !== 'incoming-stock'),
    createdAt: 'System Default',
  },
  {
    id: 'ROL-02',
    name: 'Inventory Manager',
    description:
      'Manages spare parts inventory stock levels, incoming stock, and stock notifications.',
    isDefault: true,
    modules: ['inventory', 'incoming-stock', 'attendance', 'notifications'],
    createdAt: 'System Default',
  },
  {
    id: 'ROL-03',
    name: 'Accountant',
    description:
      'Handles invoices & billing, CRM leads, customer records, vehicles, attendance, and alerts.',
    isDefault: true,
    modules: ['invoices', 'crm', 'customers', 'appointments', 'vehicles', 'attendance', 'notifications'],
    createdAt: 'System Default',
  },
  {
    id: 'ROL-04',
    name: 'Service Manager',
    description:
      'Oversees vehicle management, workshop job cards, and service notifications.',
    isDefault: true,
    modules: ['vehicles', 'appointments', 'job-cards', 'attendance', 'notifications'],
    createdAt: 'System Default',
  },
]

export function getDefaultModulesForRole(
  roleName: string,
  roles: RoleRecord[] = DEFAULT_ROLES,
): string[] {
  const found = roles.find(
    (r) => r.name.toLowerCase() === roleName.trim().toLowerCase(),
  )
  return found ? [...found.modules] : []
}

export const INITIAL_ERP_USERS: ErpUserRecord[] = []
