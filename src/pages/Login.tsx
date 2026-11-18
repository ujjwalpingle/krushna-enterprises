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
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-xl border border-slate-200 bg-white p-8 shadow-lg">
        <div className="flex justify-center"><Logo size={56} /></div>
        <h1 className="text-center font-serif text-2xl font-semibold">Krushna Enterprises</h1>
        <p className="pb-2 text-center text-sm text-slate-500">Quotations &amp; Billing · Sign in to continue</p>
        <Field label={isCloud ? 'Email' : 'Username'}>
          <input autoFocus autoComplete="username" className={inputCls} value={user} onChange={(e) => setUser(e.target.value)} />
        </Field>
        <Field label="Password">
          <input type="password" autoComplete="current-password" className={inputCls} value={pw} onChange={(e) => setPw(e.target.value)} />
        </Field>
        {err && <p className="text-sm text-red-700">{err}</p>}
        <Button type="submit" className="w-full">Sign in</Button>
      </form>
    </div>
  )
}
