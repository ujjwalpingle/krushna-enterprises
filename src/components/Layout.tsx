import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { logout } from '../lib/auth'

const NAV = [
  ['/', 'Dashboard'],
  ['/customers', 'Customers'],
  ['/quotations', 'Quotations'],
  ['/invoices', 'Invoices'],
  ['/products', 'Products'],
  ['/settings', 'Settings'],
] as const

export default function Layout() {
  const nav = useNavigate()
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-56 shrink-0 flex-col border-r border-slate-200 bg-white text-slate-600">
        <div className="border-b border-slate-200 px-5 py-5">
          <div className="font-serif text-lg font-semibold text-slate-900">Krushna Enterprises</div>
          <div className="mt-0.5 text-xs text-slate-400">Quotations &amp; Billing</div>
        </div>
        <nav className="flex-1 space-y-0.5 p-3">
          {NAV.map(([to, label]) => (
            <NavLink
              key={to} to={to} end={to === '/'}
              className={({ isActive }) =>
                `block rounded-md px-3 py-2 text-sm transition ${isActive ? 'bg-blue-50 font-medium text-blue-700' : 'hover:bg-slate-100 hover:text-slate-900'}`}
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <button
          type="button"
          onClick={async () => { await logout(); nav('/login') }}
          className="m-3 rounded-md border border-slate-300 px-3 py-2 text-left text-sm transition hover:bg-slate-100 hover:text-slate-900"
        >
          Log out
        </button>
      </aside>
      <main className="min-w-0 flex-1 px-8 py-7"><div className="mx-auto max-w-6xl"><Outlet /></div></main>
    </div>
  )
}
