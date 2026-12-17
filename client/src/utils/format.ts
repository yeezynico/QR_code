import type { AttendanceStatus, Role, User } from '../types'

const dateTimeFormatter = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'full',
})

const timeFormatter = new Intl.DateTimeFormat('fr-FR', {
  timeStyle: 'short',
})

export function formatDateTime(value: string): string {
  return dateTimeFormatter.format(new Date(value))
}

export function formatDate(value: string): string {
  return dateFormatter.format(new Date(value))
}

export function formatTime(value: string): string {
  return timeFormatter.format(new Date(value))
}

export function toLocalDateTimeInput(value: Date): string {
  const localDate = new Date(value.getTime() - value.getTimezoneOffset() * 60_000)
  return localDate.toISOString().slice(0, 16)
}

export function roleLabel(role: Role): string {
  const labels: Record<Role, string> = {
    admin: 'Admin',
    teacher: 'Intervenant',
    student: 'Étudiant',
  }
  return labels[role]
}

export function formatUserName(user: User | undefined): string {
  return user ? `${user.first_name} ${user.last_name}` : 'Non renseigné'
}

export function attendanceLabel(
  status: AttendanceStatus,
  signedAt: string | null,
): string {
  if (status === 'present') return 'Signé'
  if (status === 'late') return 'En retard'
  return signedAt ? 'Absent' : 'Pas signé'
}
