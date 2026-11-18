import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import Logo from './Logo'
import { logout } from '../lib/auth'
import { applyTheme, getTheme, type Theme } from '../lib/theme'

const NAV = [
  ['/', 'Dashboard'],
  ['/customers', 'Customers'],
  ['/quotations', 'Quotations'],
  ['/invoices', 'Invoices'],
  ['/services', 'Service visits'],
  ['/products', 'Products'],
  ['/settings', 'Settings'],
] as const

export default function Layout() {
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const [theme, setTheme] = useState<Theme>(getTheme())
  const flip = () => { const t: Theme = theme === 'dark' ? 'light' : 'dark'; applyTheme(t); setTheme(t) }
  const themeBtn = (
    <button type="button" onClick={flip} className="w-full rounded-md px-3 py-2 text-left text-sm text-slate-600 transition hover:bg-slate-100 hover:text-slate-800">
      {theme === 'dark' ? '☀ Light mode' : '☾ Dark mode'}
    </button>
  )
  const links = (
    <>
      {NAV.map(([to, label]) => (
        <NavLink
          key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}
          className={({ isActive }) =>
            `relative block rounded-md px-3 py-2 text-sm transition ${isActive ? 'bg-brand-50 font-medium text-brand-700 before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full before:bg-brand-500' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800'}`}
        >
          {label}
        </NavLink>
      ))}
    </>
  )
  const signOut = async () => { await logout(); nav('/login') }
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Phone / tablet: top bar with a menu */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white md:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5"><Logo size={30} /><span className="font-serif text-base font-semibold text-slate-700">Krushna Enterprises</span></div>
          <button type="button" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700">{open ? 'Close' : 'Menu'}</button>
        </div>
        {open && (
          <nav className="space-y-0.5 border-t border-slate-200 p-3 text-slate-600">
            {links}
            {themeBtn}
            <button type="button" onClick={signOut} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2 text-left text-sm hover:bg-slate-100">Log out</button>
          </nav>
        )}
      </header>

      {/* Laptop: fixed sidebar */}
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r border-slate-200 bg-white text-slate-600 md:flex">
        <div className="border-b border-slate-200 px-5 py-5">
          <div className="flex items-center gap-3">
            <Logo size={38} />
            <div>
              <div className="font-serif text-base font-semibold leading-tight text-slate-700">Krushna Enterprises</div>
              <div className="mt-0.5 text-xs text-slate-500">Quotations &amp; Billing</div>
            </div>
          </div>
        </div>
        <nav className="flex-1 space-y-0.5 p-3">{links}</nav>
        <div className="px-3">{themeBtn}</div>
        <button type="button" onClick={signOut}
          className="m-3 rounded-md border border-slate-300 px-3 py-2 text-left text-sm transition hover:bg-slate-100 hover:text-slate-700">Log out</button>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 md:px-8 md:py-7"><div className="mx-auto max-w-6xl"><Outlet /></div></main>
    </div>
  )
}
