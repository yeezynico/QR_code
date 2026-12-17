import type { Session } from '../types'
import { formatDateTime, formatTime } from '../utils/format'

interface SessionChoicesProps {
  sessions: Session[]
  selectedSessionId: number | null
  onSelect: (id: number) => void
}

function SessionChoices({ sessions, selectedSessionId, onSelect }: SessionChoicesProps) {
  if (sessions.length === 0) return <p className="empty-state">Aucune session à afficher.</p>
  return (
    <ul className="session-list session-list--selectable">
      {sessions.map((item) => (
        <li className={selectedSessionId === item.id ? 'session-item session-item--active' : 'session-item'} key={item.id}>
          <div className="session-date-block">
            <strong>{new Date(item.start_at).toLocaleDateString('fr-FR', { day: '2-digit' })}</strong>
            <span>{new Date(item.start_at).toLocaleDateString('fr-FR', { month: 'short' })}</span>
          </div>
          <div className="session-list-copy">
            <strong>{item.subject}</strong>
            <span>{formatDateTime(item.start_at)} – {formatTime(item.end_at)}</span>
            <span className="muted-copy">Salle non gérée par l’API</span>
          </div>
          <button className="button button--quiet" onClick={() => onSelect(item.id)} type="button">
            Voir la session
          </button>
        </li>
      ))}
    </ul>
  )
}

export default SessionChoices
