export type Theme = 'light' | 'dark'
const KEY = 'krushna:theme'

/** Dark is the default; the choice is remembered in this browser. */
export function getTheme(): Theme {
  try { return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark' } catch { return 'dark' }
}

export function applyTheme(t: Theme): void {
  document.documentElement.classList.toggle('dark', t === 'dark')
  try { localStorage.setItem(KEY, t) } catch { /* storage blocked: theme just won't be remembered */ }
}
