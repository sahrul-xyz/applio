import { afterEach, describe, expect, it, vi } from 'vitest'
import { API_URL, apiRequest } from './api.js'

function jsonResponse(status, body) {
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => (body === undefined ? '' : JSON.stringify(body)),
  }
}

describe('apiRequest', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('sends cookie credentials and CSRF header without an Authorization header', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse(200, { success: true, data: { id: 1 } }))

    const result = await apiRequest('/applications')

    expect(result.data).toEqual({ id: 1 })
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe(`${API_URL}/applications`)
    expect(options.credentials).toBe('include')
    expect(options.headers['X-Requested-With']).toBe('XMLHttpRequest')
    expect(options.headers.Authorization).toBeUndefined()
  })

  it('does not retry or refresh after a 401', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse(401, { success: false, message: 'Unauthorized' }))

    await expect(apiRequest('/auth/me')).rejects.toMatchObject({ status: 401 })
    expect(fetchMock).toHaveBeenCalledTimes(1)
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
