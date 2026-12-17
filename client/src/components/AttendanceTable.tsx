import type { Attendance } from '../types'
import { attendanceLabel, formatDateTime } from '../utils/format'

interface AttendanceTableProps {
  attendances: Attendance[]
  showStudent: boolean
}

function AttendanceTable({ attendances, showStudent }: AttendanceTableProps) {
  if (attendances.length === 0) {
    return <p className="empty-state">Aucune ligne d’émargement n’est disponible pour cette session.</p>
  }

  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            {showStudent && <th scope="col">Étudiant</th>}
            <th scope="col">Statut</th>
            <th scope="col">Heure de signature</th>
          </tr>
        </thead>
        <tbody>
          {attendances.map((attendance) => (
            <tr key={attendance.id}>
              {showStudent && (
                <th scope="row">
                  {attendance.first_name} {attendance.last_name}
                </th>
              )}
              <td>
                <span className={`status-badge status-badge--${attendance.status}`}>
                  {attendanceLabel(attendance.status, attendance.signed_at)}
                </span>
              </td>
              <td>{attendance.signed_at ? formatDateTime(attendance.signed_at) : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default AttendanceTable
