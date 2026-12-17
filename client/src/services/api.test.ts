import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiRequest } from './api'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('apiRequest', () => {
  it('envoie le jeton Bearer et sérialise le corps JSON', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      text: async () => JSON.stringify({ id: 3 }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await apiRequest<{ id: number }>('/sessions', {
      method: 'POST',
      token: 'fake-token',
      body: { subject: 'Atelier test' },
    })

    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    const headers = new Headers(options.headers)
    expect(fetchMock).toHaveBeenCalledWith('/api/sessions', expect.any(Object))
    expect(headers.get('Authorization')).toBe('Bearer fake-token')
    expect(headers.get('Content-Type')).toBe('application/json')
    expect(options.body).toBe(JSON.stringify({ subject: 'Atelier test' }))
    expect(result).toEqual({ id: 3 })
  })

  it('remonte le message et le statut d’une erreur HTTP', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      status: 403,
      ok: false,
      text: async () => JSON.stringify({ error: 'Accès interdit.' }),
    }))

    await expect(apiRequest('/sessions')).rejects.toMatchObject({
      name: 'ApiError',
      status: 403,
      message: 'Accès interdit.',
    } satisfies Partial<ApiError>)
  })

  it('signale une réponse JSON invalide', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      text: async () => '<html>Not JSON</html>',
    }))

    await expect(apiRequest('/sessions')).rejects.toThrow('Le serveur a renvoyé une réponse invalide.')
  })
})
