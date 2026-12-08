import { apiRequest, clearSessionToken, setSessionToken } from './apiClient'
import type { UserRole } from '../components/AppShell'

export type AuthUser = {
  id: string
  name: string
  email: string
  role: UserRole
  department?: string
  employeeNumber?: string
}

type AuthResponse = { success: true; user: AuthUser; token?: string }

export async function login(input: { email: string; password: string }) {
  const result = await apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  setSessionToken(result.token)
  return result
}

export async function register(input: {
  name: string
  email: string
  password: string
  role: 'teacher' | 'student'
  department?: string
  employeeNumber?: string
}) {
  const result = await apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  setSessionToken(result.token)
  return result
}

export async function currentUser() {
  return apiRequest<{ success: true; user: AuthUser }>('/auth/me')
}

export async function updateProfile(input: { name?: string; department?: string; employeeNumber?: string }) {
  return apiRequest<{ success: true; user: AuthUser }>('/auth/profile', {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export async function changePassword(input: { currentPassword: string; newPassword: string }) {
  return apiRequest<{ success: true; message: string }>('/auth/password', {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export async function logout() {
  try {
    return await apiRequest<{ success: true }>('/auth/logout', { method: 'POST' })
  } finally {
    clearSessionToken()
  }
}
