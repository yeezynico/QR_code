import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import AttendanceTable from '../components/AttendanceTable'
import DashboardLayout from '../components/DashboardLayout'
import SessionChoices from '../components/SessionChoices'
import type { DashboardSection } from '../components/DashboardLayout'
import UnavailableNotice from '../components/UnavailableNotice'
import { getSessionAttendances, getSessionQrCode } from '../services/attendance'
import { getErrorMessage } from '../services/api'
import { createSession, getClass, getSessions, getUsers } from '../services/resources'
import useCurrentTimestamp from '../hooks/useCurrentTimestamp'
import type { Attendance, AuthenticatedUser, ClassGroup, QrCodePayload, Session, User } from '../types'
import { formatDateTime, toLocalDateTimeInput } from '../utils/format'

interface TeacherPageProps {
  session: AuthenticatedUser
  onLogout: () => Promise<void>
}

const sections: DashboardSection[] = [
  { id: 'overview', label: 'Vue d’ensemble' },
  { id: 'students', label: 'Étudiants' },
  { id: 'sessions', label: 'Sessions' },
  { id: 'attendance', label: 'Présences' },
  { id: 'calendar', label: 'Calendrier' },
]

function TeacherPage({ session, onLogout }: TeacherPageProps) {
  const [activeSection, setActiveSection] = useState('overview')
  const [sessions, setSessions] = useState<Session[]>([])
  const [students, setStudents] = useState<User[]>([])
  const [classGroup, setClassGroup] = useState<ClassGroup | null>(null)
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null)
  const [attendances, setAttendances] = useState<Attendance[]>([])
  const [qrCode, setQrCode] = useState<QrCodePayload | null>(null)
  const now = useCurrentTimestamp()
  const [isLoading, setIsLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [actionMessage, setActionMessage] = useState('')
  const [isCreatingSession, setIsCreatingSession] = useState(false)
  const [subject, setSubject] = useState('')
  const [startAt, setStartAt] = useState(() => toLocalDateTimeInput(new Date(Date.now() + 60 * 60 * 1000)))
  const [endAt, setEndAt] = useState(() => toLocalDateTimeInput(new Date(Date.now() + 3 * 60 * 60 * 1000)))

  const loadData = useCallback(async () => {
    if (session.user.class_id === null) {
      throw new Error('Ce compte intervenant n’est associé à aucune classe.')
    }
    const [sessionList, userList, group] = await Promise.all([
      getSessions(session.token),
      getUsers(session.token),
      getClass(session.token, session.user.class_id),
    ])
    return { sessionList, userList, group }
  }, [session.token, session.user.class_id])

  useEffect(() => {
    let active = true
    loadData()
      .then(({ sessionList, userList, group }) => {
        if (!active) return
        setSessions(sessionList)
        setStudents(userList)
        setClassGroup(group)
        setSelectedSessionId((current) => current ?? sessionList[0]?.id ?? null)
      })
      .catch((error: unknown) => {
        if (active) setPageError(getErrorMessage(error))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [loadData])

  useEffect(() => {
    if (selectedSessionId === null) {
      return
    }
    let active = true
    getSessionAttendances(session.token, selectedSessionId)
      .then((rows) => {
        if (active) setAttendances(rows)
      })
      .catch((error: unknown) => {
        if (active) setPageError(getErrorMessage(error))
      })
    return () => {
      active = false
    }
  }, [selectedSessionId, session.token])

  const selectedSession = useMemo(
    () => sessions.find((item) => item.id === selectedSessionId) ?? null,
    [sessions, selectedSessionId],
  )

  const upcomingSessions = sessions.filter((item) => new Date(item.start_at).getTime() >= now)

  const refreshQrCode = useCallback(async () => {
    if (selectedSessionId === null) return
    setPageError('')
    setActionMessage('')
    try {
      const code = await getSessionQrCode(session.token, selectedSessionId)
      setQrCode(code)
      const rows = await getSessionAttendances(session.token, selectedSessionId)
      setAttendances(rows)
      setActionMessage('Le QR code est prêt. Il expire au bout de 5 minutes.')
    } catch (error) {
      setPageError(getErrorMessage(error))
    }
  }, [selectedSessionId, session.token])

  useEffect(() => {
    if (!qrCode || selectedSessionId === null) return
    const expiresIn = new Date(qrCode.expires_at).getTime() - Date.now()
    if (expiresIn <= 0) return
    const timer = window.setTimeout(() => {
      void refreshQrCode()
    }, expiresIn + 100)
    return () => window.clearTimeout(timer)
  }, [qrCode, refreshQrCode, selectedSessionId])

  async function handleCreateSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPageError('')
    setActionMessage('')
    setIsCreatingSession(true)
    try {
      const created = await createSession(session.token, {
        subject: subject.trim(),
        start_at: new Date(startAt).toISOString(),
        end_at: new Date(endAt).toISOString(),
      })
      setSessions((current) => [...current, created].sort(
        (left, right) => new Date(left.start_at).getTime() - new Date(right.start_at).getTime(),
      ))
      setSelectedSessionId(created.id)
      setSubject('')
      setActionMessage('La session a été créée.')
    } catch (error) {
      setPageError(getErrorMessage(error))
    } finally {
      setIsCreatingSession(false)
    }
  }

  function handleSelectSession(id: number) {
    setSelectedSessionId(id)
    setQrCode(null)
    setActionMessage('')
    setPageError('')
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
          <p className="eyebrow">Espace intervenant{classGroup ? ` · ${classGroup.name}` : ''}</p>
          <h1>Bonjour, {session.user.first_name}</h1>
          <p>Préparez vos sessions et suivez les émargements de votre classe.</p>
        </div>
        <div className="heading-stat">
          <strong>{students.length}</strong>
          <span>étudiants dans votre classe</span>
        </div>
      </div>

      {pageError && <p className="form-message form-message--error" role="alert">{pageError}</p>}
      {actionMessage && <p className="form-message form-message--success" role="status">{actionMessage}</p>}

      {isLoading ? (
        <p className="loading-state" role="status">Chargement de votre espace…</p>
      ) : (
        <>
          {activeSection === 'overview' && (
            <div className="content-grid">
              <section className="metric-card">
                <span className="metric-label">Sessions prévues</span>
                <strong className="metric-value">{upcomingSessions.length}</strong>
                <span className="metric-caption">À venir pour votre classe</span>
              </section>
              <section className="metric-card">
                <span className="metric-label">Étudiants</span>
                <strong className="metric-value">{students.length}</strong>
                <span className="metric-caption">{classGroup?.name ?? 'Classe non renseignée'}</span>
              </section>
              <section className="panel panel--wide">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">À venir</p>
                    <h2>Prochaines sessions</h2>
                  </div>
                  <button className="button button--quiet" onClick={() => setActiveSection('sessions')} type="button">
                    Gérer les sessions
                  </button>
                </div>
                <SessionChoices
                  sessions={upcomingSessions.slice(0, 3)}
                  selectedSessionId={selectedSessionId}
                  onSelect={handleSelectSession}
                />
              </section>
              <UnavailableNotice title="Fonctions de présence non modifiables">
                La modification des statuts est en attente d’une décision de droits dans la documentation du projet.
              </UnavailableNotice>
            </div>
          )}

          {activeSection === 'sessions' && (
            <div className="content-grid">
              <section className="panel panel--wide">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">Planification</p>
                    <h2>Créer une session</h2>
                  </div>
                </div>
                <form className="session-form" onSubmit={handleCreateSession}>
                  <label htmlFor="session-subject">Nom de la formation</label>
                  <input
                    id="session-subject"
                    onChange={(event) => setSubject(event.target.value)}
                    required
                    value={subject}
                  />
                  <div className="form-row">
                    <div>
                      <label htmlFor="session-start">Début</label>
                      <input
                        id="session-start"
                        onChange={(event) => setStartAt(event.target.value)}
                        required
                        type="datetime-local"
                        value={startAt}
                      />
                    </div>
                    <div>
                      <label htmlFor="session-end">Fin</label>
                      <input
                        id="session-end"
                        onChange={(event) => setEndAt(event.target.value)}
                        required
                        type="datetime-local"
                        value={endAt}
                      />
                    </div>
                  </div>
                  <UnavailableNotice title="Salle non gérée">
                    Le modèle actuel des sessions ne contient pas de champ pour la salle.
                  </UnavailableNotice>
                  <button className="button button--primary" disabled={isCreatingSession} type="submit">
                    {isCreatingSession ? 'Création…' : 'Créer la session'}
                  </button>
                </form>
              </section>
              <section className="panel panel--wide">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">Votre planning</p>
                    <h2>Sessions de la classe</h2>
                  </div>
                </div>
                <SessionChoices
                  sessions={sessions}
                  selectedSessionId={selectedSessionId}
                  onSelect={handleSelectSession}
                />
              </section>
            </div>
          )}

          {activeSection === 'students' && (
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">{classGroup?.name ?? 'Votre classe'}</p>
                  <h2>Liste des étudiants</h2>
                </div>
                <span className="panel-count">{students.length}</span>
              </div>
              {students.length === 0 ? (
                <p className="empty-state">Aucun étudiant n’est associé à cette classe.</p>
              ) : (
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th scope="col">Nom</th>
                        <th scope="col">Adresse e-mail</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((student) => (
                        <tr key={student.id}>
                          <th scope="row">{student.first_name} {student.last_name}</th>
                          <td>{student.email}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {activeSection === 'attendance' && (
            <div className="content-grid">
              <section className="panel panel--wide">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">Feuille de présence</p>
                    <h2>{selectedSession?.subject ?? 'Sélectionnez une session'}</h2>
                    {selectedSession && <p>{formatDateTime(selectedSession.start_at)}</p>}
                  </div>
                  <label className="select-label" htmlFor="attendance-session">
                    Session
                    <select
                      id="attendance-session"
                      onChange={(event) => handleSelectSession(Number(event.target.value))}
                      value={selectedSessionId ?? ''}
                    >
                      <option disabled value="">Choisir une session</option>
                      {sessions.map((item) => (
                        <option key={item.id} value={item.id}>{item.subject} · {formatDateTime(item.start_at)}</option>
                      ))}
                    </select>
                  </label>
                </div>
                {selectedSession && (
                  <div className="qr-workspace">
                    <div className="qr-panel">
                      {qrCode && new Date(qrCode.expires_at).getTime() > now ? (
                        <>
                          <QRCodeSVG className="qr-image" value={qrCode.token} title="QR code d’émargement" />
                          <strong>Faites scanner ce code par les étudiants</strong>
                          <span>Expire à {formatDateTime(qrCode.expires_at)}</span>
                        </>
                      ) : (
                        <>
                          <div className="qr-placeholder" aria-hidden="true">QR</div>
                          <strong>{qrCode ? 'Le QR code a expiré' : 'QR code non lancé'}</strong>
                          <span>Un code valide 5 minutes sera généré par le serveur.</span>
                        </>
                      )}
                      <button className="button button--primary" onClick={() => void refreshQrCode()} type="button">
                        {qrCode ? 'Actualiser le QR code' : 'Lancer le QR code'}
                      </button>
                    </div>
                    <div className="attendance-sheet">
                      <div className="panel-heading">
                        <div>
                          <h3>Étudiants</h3>
                          <p>{attendances.length} ligne(s) dans la feuille</p>
                        </div>
                        <button className="button button--quiet" disabled title="La correction des statuts est à décider dans les droits du projet." type="button">
                          Valider les statuts
                        </button>
                      </div>
                      <AttendanceTable attendances={attendances} showStudent />
                      <UnavailableNotice title="Signature de l’intervenant non disponible">
                        Le back-end ne stocke pas encore la signature dessinée ni les commentaires.
                      </UnavailableNotice>
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}

          {activeSection === 'calendar' && (
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">{classGroup?.name ?? 'Votre classe'}</p>
                  <h2>Calendrier des cours</h2>
                </div>
              </div>
              <SessionChoices
                sessions={sessions}
                selectedSessionId={selectedSessionId}
                onSelect={(id) => {
                  handleSelectSession(id)
                  setActiveSection('attendance')
                }}
              />
            </section>
          )}
        </>
      )}
    </DashboardLayout>
  )
}

export default TeacherPage
