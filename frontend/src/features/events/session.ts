/**
 * Temporary stand-in for Ali's AuthContext (AL-09). Swap these two functions when it lands.
 */
export function currentClubId(): string {
  return (import.meta.env.VITE_CLUB_ID as string | undefined) ?? 'club-gdsc'
}

export function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = {}
  const token = localStorage.getItem('token')
  if (token) headers.Authorization = `Bearer ${token}`
  return headers
}
