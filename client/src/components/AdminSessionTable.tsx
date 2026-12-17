import type { Session, User } from '../types'
import { formatDateTime, formatTime, formatUserName } from '../utils/format'

interface AdminSessionTableProps {
  sessions: Session[]
  classes: Map<number, string>
  teachers: Map<number, User>
  onSelect: (id: number) => void
}

function AdminSessionTable({ sessions, classes, teachers, onSelect }: AdminSessionTableProps) {
  if (sessions.length === 0) return <p className="empty-state">Aucune session à afficher.</p>
  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">Formation</th>
            <th scope="col">Intervenant</th>
            <th scope="col">Promotion</th>
            <th scope="col">Date et heure</th>
            <th scope="col">Salle</th>
            <th scope="col"><span className="visually-hidden">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {sessions.map((item) => (
            <tr key={item.id}>
              <th scope="row">{item.subject}</th>
              <td>{formatUserName(teachers.get(item.teacher_id))}</td>
              <td>{classes.get(item.class_id) ?? '—'}</td>
              <td>{formatDateTime(item.start_at)} – {formatTime(item.end_at)}</td>
              <td><span className="muted-copy">Non gérée</span></td>
              <td>
                <button className="button button--quiet" onClick={() => onSelect(item.id)} type="button">
                  Feuille
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default AdminSessionTable
