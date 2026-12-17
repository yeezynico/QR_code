import type { Session } from '../types'
import { attendanceLabel, formatDateTime, formatTime } from '../utils/format'

interface SessionListProps {
  sessions: Session[]
  attendanceBySession: Map<number, { status: SessionAttendanceStatus; signed_at: string | null }>
  now: number
  onSelect?: (session: Session) => void
}

type SessionAttendanceStatus = 'present' | 'absent' | 'late'

function SessionList({ sessions, attendanceBySession, now, onSelect }: SessionListProps) {
  if (sessions.length === 0) return <p className="empty-state">Aucun cours à afficher.</p>

  return (
    <ul className="session-list">
      {sessions.map((item) => {
        const attendance = attendanceBySession.get(item.id)
        const isUpcoming = new Date(item.start_at).getTime() > now
        const status = attendance
          ? attendanceLabel(attendance.status, attendance.signed_at)
          : isUpcoming
            ? 'À venir'
            : 'Émargement non ouvert'

        return (
          <li key={item.id}>
            <div className="session-date-block">
              <strong>{formatTime(item.start_at)}</strong>
              <span>{new Date(item.start_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}</span>
            </div>
            <div className="session-list-copy">
              <strong>{item.subject}</strong>
              <span>{formatDateTime(item.start_at)} – {formatTime(item.end_at)}</span>
              <span className="muted-copy">Salle non gérée par l’API</span>
            </div>
            <span className="status-badge">{status}</span>
            {onSelect && (
              <button className="button button--quiet" onClick={() => onSelect(item)} type="button">
                Voir le détail
              </button>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export default SessionList
