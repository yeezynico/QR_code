export type Role = 'admin' | 'teacher' | 'student'

export interface User {
  id: number
  first_name: string
  last_name: string
  email: string
  role: Role
  class_id: number | null
}

export interface ClassGroup {
  id: number
  name: string
}

export interface Session {
  id: number
  subject: string
  teacher_id: number
  class_id: number
  start_at: string
  end_at: string
}

export type AttendanceStatus = 'present' | 'absent' | 'late'

export interface Attendance {
  id: number
  session_id: number
  student_id: number
  status: AttendanceStatus
  signed_at: string | null
  first_name?: string
  last_name?: string
  subject?: string
  start_at?: string
  end_at?: string
}

export interface QrCodePayload {
  session_id: number
  token: string
  expires_at: string
}

export interface AuthenticatedUser {
  token: string
  user: User
}
