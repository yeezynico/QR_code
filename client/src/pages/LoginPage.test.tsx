import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { AuthenticatedUser, Role } from '../types'
import LoginPage from './LoginPage'

function createSession(role: Role): AuthenticatedUser {
  return {
    token: 'test-token',
    user: {
      id: 1,
      first_name: 'Alex',
      last_name: 'Test',
      email: 'alex@example.test',
      role,
      class_id: 1,
    },
  }
}

function fillLoginForm() {
  fireEvent.change(screen.getByLabelText('Adresse e-mail'), {
    target: { value: 'alex@example.test' },
  })
  fireEvent.change(screen.getByLabelText('Mot de passe'), {
    target: { value: 'fake-password' },
  })
  fireEvent.submit(screen.getByRole('button', { name: 'Se connecter' }).closest('form')!)
}

describe('LoginPage', () => {
  it('ouvre la session lorsque le rôle du compte correspond', async () => {
    const onLogIn = vi.fn().mockResolvedValue(createSession('student'))
    const onAuthenticated = vi.fn()
    render(
      <LoginPage
        onAuthenticated={onAuthenticated}
        onBack={vi.fn()}
        onLogIn={onLogIn}
        role="student"
      />,
    )

    fillLoginForm()

    await waitFor(() => expect(onAuthenticated).toHaveBeenCalledWith(createSession('student')))
    expect(onLogIn).toHaveBeenCalledWith('alex@example.test', 'fake-password')
  })

  it('signale un compte associé à un autre rôle et ne l’authentifie pas', async () => {
    const onAuthenticated = vi.fn()
    render(
      <LoginPage
        onAuthenticated={onAuthenticated}
        onBack={vi.fn()}
        onLogIn={vi.fn().mockResolvedValue(createSession('teacher'))}
        role="student"
      />,
    )

    fillLoginForm()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ce compte est associé au profil Intervenant.',
    )
    expect(onAuthenticated).not.toHaveBeenCalled()
  })

  it('affiche l’erreur renvoyée par le service de connexion', async () => {
    render(
      <LoginPage
        onAuthenticated={vi.fn()}
        onBack={vi.fn()}
        onLogIn={vi.fn().mockRejectedValue(new Error('Identifiants invalides.'))}
        role="admin"
      />,
    )

    fillLoginForm()

    expect(await screen.findByRole('alert')).toHaveTextContent('Identifiants invalides.')
  })
})
