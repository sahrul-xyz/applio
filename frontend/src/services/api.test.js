import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { API_URL, apiRequest, setAccessToken } from './api.js'

function jsonResponse(status, body) {
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => (body === undefined ? '' : JSON.stringify(body)),
  }
}

describe('apiRequest', () => {
  beforeEach(() => {
    setAccessToken(null)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('sends cookie credentials, CSRF header, and bearer token', async () => {
    setAccessToken('access-1')
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse(200, { success: true, data: { id: 1 } }))

    const result = await apiRequest('/applications')

    expect(result.data).toEqual({ id: 1 })
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe(`${API_URL}/applications`)
    expect(options.credentials).toBe('include')
    expect(options.headers['X-Requested-With']).toBe('XMLHttpRequest')
    expect(options.headers.Authorization).toBe('Bearer access-1')
  })

  it('refreshes the access token once and retries after a 401', async () => {
    setAccessToken('expired')
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse(401, { success: false, message: 'Expired' }))
      .mockResolvedValueOnce(
        jsonResponse(200, { success: true, data: { accessToken: 'fresh' } }),
      )
      .mockResolvedValueOnce(jsonResponse(200, { success: true, data: { id: 1 } }))

    const result = await apiRequest('/auth/me')

    expect(result.data).toEqual({ id: 1 })
    expect(fetchMock).toHaveBeenCalledTimes(3)
    const [refreshUrl, refreshOptions] = fetchMock.mock.calls[1]
    expect(refreshUrl).toBe(`${API_URL}/auth/refresh`)
    expect(refreshOptions).toMatchObject({ method: 'POST', credentials: 'include' })
    expect(refreshOptions.headers['X-Requested-With']).toBe('XMLHttpRequest')
    const [, retryOptions] = fetchMock.mock.calls[2]
    expect(retryOptions.headers.Authorization).toBe('Bearer fresh')
  })

  it('throws a structured error for failed requests', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(422, {
        success: false,
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        errors: [{ field: 'company_name', message: 'Company name is required' }],
      }),
    )

    await expect(apiRequest('/applications', { method: 'POST', body: {} })).rejects.toMatchObject({
      status: 422,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
      errors: [{ field: 'company_name', message: 'Company name is required' }],
    })
  })

  it('returns null for 204 responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(204))

    await expect(apiRequest('/interviews/1', { method: 'DELETE' })).resolves.toBeNull()
  })
})
