import { useEffect, useMemo, useState } from 'react'
import AttendanceTable from '../components/AttendanceTable'
import AdminSessionTable from '../components/AdminSessionTable'
import AdminUserTable from '../components/AdminUserTable'
import DashboardLayout from '../components/DashboardLayout'
import type { DashboardSection } from '../components/DashboardLayout'
import UnavailableNotice from '../components/UnavailableNotice'
import { getSessionAttendances } from '../services/attendance'
import { getErrorMessage } from '../services/api'
import { getClasses, getSessions, getUsers } from '../services/resources'
import type { Attendance, AuthenticatedUser, ClassGroup, Session, User } from '../types'
import { formatDateTime, formatTime, formatUserName } from '../utils/format'

interface AdminPageProps {
  session: AuthenticatedUser
  onLogout: () => Promise<void>
}

const sections: DashboardSection[] = [
  { id: 'overview', label: 'Vue d’ensemble' },
  { id: 'users', label: 'Utilisateurs' },
  { id: 'classes', label: 'Classes' },
  { id: 'attendance', label: 'Émargements' },
  { id: 'calendar', label: 'Calendrier' },
  { id: 'history', label: 'Historique' },
]

function AdminPage({ session, onLogout }: AdminPageProps) {
  const [activeSection, setActiveSection] = useState('overview')
  const [users, setUsers] = useState<User[]>([])
  const [classes, setClasses] = useState<ClassGroup[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null)
  const [selectedClassId, setSelectedClassId] = useState('all')
  const [attendances, setAttendances] = useState<Attendance[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingAttendance, setIsLoadingAttendance] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      getUsers(session.token),
      getClasses(session.token),
      getSessions(session.token),
    ])
      .then(([userList, classList, sessionList]) => {
        if (!active) return
        setUsers(userList)
        setClasses(classList)
        setSessions(sessionList)
        setIsLoadingAttendance(sessionList.length > 0)
        setSelectedSessionId((current) => current ?? sessionList[0]?.id ?? null)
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
  }, [session.token])

  useEffect(() => {
    if (selectedSessionId === null) {
      return
    }
    let active = true
    getSessionAttendances(session.token, selectedSessionId)
      .then((rows) => {
        if (active) setAttendances(rows)
      })
      .catch((loadError: unknown) => {
        if (active) setError(getErrorMessage(loadError))
      })
      .finally(() => {
        if (active) setIsLoadingAttendance(false)
      })
    return () => {
      active = false
    }
  }, [selectedSessionId, session.token])

  const selectedSession = sessions.find((item) => item.id === selectedSessionId) ?? null
  const classById = useMemo(() => new Map(classes.map((item) => [item.id, item.name])), [classes])
  const userById = useMemo(() => new Map(users.map((item) => [item.id, item])), [users])
  const teachers = users.filter((user) => user.role === 'teacher')
  const students = users.filter((user) => user.role === 'student')
  const filteredSessions = selectedClassId === 'all'
    ? sessions
    : sessions.filter((item) => item.class_id === Number(selectedClassId))

  function selectSession(id: number) {
    if (id !== selectedSessionId) setIsLoadingAttendance(true)
    setSelectedSessionId(id)
    setError('')
    setActiveSection('attendance')
  }

  function handleSessionChange(id: number) {
    if (id !== selectedSessionId) setIsLoadingAttendance(true)
    setSelectedSessionId(id)
    setError('')
  }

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
          <p className="eyebrow">Administration</p>
          <h1>Vue d’ensemble</h1>
          <p>Consultez les classes, les utilisateurs et les feuilles d’émargement.</p>
        </div>
        <div className="heading-stat">
          <strong>{sessions.length}</strong>
          <span>sessions référencées</span>
        </div>
      </div>

      {error && <p className="form-message form-message--error" role="alert">{error}</p>}
      {isLoading ? (
        <p className="loading-state" role="status">Chargement des données…</p>
      ) : (
        <>
          {activeSection === 'overview' && (
            <div className="content-grid">
              <section className="metric-card">
                <span className="metric-label">Intervenants</span>
                <strong className="metric-value">{teachers.length}</strong>
                <span className="metric-caption">Comptes actifs</span>
              </section>
              <section className="metric-card">
                <span className="metric-label">Étudiants</span>
                <strong className="metric-value">{students.length}</strong>
                <span className="metric-caption">Dans toutes les classes</span>
              </section>
              <section className="metric-card">
                <span className="metric-label">Classes</span>
                <strong className="metric-value">{classes.length}</strong>
                <span className="metric-caption">Promotions référencées</span>
              </section>
              <section className="panel panel--wide">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">Dernières sessions</p>
                    <h2>Feuilles d’émargement</h2>
                  </div>
                  <button className="button button--quiet" onClick={() => setActiveSection('attendance')} type="button">
                    Toutes les feuilles
                  </button>
                </div>
                <AdminSessionTable
                  classes={classById}
                  sessions={sessions.slice(0, 5)}
                  teachers={userById}
                  onSelect={selectSession}
                />
              </section>
            </div>
          )}

          {activeSection === 'users' && (
            <div className="content-grid">
              <AdminUserTable title="Intervenants" users={teachers} classes={classById} />
              <AdminUserTable title="Étudiants" users={students} classes={classById} />
            </div>
          )}

          {activeSection === 'classes' && (
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">Promotions</p>
                  <h2>Liste des classes</h2>
                </div>
                <span className="panel-count">{classes.length}</span>
              </div>
              {classes.length === 0 ? (
                <p className="empty-state">Aucune classe n’est enregistrée.</p>
              ) : (
                <ul className="class-grid">
                  {classes.map((group) => (
                    <li key={group.id}>
                      <span className="class-mark" aria-hidden="true">C</span>
                      <div>
                        <strong>{group.name}</strong>
                        <span>Classe / promotion</span>
                      </div>
                      <span>{sessions.filter((item) => item.class_id === group.id).length} sessions</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {activeSection === 'attendance' && (
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">Consultation</p>
                  <h2>Feuille d’émargement</h2>
                </div>
                <label className="select-label" htmlFor="admin-session">
                  Session
                  <select
                    id="admin-session"
                    onChange={(event) => {
                      handleSessionChange(Number(event.target.value))
                    }}
                    value={selectedSessionId ?? ''}
                  >
                    <option disabled value="">Choisir une session</option>
                    {sessions.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.subject} · {formatDateTime(item.start_at)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {selectedSession && (
                <div className="session-summary">
                  <div>
                    <span>Formation</span>
                    <strong>{selectedSession.subject}</strong>
                  </div>
                  <div>
                    <span>Intervenant</span>
                    <strong>{formatUserName(userById.get(selectedSession.teacher_id))}</strong>
                  </div>
                  <div>
                    <span>Classe</span>
                    <strong>{classById.get(selectedSession.class_id) ?? 'Non renseignée'}</strong>
                  </div>
                  <div>
                    <span>Horaire</span>
                    <strong>{formatDateTime(selectedSession.start_at)} – {formatTime(selectedSession.end_at)}</strong>
                  </div>
                </div>
              )}
              <UnavailableNotice title="Salle, signature intervenant et commentaires indisponibles">
                Ces champs ne sont pas fournis par le modèle ni par l’API actuels.
              </UnavailableNotice>
              <div className="panel-heading attendance-actions">
                <h3>Présences des étudiants</h3>
                <button className="button button--quiet" disabled title="La correction des statuts est encore à décider dans les droits du projet." type="button">
                  Modifier les statuts
                </button>
              </div>
              {isLoadingAttendance ? (
                <p className="loading-state" role="status">Chargement de la feuille…</p>
              ) : (
                <AttendanceTable attendances={attendances} showStudent />
              )}
            </section>
          )}

          {activeSection === 'calendar' && (
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">Calendrier des promotions</p>
                  <h2>Sessions passées et à venir</h2>
                </div>
                <label className="select-label" htmlFor="admin-class">
                  Promotion
                  <select id="admin-class" onChange={(event) => setSelectedClassId(event.target.value)} value={selectedClassId}>
                    <option value="all">Toutes les classes</option>
                    {classes.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
                  </select>
                </label>
              </div>
              <AdminSessionTable
                classes={classById}
                sessions={filteredSessions}
                teachers={userById}
                onSelect={selectSession}
              />
            </section>
          )}

          {activeSection === 'history' && (
            <div className="content-grid">
              <UnavailableNotice title="Historique consolidé indisponible">
                L’API admin permet de consulter les présences session par session, mais ne propose pas encore d’historique global par étudiant.
              </UnavailableNotice>
              <UnavailableNotice title="Présences des intervenants non enregistrées">
                Le modèle actuel ne contient pas de feuille de présence ni de signature pour les intervenants.
              </UnavailableNotice>
              <section className="panel panel--wide">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">Données disponibles</p>
                    <h2>Consulter une session</h2>
                  </div>
                  <button className="button button--primary" onClick={() => setActiveSection('attendance')} type="button">
                    Ouvrir les feuilles
                  </button>
                </div>
                <p className="muted-copy">
                  Les statuts existants sont consultables dans la feuille de chaque session.
                </p>
              </section>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  )
}

export default AdminPage
