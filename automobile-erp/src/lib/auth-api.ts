import { API_BASE_URL } from '@/lib/utils'

export interface AuthUserPayload {
  id?: string
  name: string
  role: string
  email: string
  branch: string
  status?: string
  mobile?: string
  allowedModules?: string[]
}

export interface AuthSession {
  token: string
  user: AuthUserPayload
}

interface LoginApiResponse {
  success: boolean
  message?: string
  data?: {
    token: string
    user: AuthUserPayload
  }
}

interface LogoutApiResponse {
  success: boolean
  message?: string
}

const AUTH_STORAGE_KEY = 'autopulse_erp_auth_session'

export function getStoredAuthSession(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<AuthSession>
    if (
      typeof parsed?.token === 'string' &&
      parsed.token &&
      parsed.user &&
      typeof parsed.user.email === 'string'
    ) {
      return parsed as AuthSession
    }
    return null
  } catch {
    return null
  }
}

export function saveAuthSession(session: AuthSession): void {
  try {
    const minimalSession = {
      token: session.token,
      user: {
        name: session.user.name,
        email: session.user.email,
        role: session.user.role,
      },
    }
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(minimalSession))
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export function clearAuthSession(): void {
  try {
    window.localStorage.removeItem(AUTH_STORAGE_KEY)
  } catch {
    // Ignore storage access errors
  }
}

export async function loginApi(
  email: string,
  password: string,
): Promise<AuthSession> {
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    })
  } catch {
    throw new Error(
      'Unable to reach authentication server. Ensure the backend is running.',
    )
  }

  let payload: LoginApiResponse | null
  try {
    payload = (await response.json()) as LoginApiResponse
  } catch {
    payload = null
  }

  if (!response.ok || !payload?.success || !payload.data?.token || !payload.data?.user) {
    throw new Error(payload?.message || 'Invalid email or password.')
  }

    return {
      token: payload.data.token,
      user: payload.data.user,
    }
}

export async function fetchCurrentUserApi(token: string): Promise<AuthUserPayload> {
  const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  })
  const payload = (await response.json().catch(() => null)) as {
    success?: boolean
    message?: string
    data?: { user?: AuthUserPayload }
  } | null

  if (!response.ok || !payload?.success || !payload.data?.user) {
    throw new Error(payload?.message || 'Failed to restore authenticated user.')
  }
  return payload.data.user
}

export async function logoutApi(token: string): Promise<void> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ token }),
    })

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as LogoutApiResponse | null
      console.warn('Logout API response:', payload?.message || response.statusText)
    }
  } catch {
    // Proceed with client session cleanup even if the server is temporarily unreachable
  } finally {
    clearAuthSession()
  }
}
