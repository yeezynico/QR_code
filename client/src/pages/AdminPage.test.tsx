import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AdminPage from './AdminPage'
import type { Attendance, AuthenticatedUser, ClassGroup, Session, User } from '../types'

vi.mock('../services/resources', () => ({
  getClasses: vi.fn(),
  getSessions: vi.fn(),
  getUsers: vi.fn(),
}))

vi.mock('../services/attendance', () => ({
  getSessionAttendances: vi.fn(),
}))

import { getSessionAttendances } from '../services/attendance'
import { getClasses, getSessions, getUsers } from '../services/resources'

const userSession: AuthenticatedUser = {
  token: 'test-token',
  user: {
    id: 1,
    first_name: 'Admin',
    last_name: 'Test',
    email: 'admin@example.test',
    role: 'admin',
    class_id: null,
  },
}

const teacher: User = {
  id: 10,
  first_name: 'Alex',
  last_name: 'Intervenant',
  email: 'alex@example.test',
  role: 'teacher',
  class_id: 7,
}
const student: User = {
  id: 5,
  first_name: 'Sam',
  last_name: 'Etudiant',
  email: 'sam@example.test',
  role: 'student',
  class_id: 7,
}
const classes: ClassGroup[] = [
  { id: 7, name: 'BTS Test' },
  { id: 8, name: 'Master Test' },
]
const sessions: Session[] = [
  {
    id: 1,
    subject: 'Formation BTS',
    teacher_id: teacher.id,
    class_id: 7,
    start_at: '2025-01-15T09:00:00.000Z',
    end_at: '2025-01-15T11:00:00.000Z',
  },
  {
    id: 2,
    subject: 'Formation Master',
    teacher_id: teacher.id,
    class_id: 8,
    start_at: '2025-01-16T09:00:00.000Z',
    end_at: '2025-01-16T11:00:00.000Z',
  },
]
const attendance: Attendance = {
  id: 15,
  session_id: 1,
  student_id: student.id,
  status: 'present',
  signed_at: '2025-01-15T09:05:00.000Z',
  first_name: student.first_name,
  last_name: student.last_name,
}

beforeEach(() => {
  vi.mocked(getUsers).mockResolvedValue([teacher, student])
  vi.mocked(getClasses).mockResolvedValue(classes)
  vi.mocked(getSessions).mockResolvedValue(sessions)
  vi.mocked(getSessionAttendances).mockImplementation(async (_token, sessionId) =>
    sessionId === 1 ? [attendance] : [],
  )
})

describe('AdminPage', () => {
  it('filtre les sessions par classe et ouvre la feuille correspondante', async () => {
    render(<AdminPage onLogout={vi.fn().mockResolvedValue(undefined)} session={userSession} />)

    expect(await screen.findByText('Formation BTS')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Calendrier' }))
    fireEvent.change(screen.getByLabelText('Promotion'), { target: { value: '7' } })

    expect(screen.getByText('Formation BTS')).toBeInTheDocument()
    expect(screen.queryByText('Formation Master')).not.toBeInTheDocument()

    const sessionRow = screen.getByText('Formation BTS').closest('tr')
    expect(sessionRow).not.toBeNull()
    fireEvent.click(within(sessionRow as HTMLElement).getByRole('button', { name: 'Feuille' }))

    expect(await screen.findByRole('heading', { name: 'Feuille d’émargement' })).toBeInTheDocument()
    expect(await screen.findByRole('row', { name: /Sam\s+Etudiant/ })).toBeInTheDocument()
    expect(getSessionAttendances).toHaveBeenCalledWith('test-token', 1)
  })
})
