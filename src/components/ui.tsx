import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'

export const inputCls =
  'w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-base shadow-sm transition focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100 disabled:bg-slate-100 disabled:text-slate-600 disabled:shadow-none sm:text-sm'

export function Button({
  variant = 'primary',
  className = '',
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' }) {
  const v = {
    primary: 'border border-[#c9cfa8] bg-[#E5E8CE] text-[#24352a] shadow-sm hover:bg-[#d6dbb8]',
    secondary: 'border border-slate-300 bg-white text-slate-800 shadow-sm hover:bg-slate-50',
    danger: 'border border-red-200 bg-white text-red-700 hover:bg-red-50',
  }[variant]
  return (
    <button
      type="button"
      className={`rounded-md px-3 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${v} ${className}`}
      {...p}
    />
  )
}

export function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      {children}
    </label>
  )
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 sm:mb-6">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-800">{title}</h1>
      <div className="flex gap-2">{children}</div>
    </div>
  )
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-10 flex items-start justify-center overflow-auto bg-slate-400/30 p-3 sm:p-8">
      <div className="w-full max-w-lg rounded-2xl bg-white p-4 shadow-lg sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} className="text-slate-600 hover:text-slate-700" aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}

const BADGE: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  sent: 'bg-brand-50 text-brand-700 ring-1 ring-inset ring-current/20',
  accepted: 'bg-green-50 text-green-700 ring-1 ring-inset ring-current/20',
  rejected: 'bg-red-50 text-red-700 ring-1 ring-inset ring-current/20',
  converted: 'bg-purple-50 text-purple-700 ring-1 ring-inset ring-current/20',
  issued: 'bg-green-50 text-green-700 ring-1 ring-inset ring-current/20',
  cancelled: 'bg-red-50 text-red-700 ring-1 ring-inset ring-current/20',
}
export function StatusBadge({ status }: { status: string }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${BADGE[status] ?? ''}`}>{status}</span>
}

/** Number input that keeps what is being typed (e.g. "12.") while reporting a number. */
export function NumInput({
  value, onChange, className = '', disabled, min, blankZero,
}: { value: number; onChange: (n: number) => void; className?: string; disabled?: boolean; min?: number; blankZero?: boolean }) {
  const show = (n: number) => (blankZero && n === 0 ? '' : String(n))
  const [text, setText] = useState(show(value))
  useEffect(() => {
    if (Number(text) !== value) setText(show(value))
  }, [value, text])
  return (
    <input
      type="number" step="any" min={min} disabled={disabled}
      className={`${inputCls} text-right ${className}`}
      value={text}
      onChange={(e) => {
        setText(e.target.value)
        const n = Number(e.target.value)
        onChange(Number.isFinite(n) ? n : 0)
      }}
    />
  )
}

export function useList<T extends { id: string }>(load: () => Promise<T[]>) {
  const [items, setItems] = useState<T[] | null>(null)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    let live = true
    load().then((x) => live && setItems(x))
    return () => { live = false }
  }, [load, tick])
  return { items, reload: () => setTick((t) => t + 1) }
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="border-b border-slate-200 pb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">{children}</h2>
}

export function SearchBar({ value, onChange, placeholder = 'Search…', children }: { value: string; onChange: (v: string) => void; placeholder?: string; children?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      <input type="search" className={`${inputCls} min-w-0 flex-1 sm:max-w-sm`} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
      {children}
    </div>
  )
}
