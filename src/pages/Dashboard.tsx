import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { customersRepo, docsRepo } from '../lib/storage'
import { Button, PageHeader, SectionTitle, StatusBadge } from '../components/ui'
import { computeTotals, fmtPaise, isIntraState } from '../lib/totals'
import type { Doc } from '../lib/types'

const amount = (d: Doc) =>
  (d.totals ?? computeTotals(d.lines, isIntraState(d.placeOfSupply, d.company?.state ?? 'Maharashtra') ? 'intra' : 'inter', d.finalAmount)).grandTotal

export default function Dashboard() {
  const [c, setC] = useState(0)
  const [docs, setDocs] = useState<Doc[]>([])
  useEffect(() => {
    (async () => {
      const [cs, d] = await Promise.all([customersRepo.list(), docsRepo.list()])
      setC(cs.length)
      setDocs(d.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
    })()
  }, [])
  const q = docs.filter((x) => x.kind === 'quotation')
  const inv = docs.filter((x) => x.kind === 'invoice' && x.status === 'issued')
  const open = q.filter((x) => x.status === 'draft' || x.status === 'sent')
  const billed = inv.reduce((s, d) => s + amount(d), 0)
  const cards: [string, string, string][] = [
    ['Customers', String(c), '/customers'],
    ['Open quotations', String(open.length), '/quotations'],
    ['Invoices issued', String(inv.length), '/invoices'],
    ['Total billed', `₹ ${fmtPaise(billed)}`, '/invoices'],
  ]
  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard">
        <Link to="/customers"><Button variant="secondary">Customers</Button></Link>
        <Link to="/quotations/new"><Button>+ New quotation</Button></Link>
      </PageHeader>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(([label, v, to]) => (
          <Link key={label} to={to} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-400">
            <div className="text-2xl font-semibold tracking-tight">{v}</div>
            <div className="mt-1 text-sm text-slate-500">{label}</div>
          </Link>
        ))}
      </div>
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <SectionTitle>Recent activity</SectionTitle>
        {docs.length === 0 && <p className="py-4 text-sm text-slate-500">No documents yet. Add a customer, then create a quotation.</p>}
        <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-sm">
          <tbody>
            {docs.slice(0, 8).map((d) => (
              <tr key={d.id} className="border-b border-slate-100 last:border-0">
                <td className="py-2"><Link className="font-medium hover:underline" to={`/${d.kind}s/${d.id}`}>{d.number ?? '(draft)'}</Link></td>
                <td className="capitalize text-slate-500">{d.kind}</td>
                <td>{d.billTo.name}</td>
                <td><StatusBadge status={d.status} /></td>
                <td className="text-right tabular-nums">{fmtPaise(amount(d))}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </section>
    </div>
  )
}
