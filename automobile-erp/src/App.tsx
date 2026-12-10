import { useState } from 'react'
import { LoginPage, type AuthenticatedUser } from '@/components/LoginPage'
import { DashboardPage } from '@/components/dashboard/DashboardPage'
import {
  clearAuthSession,
  getStoredAuthSession,
  logoutApi,
} from '@/lib/auth-api'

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
  const [user, setUser] = useState<AuthenticatedUser | null>(() =>
    getInitialUser(),
  )
  const [isSigningOut, setIsSigningOut] = useState(false)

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
