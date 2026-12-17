import { useState } from 'react'
import type { FormEvent } from 'react'
import { getErrorMessage } from '../services/api'
import type { AuthenticatedUser, Role } from '../types'
import { roleLabel } from '../utils/format'

interface LoginPageProps {
  role: Role
  onBack: () => void
  onLogIn: (email: string, password: string) => Promise<AuthenticatedUser>
  onAuthenticated: (session: AuthenticatedUser) => void
}

function LoginPage({ role, onBack, onLogIn, onAuthenticated }: LoginPageProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const session = await onLogIn(email.trim(), password)
      if (session.user.role !== role) {
        setError(`Ce compte est associé au profil ${roleLabel(session.user.role)}.`)
        return
      }
      onAuthenticated(session)
    } catch (loginError) {
      setError(getErrorMessage(loginError))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      <button className="button button--quiet back-button" onClick={onBack} type="button">
        <span aria-hidden="true">←</span> Retour à l’accueil
      </button>
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-card-heading">
          <span className="brand-mark" aria-hidden="true">É</span>
          <p className="eyebrow">Espace {roleLabel(role).toLowerCase()}</p>
          <h1 id="login-title">Connexion</h1>
          <p>Connectez-vous avec les identifiants de votre établissement.</p>
        </div>
        <form className="form-stack" onSubmit={handleSubmit}>
          <label htmlFor="login-email">Adresse e-mail</label>
          <input
            autoComplete="email"
            autoFocus
            id="login-email"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
          <label htmlFor="login-password">Mot de passe</label>
          <input
            autoComplete="current-password"
            id="login-password"
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
          {error && <p className="form-message form-message--error" role="alert">{error}</p>}
          <button className="button button--primary form-submit" disabled={isSubmitting} type="submit">
            {isSubmitting ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>
        <p className="login-footnote">Les identifiants sont fournis par votre établissement.</p>
      </section>
    </main>
  )
}

export default LoginPage
