/**
 * LOCAL-ONLY login with a fixed username/password. This is NOT real security:
 * the credentials are visible in the app code and the data lives in this
 * browser. Real authentication (Supabase Auth + Row Level Security) must
 * replace this before the app is put online.
 */
const SESSION_KEY = 'krushna:session'
const SESSION_MS = 12 * 60 * 60 * 1000
const USERNAME = 'admin'
const PASSWORD = 'admin'

export function login(username: string, password: string): boolean {
  if (username.trim() !== USERNAME || password !== PASSWORD) return false
  sessionStorage.setItem(SESSION_KEY, String(Date.now() + SESSION_MS))
  return true
}

export function isLoggedIn(): boolean {
  const exp = Number(sessionStorage.getItem(SESSION_KEY) ?? 0)
  if (exp > Date.now()) return true
  sessionStorage.removeItem(SESSION_KEY)
  return false
}

export const logout = (): void => sessionStorage.removeItem(SESSION_KEY)
