interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  token?: string
  body?: unknown
  signal?: AbortSignal
}

export class ApiError extends Error {
  public readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function apiRequest<T>(
  path: string,
  options?: ApiRequestOptions,
): Promise<T>
export async function apiRequest(
  path: string,
  options?: ApiRequestOptions,
): Promise<void>
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T | void> {
  const headers = new Headers({ Accept: 'application/json' })
  if (options.token) headers.set('Authorization', `Bearer ${options.token}`)

  const request: RequestInit = {
    method: options.method ?? 'GET',
    headers,
    signal: options.signal,
  }

  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
    request.body = JSON.stringify(options.body)
  }

  const response = await fetch(`/api${path}`, request)
  if (response.status === 204) return

  const text = await response.text()
  let payload: unknown

  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      throw new ApiError(response.status, 'Le serveur a renvoyé une réponse invalide.')
    }
  }

  if (!response.ok) {
    const message =
      typeof payload === 'object' &&
      payload !== null &&
      'error' in payload &&
      typeof payload.error === 'string'
        ? payload.error
        : `La requête a échoué (HTTP ${response.status}).`
    throw new ApiError(response.status, message)
  }

  if (payload === undefined) {
    throw new ApiError(response.status, 'Le serveur a renvoyé une réponse vide.')
  }

  return payload as T
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  return 'Une erreur inattendue est survenue.'
}
