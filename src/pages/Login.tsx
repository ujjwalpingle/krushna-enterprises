import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import { login } from '../lib/auth'
import { isCloud } from '../lib/supabase'
import { Button, Field, inputCls } from '../components/ui'

export default function Login() {
  const nav = useNavigate()
  const [user, setUser] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setErr('')
    if (!(await login(user, pw))) return setErr(isCloud ? 'Wrong email or password.' : 'Wrong username or password.')
    nav('/', { replace: true })
  }

  return (
    <div className="flex min-h-screen">
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-600 to-brand-800 p-12 text-white lg:flex">
        <div className="flex items-center gap-3"><Logo size={44} /><span className="font-serif text-xl font-semibold">Krushna Enterprises</span></div>
        <div className="space-y-3">
          <p className="font-serif text-3xl font-semibold leading-snug">Rooftop solar projects,<br />quoted and billed with care.</p>
          <p className="max-w-sm text-sm text-white/70">Quotations, GST invoices and payments, all in one place.</p>
        </div>
        <p className="text-xs text-white/50">Nashik, Maharashtra</p>
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute -right-8 top-24 h-40 w-40 rounded-full bg-white/5" />
      </div>
      <div className="flex flex-1 items-center justify-center bg-slate-50 p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4">
          <div className="flex items-center gap-3 lg:hidden"><Logo size={44} /><span className="font-serif text-xl font-semibold">Krushna Enterprises</span></div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-800">Welcome back</h1>
            <p className="mt-1 text-sm text-slate-600">Sign in to continue</p>
          </div>
          <Field label={isCloud ? 'Email' : 'Username'}>
            <input autoFocus autoComplete="username" className={inputCls} value={user} onChange={(e) => setUser(e.target.value)} />
          </Field>
          <Field label="Password">
            <input type="password" autoComplete="current-password" className={inputCls} value={pw} onChange={(e) => setPw(e.target.value)} />
          </Field>
          {err && <p className="text-sm text-red-700">{err}</p>}
          <Button type="submit" className="w-full !py-2.5">Sign in</Button>
        </form>
      </div>
    </div>
  )
}
