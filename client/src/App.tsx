import { useState } from 'react'
import AdminPage from './pages/AdminPage'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import StudentPage from './pages/StudentPage'
import TeacherPage from './pages/TeacherPage'
import { logIn, logOut } from './services/resources'
import type { AuthenticatedUser, Role } from './types'
import './styles/App.css'

function App() {
  const [authenticatedSession, setAuthenticatedSession] = useState<AuthenticatedUser | null>(null)
  const [requestedRole, setRequestedRole] = useState<Role | null>(null)

  async function handleLogout() {
    if (!authenticatedSession) return
    await logOut(authenticatedSession.token)
    setAuthenticatedSession(null)
    setRequestedRole(null)
  }

  if (authenticatedSession) {
    if (authenticatedSession.user.role === 'admin') {
      return <AdminPage onLogout={handleLogout} session={authenticatedSession} />
    }
    if (authenticatedSession.user.role === 'teacher') {
      return <TeacherPage onLogout={handleLogout} session={authenticatedSession} />
    }
    return <StudentPage onLogout={handleLogout} session={authenticatedSession} />
  }

  if (requestedRole) {
    return (
      <LoginPage
        onAuthenticated={setAuthenticatedSession}
        onBack={() => setRequestedRole(null)}
        onLogIn={(email, password) => logIn({ email, password })}
        role={requestedRole}
      />
    )
  }

  return <HomePage onChooseRole={setRequestedRole} />
}

export default App
