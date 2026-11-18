import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { docsRepo, servicesRepo } from '../lib/storage'
import { visitState } from '../lib/services'
import { Button, SectionTitle, StatusBadge } from '../components/ui'
import { computeTotals, fmtPaise, isIntraState } from '../lib/totals'
import { financialYear } from '../lib/numbering'
import { paidPaise } from '../lib/payments'
import type { Doc, ServiceVisit } from '../lib/types'

const paise = (d: Doc) =>
  (d.totals ?? computeTotals(d.lines, isIntraState(d.placeOfSupply, d.company?.state ?? 'Maharashtra') ? 'intra' : 'inter', d.finalAmount)).grandTotal

/** Compact Indian-style amount: ₹9.65 L, ₹1.2 Cr, ₹45,000. */
function inr(p: number): string {
  const r = p / 100
  if (r >= 1e7) return `₹${+(r / 1e7).toFixed(2)} Cr`
  if (r >= 1e5) return `₹${+(r / 1e5).toFixed(2)} L`
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(r)}`
}

const PIPE: [string, string][] = [
  ['draft', 'bg-slate-300'], ['sent', 'bg-sky-300'], ['accepted', 'bg-emerald-400'], ['converted', 'bg-indigo-300'], ['rejected', 'bg-rose-300'],
]

function Card({ label, value, sub, to }: { label: string; value: string; sub: string; to: string }) {
  return (
    <Link to={to} className="rounded-xl border border-t-2 border-slate-200 border-t-brand-300 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="text-xs font-semibold uppercase tracking-wider text-slate-600">{label}</div>
      <div className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-slate-800">{value}</div>
      <div className="mt-1 text-xs text-slate-600">{sub}</div>
    </Link>
  )
}

export default function Dashboard() {
  const [now] = useState(() => new Date())
  const [docs, setDocs] = useState<Doc[]>([])
  const [visits, setVisits] = useState<ServiceVisit[]>([])
  useEffect(() => {
    (async () => {
      const [d, sv] = await Promise.all([docsRepo.list(), servicesRepo.list()])
      setVisits(sv)
      setDocs(d.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
    })()
  }, [])

  const m = useMemo(() => {
    const today = now.toLocaleDateString('en-CA')
    const fy = financialYear(today)
    const quotes = docs.filter((x) => x.kind === 'quotation')
    const open = quotes.filter((x) => x.status === 'draft' || x.status === 'sent')
    const won = quotes.filter((x) => x.status === 'accepted')
    const issued = docs.filter((x) => x.kind === 'invoice' && x.status === 'issued')
    const billedFy = issued.filter((x) => financialYear(x.date) === fy)
    const sum = (a: Doc[]) => a.reduce((s, d) => s + paise(d), 0)
    const months = Array.from({ length: 6 }, (_, i) => {
      const dt = new Date(now); dt.setDate(1); dt.setMonth(dt.getMonth() - (5 - i))
      const key = dt.toLocaleDateString('en-CA').slice(0, 7)
      return { key, label: dt.toLocaleDateString('en-IN', { month: 'short' }), v: sum(issued.filter((x) => x.date.startsWith(key))) }
    })
    return {
      outstanding: issued.reduce((s, d) => s + Math.max(0, paise(d) - paidPaise(d)), 0), unpaid: issued.filter((d) => paidPaise(d) < paise(d)).length,
      overdueVisits: visits.filter((v) => visitState(v, today) === 'overdue').length,
      soonVisits: visits.filter((v) => visitState(v, today) === 'soon').length,
      fy, open, won, openValue: sum(open), wonValue: sum(won), billedFy, billedValue: sum(billedFy), months,
      max: Math.max(1, ...months.map((x) => x.v)),
      pipe: PIPE.map(([s, c]) => ({ s, c, n: quotes.filter((x) => x.status === s).length })),
      totalQ: quotes.length,
    }
  }, [docs, visits, now])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-700">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            {now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · Financial year {m.fy}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/customers"><Button variant="secondary">Customers</Button></Link>
          <Link to="/quotations/new"><Button>+ New quotation</Button></Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Card label="Open quotations" value={String(m.open.length)} sub={`${inr(m.openValue)} awaiting decision`} to="/quotations" />
        <Card label="Won, to invoice" value={String(m.won.length)} sub={`${inr(m.wonValue)} accepted`} to="/quotations" />
        <Card label={`Billed FY ${m.fy}`} value={inr(m.billedValue)} sub={`${m.billedFy.length} invoice${m.billedFy.length === 1 ? '' : 's'} issued`} to="/invoices" />
        <Card label="Service visits" value={String(m.overdueVisits + m.soonVisits)} sub={`${m.overdueVisits} overdue · ${m.soonVisits} in next 7 days`} to="/services" />
        <Card label="Outstanding" value={inr(m.outstanding)} sub={`${m.unpaid} invoice${m.unpaid === 1 ? '' : 's'} with balance due`} to="/invoices" />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-3">
          <SectionTitle>Invoiced, last 6 months</SectionTitle>
          <div className="flex h-44 items-end gap-3">
            {m.months.map((x) => (
              <div key={x.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                <div className="text-[11px] tabular-nums text-slate-600">{x.v ? inr(x.v) : ''}</div>
                <div className="w-full max-w-12 rounded-t bg-brand-400" style={{ height: `${Math.max(x.v ? 4 : 1, (x.v / m.max) * 100)}%`, opacity: x.v ? 1 : 0.25 }} title={`${x.label}: ${inr(x.v)}`} />
                <div className="text-xs text-slate-600">{x.label}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <SectionTitle>Quotation pipeline</SectionTitle>
          {m.totalQ === 0
            ? <p className="py-6 text-sm text-slate-600">No quotations yet.</p>
            : (
              <>
                <div className="flex h-3 overflow-hidden rounded-full bg-slate-100">
                  {m.pipe.filter((p) => p.n).map((p) => <div key={p.s} className={p.c} style={{ width: `${(p.n / m.totalQ) * 100}%` }} title={`${p.s}: ${p.n}`} />)}
                </div>
                <ul className="space-y-2 text-sm">
                  {m.pipe.map((p) => (
                    <li key={p.s} className="flex items-center justify-between">
                      <span className="flex items-center gap-2 capitalize text-slate-600"><span className={`h-2.5 w-2.5 rounded-full ${p.c}`} />{p.s}</span>
                      <span className="font-medium tabular-nums">{p.n}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
        </section>
      </div>

      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <SectionTitle>Recent activity</SectionTitle>
        {docs.length === 0 && <p className="py-4 text-sm text-slate-600">No documents yet. Add a customer, then create a quotation.</p>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <tbody>
              {docs.slice(0, 8).map((d) => (
                <tr key={d.id} className="border-b border-slate-100 last:border-0">
                  <td className="py-2.5"><Link className="font-medium text-brand-700 hover:underline" to={`/${d.kind}s/${d.id}`}>{d.number ?? '(draft)'}</Link></td>
                  <td className="capitalize text-slate-600">{d.kind}</td>
                  <td>{d.billTo.name}</td>
                  <td><StatusBadge status={d.status} /></td>
                  <td className="text-right tabular-nums">₹ {fmtPaise(paise(d))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
