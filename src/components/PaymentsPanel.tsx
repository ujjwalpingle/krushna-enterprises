import { useState } from 'react'
import { Button, Field, NumInput, SectionTitle, inputCls } from './ui'
import { newId } from '../lib/storage'
import { today } from '../lib/defaults'
import { fmtPaise } from '../lib/totals'
import { paidPaise, payState } from '../lib/payments'
import type { Doc, Payment } from '../lib/types'

const MODES = ['UPI', 'Bank transfer', 'Cash', 'Cheque']

export default function PaymentsPanel({ doc, totalPaise, onChange }: { doc: Doc; totalPaise: number; onChange: (p: Payment[]) => void }) {
  const list = doc.payments ?? []
  const [draft, setDraft] = useState<Payment>({ id: '', date: today(), amount: 0, mode: 'UPI', note: '' })
  const paid = paidPaise(doc)
  const due = Math.max(0, totalPaise - paid)
  const st = payState(doc, totalPaise)
  const tone = { paid: 'bg-emerald-50 text-emerald-700', partial: 'bg-amber-50 text-amber-700', due: 'bg-rose-50 text-rose-700' }[st]
  return (
    <div className="space-y-3">
      <SectionTitle>Payments</SectionTitle>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
        <span>Invoice total <b className="tabular-nums">₹ {fmtPaise(totalPaise)}</b></span>
        <span>Received <b className="tabular-nums">₹ {fmtPaise(paid)}</b></span>
        <span>Balance due <b className="tabular-nums">₹ {fmtPaise(due)}</b></span>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`}>{st === 'paid' ? 'Paid' : st === 'partial' ? 'Partly paid' : 'Unpaid'}</span>
      </div>
      {list.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-sm">
            <tbody>
              {list.map((p) => (
                <tr key={p.id} className="border-b border-slate-100">
                  <td className="py-1.5">{p.date.split('-').reverse().join('-')}</td><td>{p.mode}</td><td className="text-slate-500">{p.note}</td>
                  <td className="text-right tabular-nums">₹ {fmtPaise(Math.round(p.amount * 100))}</td>
                  <td className="w-8 text-right"><button type="button" className="text-red-600" aria-label="Remove payment" onClick={() => { if (confirm('Remove this payment entry?')) onChange(list.filter((x) => x.id !== p.id)) }}>✕</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <Field label="Date"><input type="date" className={inputCls} value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></Field>
        <Field label="Amount (₹)"><NumInput blankZero value={draft.amount} onChange={(n) => setDraft({ ...draft, amount: n })} /></Field>
        <Field label="Mode">
          <select className={inputCls} value={draft.mode} onChange={(e) => setDraft({ ...draft, mode: e.target.value })}>{MODES.map((m) => <option key={m}>{m}</option>)}</select>
        </Field>
        <Field label="Note"><input className={inputCls} placeholder="e.g. 40% advance" value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} /></Field>
        <div className="flex items-end"><Button className="w-full" disabled={!(draft.amount > 0)} onClick={() => { onChange([...list, { ...draft, id: newId() }]); setDraft({ id: '', date: today(), amount: 0, mode: draft.mode, note: '' }) }}>Add payment</Button></div>
      </div>
    </div>
  )
}
