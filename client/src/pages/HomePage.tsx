import { useState } from 'react'
import RoleIllustration from '../components/RoleIllustration'
import type { Role } from '../types'
import { roleLabel } from '../utils/format'

interface HomePageProps {
  onChooseRole: (role: Role) => void
}

const roles: Role[] = ['admin', 'teacher', 'student']

const roleDescriptions: Record<Role, string> = {
  admin: 'Gérez les utilisateurs, les classes et consultez les émargements.',
  teacher: 'Suivez votre classe, vos sessions et les présences.',
  student: 'Consultez votre planning et signez votre présence.',
}

function HomePage({ onChooseRole }: HomePageProps) {
  const [selectedRole, setSelectedRole] = useState<Role>('admin')

  return (
    <main className="home-page">
      <header className="home-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">É</span>
          <span>Émargement</span>
        </div>
        <span className="header-note">La présence, simplement.</span>
      </header>

      <section className="home-content" aria-labelledby="home-title">
        <p className="eyebrow">Bienvenue</p>
        <h1 id="home-title">Votre espace de formation</h1>
        <p className="home-intro">
          Choisissez votre profil pour accéder à votre espace d’émargement.
        </p>

        <div className="role-tabs" role="tablist" aria-label="Choisir un profil">
          {roles.map((role) => (
            <button
              aria-controls="role-panel"
              aria-selected={selectedRole === role}
              className={selectedRole === role ? 'role-tab role-tab--active' : 'role-tab'}
              id={`role-tab-${role}`}
              key={role}
              onClick={() => setSelectedRole(role)}
              role="tab"
              type="button"
            >
              {roleLabel(role)}
            </button>
          ))}
        </div>

        <section
          aria-labelledby={`role-tab-${selectedRole}`}
          className="role-panel"
          id="role-panel"
          role="tabpanel"
          tabIndex={0}
        >
          <RoleIllustration role={selectedRole} />
          <div className="role-panel-copy">
            <p className="eyebrow">Espace {roleLabel(selectedRole).toLowerCase()}</p>
            <h2>{roleLabel(selectedRole)}</h2>
            <p>{roleDescriptions[selectedRole]}</p>
          </div>
          <button
            className="button button--primary login-entry"
            onClick={() => onChooseRole(selectedRole)}
            type="button"
          >
            Se connecter
          </button>
        </section>
      </section>
      <footer className="site-footer">
        <span>Émargement en ligne</span>
        <span>Un accès sécurisé pour chaque rôle</span>
      </footer>
    </main>
  )
}

export default HomePage
