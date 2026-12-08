export const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')
export const apiUrl = (path: string) => `${apiBaseUrl}/api/v1${path}`

const TOKEN_STORAGE_KEY = 'tech_mate_session_token'

type UnauthorizedListener = () => void
let unauthorizedListener: UnauthorizedListener | null = null

export function setUnauthorizedListener(listener: UnauthorizedListener | null) {
  unauthorizedListener = listener
}

export function getSessionToken(): string {
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

export function setSessionToken(token: string | undefined) {
  if (!token) return
  try {
    window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token)
  } catch {
    // Ignore storage quota or restricted storage errors; HttpOnly cookie remains active.
  }
}

export function clearSessionToken() {
  try {
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // Ignore restricted storage errors.
  }
}

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getSessionToken()
  let response: Response
  try {
    response = await fetch(apiUrl(path), {
      ...options,
      credentials: 'include',
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    })
  } catch {
    throw new ApiError('Cannot reach the Tech Mate service. Check that the backend is running.', 0)
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    if (response.status === 502 || response.status === 503) {
      throw new ApiError('The Tech Mate API is unavailable. Start the backend and check the API URL or Vite proxy settings.', response.status)
    }
    throw new ApiError(`The service returned an invalid response (${response.status}).`, response.status)
  }

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/login') && !path.startsWith('/auth/register')) {
      clearSessionToken()
      unauthorizedListener?.()
    }
    const message = typeof payload === 'object' && payload !== null && 'message' in payload && typeof payload.message === 'string'
      ? payload.message
      : `The request failed (${response.status}).`
    throw new ApiError(message, response.status)
  }
  return payload as T
}
