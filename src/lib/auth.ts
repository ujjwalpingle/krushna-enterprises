import { useEffect, useState } from 'react'
import { isCloud, supabase } from './supabase'

/**
 * Cloud mode: real Supabase email + password login (sessions persist across visits).
 * Local mode (no Supabase keys): fixed admin/admin for development only. NOT secure.
 */
const SESSION_KEY = 'krushna:session'
const SESSION_MS = 12 * 60 * 60 * 1000
const USERNAME = 'admin'
const PASSWORD = 'admin'

export async function login(username: string, password: string): Promise<boolean> {
  if (isCloud) {
    const { error } = await supabase!.auth.signInWithPassword({ email: username.trim(), password })
    return !error
  }
  if (username.trim() !== USERNAME || password !== PASSWORD) return false
  sessionStorage.setItem(SESSION_KEY, String(Date.now() + SESSION_MS))
  return true
}

export async function logout(): Promise<void> {
  if (isCloud) await supabase!.auth.signOut()
  else sessionStorage.removeItem(SESSION_KEY)
}

function localLoggedIn(): boolean {
  const exp = Number(sessionStorage.getItem(SESSION_KEY) ?? 0)
  if (exp > Date.now()) return true
  sessionStorage.removeItem(SESSION_KEY)
  return false
}

/** undefined while the session is being checked, then true / false. */
export function useAuth(): boolean | undefined {
  const [ok, setOk] = useState<boolean | undefined>(isCloud ? undefined : localLoggedIn())
  useEffect(() => {
    if (!isCloud) return
    supabase!.auth.getSession().then(({ data }) => setOk(Boolean(data.session)))
    const { data } = supabase!.auth.onAuthStateChange((_e, session) => setOk(Boolean(session)))
    return () => data.subscription.unsubscribe()
  }, [])
  return ok
}
