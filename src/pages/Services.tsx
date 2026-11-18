import { useCallback, useEffect, useState } from 'react'
import { Button, Field, Modal, NumInput, PageHeader, SearchBar, inputCls, useList } from '../components/ui'
import { customersRepo, newId, servicesRepo } from '../lib/storage'
import { today } from '../lib/defaults'
import { completeVisit, visitState, type VisitState } from '../lib/services'
import { money } from '../lib/money'
import type { Customer, ServiceKind, ServiceVisit } from '../lib/types'

const KINDS: ServiceKind[] = ['Cleaning', 'Repair', 'AMC visit', 'Inspection', 'Other']
const SYSTEMS = [['panel', 'Solar panel'], ['heater', 'Solar water heater']] as const
const TONE: Record<VisitState, string> = {
  overdue: 'bg-rose-50 text-rose-700', soon: 'bg-amber-50 text-amber-700', later: 'bg-slate-100 text-slate-700', done: 'bg-emerald-50 text-emerald-700',
}
const LABEL: Record<VisitState, string> = { overdue: 'Overdue', soon: 'Due soon', later: 'Scheduled', done: 'Done' }

const blank = (): ServiceVisit => ({ id: newId(), customerId: '', system: 'panel', kind: 'Cleaning', date: today(), status: 'scheduled', charge: 0, nextDue: '', notes: '', createdAt: new Date().toISOString() })

export default function Services() {
  const load = useCallback(async () => (await servicesRepo.list()).sort((a, b) => a.date.localeCompare(b.date)), [])
  const { items, reload } = useList(load)
  const [customers, setCustomers] = useState<Customer[]>([])
  const [edit, setEdit] = useState<ServiceVisit | null>(null)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('open')
  useEffect(() => { customersRepo.list().then(setCustomers) }, [])

  const day = today()
  const name = (id: string) => customers.find((c) => c.id === id)?.name ?? '—'
  const needle = q.trim().toLowerCase()
  const shown = items?.filter((v) => {
    const st = visitState(v, day)
    const hit = !needle || [name(v.customerId), v.kind, v.notes].some((x) => x.toLowerCase().includes(needle))
    const f = filter === 'all' || (filter === 'open' && v.status === 'scheduled') || filter === st
    return hit && f
  })

  async function save() {
    if (!edit) return
    if (!edit.customerId) return setErr('Select a customer.')
    if (!edit.date) return setErr('Enter the visit date.')
    await servicesRepo.save(edit)
    setEdit(null); setErr(''); reload()
  }

  async function done(v: ServiceVisit) {
    const next = prompt('Date of the next visit (YYYY-MM-DD), or leave empty for none:', '')
    if (next === null) return
    if (next && !/^\d{4}-\d{2}-\d{2}$/.test(next.trim())) return alert('Use the format YYYY-MM-DD, for example 2027-05-01.')
    for (const x of completeVisit({ ...v, nextDue: next.trim(), date: v.date }, newId, new Date().toISOString())) await servicesRepo.save(x)
    reload()
  }

  return (
    <div>
      <PageHeader title="Service visits"><Button onClick={() => setEdit(blank())}>+ Schedule visit</Button></PageHeader>
      <SearchBar value={q} onChange={setQ} placeholder="Search customer, type, notes…">
        <select className={`${inputCls} !w-auto`} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="open">Upcoming &amp; overdue</option><option value="overdue">Overdue</option><option value="soon">Due within 7 days</option><option value="done">Done</option><option value="all">All</option>
        </select>
      </SearchBar>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr><th className="px-4 py-2.5">Date</th><th className="px-4 py-2.5">Customer</th><th className="px-4 py-2.5">System</th><th className="px-4 py-2.5">Visit</th><th className="px-4 py-2.5">Status</th><th className="px-4 py-2.5 text-right">Charge</th><th /></tr>
          </thead>
          <tbody>
            {shown?.map((v) => {
              const st = visitState(v, day)
              return (
                <tr key={v.id} className="border-t border-slate-100 transition hover:bg-slate-50">
                  <td className="px-4 py-2.5">{v.date.split('-').reverse().join('-')}</td>
                  <td className="px-4 py-2.5">{name(v.customerId)}</td>
                  <td className="px-4 py-2.5 text-xs">{SYSTEMS.find(([k]) => k === v.system)?.[1]}</td>
                  <td className="px-4 py-2.5">{v.kind}</td>
                  <td className="px-4 py-2.5"><span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${TONE[st]}`}>{LABEL[st]}</span></td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{v.charge ? money(v.charge) : '–'}</td>
                  <td className="space-x-2 whitespace-nowrap px-4 py-2.5 text-right">
                    {v.status === 'scheduled' && <Button variant="secondary" onClick={() => done(v)}>Mark done</Button>}
                    <Button variant="secondary" onClick={() => setEdit(v)}>Edit</Button>
                    <Button variant="danger" onClick={async () => { if (confirm('Delete this visit?')) { await servicesRepo.remove(v.id); reload() } }}>Delete</Button>
                  </td>
                </tr>
              )
            })}
            {shown?.length === 0 && <tr><td colSpan={7} className="px-3 py-6 text-center text-slate-500">{items?.length ? 'No visits match.' : 'No service visits yet.'}</td></tr>}
          </tbody>
        </table>
      </div>
      {edit && (
        <Modal title="Service visit" onClose={() => { setEdit(null); setErr('') }}>
          <div className="space-y-3">
            <Field label="Customer">
              <select className={inputCls} value={edit.customerId} onChange={(e) => setEdit({ ...edit, customerId: e.target.value })}>
                <option value="">— select —</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="System"><select className={inputCls} value={edit.system} onChange={(e) => setEdit({ ...edit, system: e.target.value as ServiceVisit['system'] })}>{SYSTEMS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
              <Field label="Visit type"><select className={inputCls} value={edit.kind} onChange={(e) => setEdit({ ...edit, kind: e.target.value as ServiceKind })}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select></Field>
              <Field label="Date"><input type="date" className={inputCls} value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} /></Field>
              <Field label="Charge (₹)"><NumInput blankZero value={edit.charge} onChange={(n) => setEdit({ ...edit, charge: n })} /></Field>
            </div>
            <Field label="Notes"><textarea rows={2} className={inputCls} value={edit.notes} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} /></Field>
            {err && <p className="text-sm text-red-700">{err}</p>}
            <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => { setEdit(null); setErr('') }}>Cancel</Button><Button onClick={save}>Save</Button></div>
          </div>
        </Modal>
      )}
    </div>
  )
}
