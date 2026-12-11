import { useEffect, useState } from 'react'
import { LoginPage, type AuthenticatedUser } from '@/components/LoginPage'
import { DashboardPage } from '@/components/dashboard/DashboardPage'
import {
  clearAuthSession,
  fetchCurrentUserApi,
  getStoredAuthSession,
  logoutApi,
} from '@/lib/auth-api'
import { purgeLegacyErpLocalStorage } from '@/lib/erp-storage'
import { syncBrowserPath } from '@/lib/navigation'

function getInitialUser(): AuthenticatedUser | null {
  const session = getStoredAuthSession()
  if (!session) return null
  return {
    id: session.user.id,
    name: session.user.name,
    role: session.user.role,
    email: session.user.email,
    branch: session.user.branch,
    token: session.token,
    allowedModules: session.user.allowedModules,
  }
}

function App() {
  const [user, setUser] = useState<AuthenticatedUser | null>(() => {
    purgeLegacyErpLocalStorage()
    return getInitialUser()
  })
  const [isSigningOut, setIsSigningOut] = useState(false)

  useEffect(() => {
    if (!user) {
      syncBrowserPath('/login', 'replace')
    }
  }, [user])

  useEffect(() => {
    const token = user?.token
    if (!token) return
    let cancelled = false
    fetchCurrentUserApi(token)
      .then((dbUser) => {
        if (cancelled) return
        setUser((prev) =>
          prev
            ? {
                ...prev,
                id: dbUser.id ?? prev.id,
                name: dbUser.name || prev.name,
                email: dbUser.email || prev.email,
                role: dbUser.role || prev.role,
                branch: dbUser.branch || prev.branch,
                allowedModules: dbUser.allowedModules ?? prev.allowedModules,
              }
            : prev,
        )
      })
      .catch(() => {
        // Ignore transient profile hydration errors
      })
    return () => {
      cancelled = true
    }
  }, [user?.token])

  const handleSignOut = async () => {
    if (isSigningOut) return
    const token = user?.token ?? getStoredAuthSession()?.token ?? ''
    setIsSigningOut(true)

    try {
      if (token) {
        await logoutApi(token)
      } else {
        clearAuthSession()
      }
    } finally {
      setIsSigningOut(false)
      setUser(null)
      syncBrowserPath('/login', 'replace')
    }
  }

  if (!user) {
    return <LoginPage onLoginSuccess={setUser} />
  }

  return (
    <DashboardPage
      user={user}
      onSignOut={handleSignOut}
      isSigningOut={isSigningOut}
    />
  )
}

export default App
