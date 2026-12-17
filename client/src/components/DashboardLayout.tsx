import { useState } from 'react'
import type { ReactNode } from 'react'
import { getErrorMessage } from '../services/api'
import type { User } from '../types'
import { roleLabel } from '../utils/format'

export interface DashboardSection {
  id: string
  label: string
}

interface DashboardLayoutProps {
  user: User
  sections: DashboardSection[]
  activeSection: string
  onSectionChange: (section: string) => void
  onLogout: () => Promise<void>
  children: ReactNode
}

function DashboardLayout({
  user,
  sections,
  activeSection,
  onSectionChange,
  onLogout,
  children,
}: DashboardLayoutProps) {
  const [logoutError, setLogoutError] = useState('')

  async function handleLogout() {
    setLogoutError('')
    try {
      await onLogout()
    } catch (error) {
      setLogoutError(getErrorMessage(error))
    }
  }

  return (
    <div className="dashboard">
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">É</span>
          <span>Émargement</span>
        </div>
        <div className="user-menu">
          <div className="user-identity">
            <span className="user-name">{user.first_name} {user.last_name}</span>
            <span className="user-role">{roleLabel(user.role)}</span>
          </div>
          <button className="button button--quiet" type="button" onClick={handleLogout}>
            Se déconnecter
          </button>
        </div>
      </header>

      <nav className="dashboard-nav" aria-label="Navigation principale">
        {sections.map((section) => (
          <button
            aria-current={activeSection === section.id ? 'page' : undefined}
            className={activeSection === section.id ? 'nav-item nav-item--active' : 'nav-item'}
            key={section.id}
            onClick={() => onSectionChange(section.id)}
            type="button"
          >
            {section.label}
          </button>
        ))}
      </nav>

      <main className="dashboard-main">
        {logoutError && <p className="form-message form-message--error" role="alert">{logoutError}</p>}
        {children}
      </main>
    </div>
  )
}

export default DashboardLayout
