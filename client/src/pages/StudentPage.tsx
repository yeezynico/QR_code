import { useCallback, useEffect, useMemo, useState } from 'react'
import DashboardLayout from '../components/DashboardLayout'
import type { DashboardSection } from '../components/DashboardLayout'
import QrScanner from '../components/QrScanner'
import SessionList from '../components/SessionList'
import UnavailableNotice from '../components/UnavailableNotice'
import useCurrentTimestamp from '../hooks/useCurrentTimestamp'
import { getMyAttendanceHistory, signAttendance } from '../services/attendance'
import { getErrorMessage } from '../services/api'
import { getSessions, getClass } from '../services/resources'
import type { Attendance, AuthenticatedUser, ClassGroup, Session } from '../types'
import { attendanceLabel, formatDateTime } from '../utils/format'

interface StudentPageProps {
  session: AuthenticatedUser
  onLogout: () => Promise<void>
}

const sections: DashboardSection[] = [
  { id: 'overview', label: 'Vue d’ensemble' },
  { id: 'calendar', label: 'Calendrier' },
  { id: 'attendance', label: 'Émargement' },
]

function StudentPage({ session, onLogout }: StudentPageProps) {
  const [activeSection, setActiveSection] = useState('overview')
  const [sessions, setSessions] = useState<Session[]>([])
  const [history, setHistory] = useState<Attendance[]>([])
  const [classGroup, setClassGroup] = useState<ClassGroup | null>(null)
  const [selectedSession, setSelectedSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const now = useCurrentTimestamp()

  const loadData = useCallback(async () => {
    const [sessionList, attendanceHistory, group] = await Promise.all([
      getSessions(session.token),
      getMyAttendanceHistory(session.token),
      session.user.class_id
        ? getClass(session.token, session.user.class_id)
        : Promise.resolve(null),
    ])
    setSessions(sessionList)
    setHistory(attendanceHistory)
    setClassGroup(group)
  }, [session.token, session.user.class_id])

  useEffect(() => {
    let active = true
    Promise.all([
      getSessions(session.token),
      getMyAttendanceHistory(session.token),
      session.user.class_id
        ? getClass(session.token, session.user.class_id)
        : Promise.resolve(null),
    ])
      .then(([sessionList, attendanceHistory, group]) => {
        if (!active) return
        setSessions(sessionList)
        setHistory(attendanceHistory)
        setClassGroup(group)
      })
      .catch((loadError: unknown) => {
        if (active) setError(getErrorMessage(loadError))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [session.token, session.user.class_id])

  const historyBySession = useMemo(
    () => new Map(history.map((attendance) => [attendance.session_id, attendance])),
    [history],
  )

  const nextSession = useMemo(
    () => sessions.find((item) => new Date(item.start_at).getTime() >= now),
    [sessions, now],
  )

  const signedCount = history.filter((attendance) => attendance.status === 'present').length
  const selectedAttendance = selectedSession
    ? historyBySession.get(selectedSession.id)
    : undefined

  const handleScan = useCallback(async (qrToken: string) => {
    setError('')
    setNotice('')
    await signAttendance(session.token, qrToken)
    setNotice('Votre présence a été enregistrée.')
    try {
      await loadData()
    } catch (refreshError) {
      setError(`Présence enregistrée, mais l’actualisation a échoué : ${getErrorMessage(refreshError)}`)
    }
  }, [loadData, session.token])

  return (
    <DashboardLayout
      activeSection={activeSection}
      onLogout={onLogout}
      onSectionChange={setActiveSection}
      sections={sections}
      user={session.user}
    >
      <div className="page-heading">
        <div>
          <p className="eyebrow">Espace étudiant{classGroup ? ` · ${classGroup.name}` : ''}</p>
          <h1>Bonjour, {session.user.first_name}</h1>
          <p>Retrouvez votre planning et vos émargements.</p>
        </div>
        {nextSession && (
          <div className="next-session-chip">
            <span>Prochain cours</span>
            <strong>{nextSession.subject}</strong>
            <span>{formatDateTime(nextSession.start_at)}</span>
          </div>
        )}
      </div>

      {error && <p className="form-message form-message--error" role="alert">{error}</p>}
      {notice && <p className="form-message form-message--success" role="status">{notice}</p>}
      {isLoading ? (
        <p className="loading-state" role="status">Chargement de votre espace…</p>
      ) : (
        <>
          {activeSection === 'overview' && (
            <div className="content-grid">
              <section className="metric-card">
                <span className="metric-label">Présences signées</span>
                <strong className="metric-value">{signedCount}</strong>
                <span className="metric-caption">Sur votre historique disponible</span>
              </section>
              <section className="metric-card">
                <span className="metric-label">Cours à venir</span>
                <strong className="metric-value">
                  {sessions.filter((item) => new Date(item.start_at).getTime() >= now).length}
                </strong>
                <span className="metric-caption">Dans votre classe</span>
              </section>
              <section className="panel panel--wide">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">Planning</p>
                    <h2>Vos prochains cours</h2>
                  </div>
                  <button className="button button--quiet" onClick={() => setActiveSection('calendar')} type="button">
                    Voir le calendrier
                  </button>
                </div>
                <SessionList
                  sessions={sessions.filter((item) => new Date(item.start_at).getTime() >= now).slice(0, 3)}
                  attendanceBySession={historyBySession}
                  now={now}
                />
              </section>
              <UnavailableNotice title="Messages d’absence indisponibles">
                L’API ne fournit pas encore de messages automatiques d’absence.
              </UnavailableNotice>
            </div>
          )}

          {activeSection === 'calendar' && (
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">Planning de classe</p>
                  <h2>Calendrier des cours</h2>
                </div>
              </div>
              <SessionList
                sessions={sessions}
                attendanceBySession={historyBySession}
                now={now}
                onSelect={setSelectedSession}
              />
              {selectedSession && (
                <section className="session-detail panel" aria-labelledby="student-session-detail">
                  <p className="eyebrow">Détail du cours</p>
                  <h2 id="student-session-detail">{selectedSession.subject}</h2>
                  <p>{formatDateTime(selectedSession.start_at)}</p>
                  <p>Fin : {formatDateTime(selectedSession.end_at)}</p>
                  <p>Salle non gérée par l’API</p>
                  <span className="status-badge">
                    {selectedAttendance
                      ? attendanceLabel(selectedAttendance.status, selectedAttendance.signed_at)
                      : 'Aucun émargement enregistré'}
                  </span>
                </section>
              )}
            </section>
          )}

          {activeSection === 'attendance' && (
            <div className="content-grid content-grid--attendance">
              <QrScanner active onToken={handleScan} />
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">Historique personnel</p>
                    <h2>Mes émargements</h2>
                  </div>
                </div>
                {history.length === 0 ? (
                  <p className="empty-state">Aucun émargement n’est encore enregistré.</p>
                ) : (
                  <ul className="attendance-history">
                    {history.map((attendance) => (
                      <li key={attendance.id}>
                        <div>
                          <strong>{attendance.subject ?? 'Cours'}</strong>
                          <span>{attendance.start_at ? formatDateTime(attendance.start_at) : ''}</span>
                        </div>
                        <span className={`status-badge status-badge--${attendance.status}`}>
                          {attendanceLabel(attendance.status, attendance.signed_at)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  )
}

export default StudentPage
