const ALLOWED_LOCAL_STORAGE_KEYS = new Set(['autopulse_erp_auth_session'])

/**
 * Clears all keys from window.localStorage except the minimal auth session
 * (`autopulse_erp_auth_session`), ensuring legacy ERP keys and leftover
 * third-party keys on the same origin (such as rzp_checkout_anon_id / rzp_device_id)
 * are removed automatically.
 */
export function purgeLegacyErpLocalStorage(): void {
  try {
    const keysToRemove: string[] = []
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i)
      if (key && !ALLOWED_LOCAL_STORAGE_KEYS.has(key)) {
        keysToRemove.push(key)
      }
    }
    for (const key of keysToRemove) {
      window.localStorage.removeItem(key)
    }

    // Ensure any pre-existing auth session only retains token, name, email, and role
    const rawAuth = window.localStorage.getItem('autopulse_erp_auth_session')
    if (rawAuth) {
      const parsed = JSON.parse(rawAuth) as {
        token?: string
        user?: { name?: string; email?: string; role?: string }
      }
      if (parsed?.token && parsed?.user) {
        const sanitized = {
          token: parsed.token,
          user: {
            name: parsed.user.name || '',
            email: parsed.user.email || '',
            role: parsed.user.role || '',
          },
        }
        window.localStorage.setItem(
          'autopulse_erp_auth_session',
          JSON.stringify(sanitized),
        )
      }
    }
  } catch {
    // Ignore storage access errors
  }
}
