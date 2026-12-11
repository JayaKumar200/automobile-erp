import { ALL_ERP_MODULE_IDS } from '@/data/users-data'

const VALID_MODULE_ID_SET = new Set<string>(ALL_ERP_MODULE_IDS)

export function getModulePath(moduleId: string): string {
  const cleanId = moduleId.replace(/^\/+/, '').trim()
  return `/${cleanId || 'dashboard'}`
}

export function getModuleIdFromPathname(pathname: string): string | null {
  const trimmed = pathname.replace(/^\/+|\/+$/g, '').toLowerCase()
  if (!trimmed || trimmed === 'login') return null
  return VALID_MODULE_ID_SET.has(trimmed) ? trimmed : null
}

export function syncBrowserPath(
  path: string,
  mode: 'push' | 'replace' = 'push',
): void {
  const normalized = path.startsWith('/') ? path : `/${path}`
  if (window.location.pathname === normalized) return
  if (mode === 'replace') {
    window.history.replaceState(null, '', normalized)
  } else {
    window.history.pushState(null, '', normalized)
  }
}
