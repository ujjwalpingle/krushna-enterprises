import { useCallback, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { docsRepo } from '../lib/storage'
import { duplicateDoc } from '../lib/duplicate'
import { convertToInvoice, removeDraft } from '../lib/convert'
import { Button, PageHeader, SearchBar, StatusBadge, inputCls, useList } from '../components/ui'
import { computeTotals, fmtPaise, isIntraState } from '../lib/totals'
import { payState } from '../lib/payments'
import { SECTIONS, sectionLabel, sectionOf } from '../lib/sections'
import type { Doc, DocKind } from '../lib/types'

const totalOf = (d: Doc) =>
  (d.totals ?? computeTotals(d.lines, isIntraState(d.placeOfSupply, d.company?.state ?? 'Maharashtra') ? 'intra' : 'inter', d.finalAmount)).grandTotal

export default function Documents({ kind }: { kind: DocKind }) {
  const load = useCallback(async () => (await docsRepo.list()).filter((d) => d.kind === kind).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [kind])
  const { items, reload } = useList(load)
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [pay, setPay] = useState('')
  const [section, setSection] = useState('')
  const needle = q.trim().toLowerCase()
  const shown = items?.filter((d) =>
    (!needle || [d.number ?? '', d.billTo.name, d.billTo.address, d.date].some((x) => x.toLowerCase().includes(needle))) &&
    (!status || d.status === status) &&
    (!section || sectionOf(d) === section) &&
    (!pay || (d.status === 'issued' && payState(d, totalOf(d)) === pay)))
  const statuses = kind === 'quotation' ? ['draft', 'sent', 'accepted', 'rejected', 'converted'] : ['draft', 'issued', 'cancelled']
  const label = kind === 'quotation' ? 'Quotation' : 'Invoice'
  return (
    <div>
      <PageHeader title={`${label}s`}>{SECTIONS.map(([k, name]) => <Link key={k} to={`/${kind}s/new?section=${k}`}><Button variant={k === 'panel' ? 'primary' : 'secondary'}>+ {name} {label.toLowerCase()}</Button></Link>)}</PageHeader>
      <SearchBar value={q} onChange={setQ} placeholder="Search number, customer, date…">
        <select className={`${inputCls} !w-auto`} value={section} onChange={(e) => setSection(e.target.value)}>
          <option value="">All sections</option>{SECTIONS.map(([k, name]) => <option key={k} value={k}>{name}</option>)}
        </select>
        <select className={`${inputCls} !w-auto`} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>{statuses.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
        </select>
        {kind === 'invoice' && (
          <select className={`${inputCls} !w-auto`} value={pay} onChange={(e) => setPay(e.target.value)}>
            <option value="">All payments</option><option value="due">Unpaid</option><option value="partial">Partly paid</option><option value="paid">Paid</option>
          </select>
        )}
      </SearchBar>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
            <tr><th className="px-4 py-2.5">Number</th><th className="px-4 py-2.5">Date</th><th className="px-4 py-2.5">Customer</th><th className="px-4 py-2.5">Section</th><th className="px-4 py-2.5">Status</th>{kind === 'invoice' && <th className="px-4 py-2.5">Payment</th>}<th className="px-4 py-2.5 text-right">Grand total</th><th /></tr>
          </thead>
          <tbody>
            {shown?.map((d) => {
              const t = { grandTotal: totalOf(d) }
              return (
                <tr key={d.id} className="border-t border-slate-100 transition hover:bg-slate-50">
                  <td className="px-4 py-2.5"><Link className="underline" to={`/${kind}s/${d.id}`}>{d.number ?? '(draft)'}</Link></td>
                  <td className="px-4 py-2.5">{d.date}</td><td className="px-4 py-2.5">{d.billTo.name}</td><td className="px-4 py-2.5 text-xs">{sectionLabel(sectionOf(d))}</td>
                  <td className="px-4 py-2.5"><StatusBadge status={d.status} /></td>
                  {kind === 'invoice' && <td className="px-4 py-2.5 text-xs">{d.status === 'issued' ? { paid: 'Paid', partial: 'Partly paid', due: 'Unpaid' }[payState(d, t.grandTotal)] : '–'}</td>}
                  <td className="px-4 py-2.5 text-right">{fmtPaise(t.grandTotal)}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right">
                    {kind === 'quotation' && d.status !== 'converted' && d.status !== 'rejected' && <><Button onClick={async () => {
                      if (!confirm(`Create an invoice from quotation ${d.number ?? ''} for ${d.billTo.name}? The quotation will be locked.`)) return
                      const inv = await convertToInvoice(d); nav(`/invoices/${inv.id}`)
                    }}>Convert to invoice</Button>{' '}</>}
                    {kind === 'quotation' && d.invoiceId && <><Button variant="secondary" onClick={() => nav(`/invoices/${d.invoiceId}`)}>Open invoice</Button>{' '}</>}
                    <Button variant="secondary" onClick={async () => { const c = await duplicateDoc(d); nav(`/${kind}s/${c.id}`) }}>Duplicate</Button>{' '}
                    {d.status === 'draft' && <Button variant="danger" onClick={async () => { if (confirm('Delete this draft?')) { await removeDraft(d); reload() } }}>Delete</Button>}
                  </td>
                </tr>
              )
            })}
            {shown?.length === 0 && <tr><td colSpan={8} className="px-3 py-6 text-center text-slate-600">{items?.length ? 'No documents match your search.' : 'Nothing here yet.'}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
