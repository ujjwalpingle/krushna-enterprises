import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { docsRepo } from '../lib/storage'
import { Button, PageHeader, StatusBadge, useList } from '../components/ui'
import { computeTotals, fmtPaise, isIntraState } from '../lib/totals'
import { payState } from '../lib/payments'
import type { DocKind } from '../lib/types'

export default function Documents({ kind }: { kind: DocKind }) {
  const load = useCallback(async () => (await docsRepo.list()).filter((d) => d.kind === kind).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [kind])
  const { items, reload } = useList(load)
  const label = kind === 'quotation' ? 'Quotation' : 'Invoice'
  return (
    <div>
      <PageHeader title={`${label}s`}><Link to={`/${kind}s/new`}><Button>+ New {label}</Button></Link></PageHeader>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr><th className="px-4 py-2.5">Number</th><th className="px-4 py-2.5">Date</th><th className="px-4 py-2.5">Customer</th><th className="px-4 py-2.5">Status</th>{kind === 'invoice' && <th className="px-4 py-2.5">Payment</th>}<th className="px-4 py-2.5 text-right">Grand total</th><th /></tr>
          </thead>
          <tbody>
            {items?.map((d) => {
              const t = d.totals ?? computeTotals(d.lines, isIntraState(d.placeOfSupply, d.company?.state ?? 'Maharashtra') ? 'intra' : 'inter', d.finalAmount)
              return (
                <tr key={d.id} className="border-t border-slate-100 transition hover:bg-slate-50">
                  <td className="px-4 py-2.5"><Link className="underline" to={`/${kind}s/${d.id}`}>{d.number ?? '(draft)'}</Link></td>
                  <td className="px-4 py-2.5">{d.date}</td><td className="px-4 py-2.5">{d.billTo.name}</td>
                  <td className="px-4 py-2.5"><StatusBadge status={d.status} /></td>
                  {kind === 'invoice' && <td className="px-4 py-2.5 text-xs">{d.status === 'issued' ? { paid: 'Paid', partial: 'Partly paid', due: 'Unpaid' }[payState(d, t.grandTotal)] : '–'}</td>}
                  <td className="px-4 py-2.5 text-right">{fmtPaise(t.grandTotal)}</td>
                  <td className="px-4 py-2.5 text-right">
                    {d.status === 'draft' && <Button variant="danger" onClick={async () => { if (confirm('Delete this draft?')) { await docsRepo.remove(d.id); reload() } }}>Delete</Button>}
                  </td>
                </tr>
              )
            })}
            {items?.length === 0 && <tr><td colSpan={7} className="px-3 py-6 text-center text-slate-500">Nothing here yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
