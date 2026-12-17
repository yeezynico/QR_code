import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import TeacherPage from './TeacherPage'
import type { AuthenticatedUser, ClassGroup, Session, User } from '../types'

vi.mock('../services/resources', () => ({
  createSession: vi.fn(),
  getClass: vi.fn(),
  getSessions: vi.fn(),
  getUsers: vi.fn(),
}))

vi.mock('../services/attendance', () => ({
  getSessionAttendances: vi.fn(),
  getSessionQrCode: vi.fn(),
}))

import { getSessionAttendances } from '../services/attendance'
import { createSession, getClass, getSessions, getUsers } from '../services/resources'

const userSession: AuthenticatedUser = {
  token: 'test-token',
  user: {
    id: 10,
    first_name: 'Alex',
    last_name: 'Test',
    email: 'alex@example.test',
    role: 'teacher',
    class_id: 7,
  },
}

const group: ClassGroup = { id: 7, name: 'BTS Test' }
const student: User = {
  id: 5,
  first_name: 'Sam',
  last_name: 'Test',
  email: 'sam@example.test',
  role: 'student',
  class_id: 7,
}
const createdSession: Session = {
  id: 22,
  subject: 'Nouvelle formation',
  teacher_id: userSession.user.id,
  class_id: 7,
  start_at: '2099-01-15T09:00:00.000Z',
  end_at: '2099-01-15T11:00:00.000Z',
}

beforeEach(() => {
  vi.mocked(getSessions).mockResolvedValue([])
  vi.mocked(getUsers).mockResolvedValue([student])
  vi.mocked(getClass).mockResolvedValue(group)
  vi.mocked(getSessionAttendances).mockResolvedValue([])
  vi.mocked(createSession).mockResolvedValue(createdSession)
})

describe('TeacherPage', () => {
  it('crée une session pour la classe et confirme son enregistrement', async () => {
    render(<TeacherPage onLogout={vi.fn().mockResolvedValue(undefined)} session={userSession} />)

    expect(await screen.findByText('BTS Test')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Étudiants' }))
    expect(await screen.findByRole('row', { name: /Sam\s+Test/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Sessions' }))
    fireEvent.change(screen.getByLabelText('Nom de la formation'), {
      target: { value: 'Nouvelle formation' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Créer la session' }))

    expect(await screen.findByRole('status')).toHaveTextContent('La session a été créée.')
    expect(createSession).toHaveBeenCalledWith(
      'test-token',
      expect.objectContaining({ subject: 'Nouvelle formation' }),
    )
  })

  it('affiche une erreur lorsque la création de session échoue', async () => {
    vi.mocked(createSession).mockRejectedValueOnce(new Error('Création refusée.'))
    render(<TeacherPage onLogout={vi.fn().mockResolvedValue(undefined)} session={userSession} />)

    await screen.findByText('BTS Test')
    fireEvent.click(screen.getByRole('button', { name: 'Sessions' }))
    fireEvent.change(screen.getByLabelText('Nom de la formation'), {
      target: { value: 'Formation impossible' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Créer la session' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Création refusée.')
  })
})
