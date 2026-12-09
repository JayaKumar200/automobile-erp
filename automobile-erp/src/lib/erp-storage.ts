export const ERP_STORAGE_KEYS = {
  customers: 'autopulse_erp_customers',
  vehicles: 'autopulse_erp_vehicles',
  parts: 'autopulse_erp_parts',
  stockRequests: 'autopulse_erp_stock_requests',
  stockTransfers: 'autopulse_erp_stock_transfers',
  invoices: 'autopulse_erp_invoices',
  users: 'autopulse_erp_users',
  roles: 'autopulse_erp_roles',
  settings: 'autopulse_erp_settings',
} as const

export function loadStoredList<T>(key: string, fallback: T[] = []): T[] {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as T[]) : fallback
  } catch {
    return fallback
  }
}

export function saveStoredList<T>(key: string, items: T[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(items))
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStoredObject<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return fallback
    }
    return { ...fallback, ...(parsed as Partial<T>) }
  } catch {
    return fallback
  }
}

export function saveStoredObject<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage quota errors
  }
}
