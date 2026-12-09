import { useState } from 'react'
import { LoginPage, type AuthenticatedUser } from '@/components/LoginPage'
import { DashboardPage } from '@/components/dashboard/DashboardPage'

function App() {
  const [user, setUser] = useState<AuthenticatedUser | null>(null)

  if (!user) {
    return <LoginPage onLoginSuccess={setUser} />
  }

  return <DashboardPage user={user} onSignOut={() => setUser(null)} />
}

export default App
