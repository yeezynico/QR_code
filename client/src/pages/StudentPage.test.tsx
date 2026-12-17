import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import StudentPage from './StudentPage'
import type { Attendance, AuthenticatedUser, ClassGroup, Session } from '../types'

vi.mock('../services/resources', () => ({
  getClass: vi.fn(),
  getSessions: vi.fn(),
}))

vi.mock('../services/attendance', () => ({
  getMyAttendanceHistory: vi.fn(),
  signAttendance: vi.fn(),
}))

import { getMyAttendanceHistory } from '../services/attendance'
import { getClass, getSessions } from '../services/resources'

const userSession: AuthenticatedUser = {
  token: 'test-token',
  user: {
    id: 5,
    first_name: 'Sam',
    last_name: 'Test',
    email: 'sam@example.test',
    role: 'student',
    class_id: 7,
  },
}

const completedSession: Session = {
  id: 1,
  subject: 'Formation terminée',
  teacher_id: 10,
  class_id: 7,
  start_at: '2025-01-15T09:00:00.000Z',
  end_at: '2025-01-15T11:00:00.000Z',
}

const upcomingSession: Session = {
  id: 2,
  subject: 'Formation à venir',
  teacher_id: 10,
  class_id: 7,
  start_at: '2099-01-15T09:00:00.000Z',
  end_at: '2099-01-15T11:00:00.000Z',
}

const attendance: Attendance = {
  id: 15,
  session_id: completedSession.id,
  student_id: userSession.user.id,
  status: 'present',
  signed_at: '2025-01-15T09:05:00.000Z',
  subject: completedSession.subject,
  start_at: completedSession.start_at,
}

beforeEach(() => {
  vi.mocked(getSessions).mockResolvedValue([completedSession, upcomingSession])
  vi.mocked(getMyAttendanceHistory).mockResolvedValue([attendance])
  vi.mocked(getClass).mockResolvedValue({ id: 7, name: 'BTS Test' } satisfies ClassGroup)
})

describe('StudentPage', () => {
  it('signale un échec au chargement au lieu de présenter des données vides comme un succès', async () => {
    vi.mocked(getSessions).mockRejectedValueOnce(new Error('Sessions indisponibles.'))
    render(<StudentPage onLogout={vi.fn().mockResolvedValue(undefined)} session={userSession} />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Sessions indisponibles.')
  })

  it('affiche le statut signé du cours sélectionné dans le calendrier', async () => {
    render(<StudentPage onLogout={vi.fn().mockResolvedValue(undefined)} session={userSession} />)

    expect(await screen.findByRole('heading', { name: 'Vos prochains cours' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Calendrier' }))

    const completedRow = screen.getByText('Formation terminée').closest('li')
    expect(completedRow).not.toBeNull()
    fireEvent.click(within(completedRow as HTMLElement).getByRole('button', { name: 'Voir le détail' }))

    const courseDetail = await screen.findByRole('region', { name: 'Formation terminée' })
    expect(within(courseDetail).getByText('Signé')).toBeInTheDocument()
  })
})
