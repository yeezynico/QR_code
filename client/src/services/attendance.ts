import { apiRequest } from './api'
import type { Attendance, QrCodePayload } from '../types'

export function getMyAttendanceHistory(token: string): Promise<Attendance[]> {
  return apiRequest<Attendance[]>('/users/me/attendances', { token })
}

export function getSessionAttendances(
  token: string,
  sessionId: number,
): Promise<Attendance[]> {
  return apiRequest<Attendance[]>(`/sessions/${sessionId}/attendances`, { token })
}

export function getSessionQrCode(
  token: string,
  sessionId: number,
): Promise<QrCodePayload> {
  return apiRequest<QrCodePayload>(`/sessions/${sessionId}/qr-code`, { token })
}

export function signAttendance(token: string, qrToken: string): Promise<Attendance> {
  return apiRequest<Attendance>('/attendances', {
    method: 'POST',
    token,
    body: { token: qrToken },
  })
}
