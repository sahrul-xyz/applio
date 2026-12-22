import { afterEach, describe, expect, it, vi } from 'vitest'
import { API_URL } from './api.js'

describe('authClient', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.resetModules()
  })

  it('calls Better Auth under /api/v1/auth with credentials', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ url: 'https://accounts.google.com' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)
    vi.resetModules()
    const { authClient } = await import('./authClient.js')

    await authClient.signIn.social({ provider: 'google', callbackURL: 'http://localhost:5173/dashboard' })

    const [url, options] = fetchMock.mock.calls[0]
    expect(String(url)).toBe(`${API_URL}/auth/sign-in/social`)
    expect(options.credentials).toBe('include')
  })
})
