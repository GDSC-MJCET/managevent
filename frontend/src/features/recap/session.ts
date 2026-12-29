import type { UserRole } from './types'

const TOKEN_KEY = 'managevent_token'
const ROLE_KEY = 'managevent_role'
const MOCK_KEY = 'managevent_recap_mock'

export function getAuthToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function getViewerRole(): UserRole {
  try {
    const raw = window.localStorage.getItem(ROLE_KEY)
    if (raw === 'club_admin' || raw === 'super_admin' || raw === 'student') {
      return raw
    }
  } catch {
    // ignore storage errors
  }
  return 'club_admin'
}

export function setViewerRole(role: UserRole): void {
  try {
    window.localStorage.setItem(ROLE_KEY, role)
  } catch {
    // ignore storage errors
  }
}

/**
 * Defaults to mock mode when no real JWT is present in localStorage so
 * teammates can preview AD-05..AD-07 before AL-09 login UI merges.
 */
export function isRecapMockMode(): boolean {
  try {
    const override = window.localStorage.getItem(MOCK_KEY)
    if (override === 'true') return true
    if (override === 'false') return false
  } catch {
    // ignore storage errors
  }
  return !getAuthToken()
}

export function setRecapMockMode(enabled: boolean): void {
  try {
    window.localStorage.setItem(MOCK_KEY, String(enabled))
  } catch {
    // ignore storage errors
  }
}
