import { apiRequest } from './api'
import type { AuthenticatedUser, ClassGroup, Session, User } from '../types'

interface LoginCredentials {
  email: string
  password: string
}

interface CreateSessionInput {
  subject: string
  start_at: string
  end_at: string
}

export function logIn(credentials: LoginCredentials): Promise<AuthenticatedUser> {
  return apiRequest<AuthenticatedUser>('/auth/login', {
    method: 'POST',
    body: credentials,
  })
}

export function logOut(token: string): Promise<void> {
  return apiRequest('/auth/logout', { method: 'POST', token })
}

export function getUsers(token: string): Promise<User[]> {
  return apiRequest<User[]>('/users', { token })
}

export function getClasses(token: string): Promise<ClassGroup[]> {
  return apiRequest<ClassGroup[]>('/classes', { token })
}

export function getClass(token: string, classId: number): Promise<ClassGroup> {
  return apiRequest<ClassGroup>(`/classes/${classId}`, { token })
}

export function getSessions(token: string): Promise<Session[]> {
  return apiRequest<Session[]>('/sessions', { token })
}

export function createSession(
  token: string,
  session: CreateSessionInput,
): Promise<Session> {
  return apiRequest<Session>('/sessions', {
    method: 'POST',
    token,
    body: session,
  })
}
