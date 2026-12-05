import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { allocateNumber, customersRepo, docsRepo, getSettings, newId, productsRepo } from '../lib/storage'
import { CABLE_MAKES, INDIAN_STATES, INVERTER_MAKES, HEATER_LPD, PANEL_MAKES, PANEL_WATTS, defaultPackage, heaterPackage, maintenancePackage, newDoc, newPackage, netTotal, panelsFor, reconfigure } from '../lib/defaults'
import { computeTotals, fmtPaise, isIntraState, issueBlocker } from '../lib/totals'
import { duplicateDoc } from '../lib/duplicate'
import { convertToInvoice } from '../lib/convert'
import PaymentsPanel from '../components/PaymentsPanel'
import DragHandle from '../components/DragHandle'
import { useReorder } from '../lib/reorder'
import { Button, Field, Modal, NumInput, PageHeader, SectionTitle, StatusBadge, inputCls } from '../components/ui'
import { SECTIONS, SECTION_STARTERS, sectionOf, withPlain } from '../lib/sections'
import type { Customer, Doc, DocKind, Line, Payment, Product, Section, Settings } from '../lib/types'

/** A rate quotation keeps one priced line (lump sum split into taxable + GST) so totals and invoicing work as usual. */
function withPkgLines(d: Doc): Doc {
  if (!d.pkg) return d
  const g = d.pkg.gstRate
  const { description, hsn, unit } = SECTION_STARTERS[d.pkg.maintenance ? 'service' : d.pkg.heater ? 'heater' : 'panel']
  const net = netTotal(d.pkg)
  const rate = Number((net / (1 + g / 100)).toFixed(6))
  return {
    ...d, finalAmount: net,
    lines: [{ id: d.lines[0]?.id ?? newId(), description, hsn, unit, qty: 1, rate, gstRate: g }],
  }
}

const blankLine = (description = ''): Line => ({ id: newId(), description, hsn: '', unit: 'Nos', qty: 1, rate: 0, gstRate: 18 })

export default function DocEditor({ kind }: { kind: DocKind }) {
  const { id } = useParams()
  const nav = useNavigate()
  const [doc, setDoc] = useState<Doc | null>(null)
  const [s, setS] = useState<Settings | null>(null)
  const [customers, setCustomers] = useState<Customer[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [msg, setMsg] = useState('')
  const [sp] = useSearchParams()
  const [newCust, setNewCust] = useState<Customer | null>(null)
  const [qNo, setQNo] = useState('')
  const isQ = kind === 'quotation'
  const lineDrag = useReorder(doc?.lines ?? [], (lines) => setDoc((d) => d && { ...d, lines }))

  useEffect(() => {
    (async () => {
      const st = await getSettings()
      setS(st); setCustomers(await customersRepo.list()); setProducts(await productsRepo.list())
      const custs = await customersRepo.list()
      if (id && id !== 'new') {
        const d = (await docsRepo.get(id)) ?? null
        setDoc(d)
        setQNo(d?.quotationId ? ((await docsRepo.get(d.quotationId))?.number ?? '') : '')
        return
      }
      const d = newDoc(kind, st)
      const sec = SECTIONS.find(([k]) => k === sp.get('section'))?.[0] ?? 'panel'
      d.section = sec
      if (kind === 'quotation') d.pkg = { panel: defaultPackage, heater: heaterPackage, service: maintenancePackage }[sec]()
      else {
        const { subject, ...line } = SECTION_STARTERS[sec]
        d.subject = subject
        d.lines = [{ id: newId(), ...line, qty: 1, rate: 0 }]
      }
      const c = custs.find((x) => x.id === sp.get('customer'))
      if (c) {
        const party = { name: c.name, address: c.address, gstin: c.gstin }
        Object.assign(d, { customerId: c.id, billTo: party, shipTo: { ...party }, placeOfSupply: c.state || st.state })
      }
      setDoc(d)
    })()
  }, [id, kind, sp])

  if (!doc || !s) return <p className="text-slate-600">Loading…</p>

  const locked = isQ ? doc.status === 'converted' : doc.status !== 'draft'
  const company = doc.company ?? s
  const supply = isIntraState(doc.placeOfSupply, company.state) ? 'intra' : 'inter'
  const eff = withPlain(withPkgLines(doc))
  const t = locked && doc.totals ? doc.totals : computeTotals(eff.lines, supply, eff.finalAmount)
  const set = (p: Partial<Doc>) => setDoc({ ...doc, ...p })
  const setLine = (i: number, p: Partial<Line>) => set({ lines: doc.lines.map((l, j) => (j === i ? { ...l, ...p } : l)) })

  async function duplicate() {
    if (!valid()) return
    const c = await duplicateDoc(withPkgLines(doc!))
    nav(`/${kind}s/${c.id}`)
    setMsg('Duplicated – change the customer name and save.')
  }

  function pickCustomer(cid: string) {
    const c = customers.find((x) => x.id === cid)
    if (!c) return set({ customerId: null })
    const party = { name: c.name, address: c.address, gstin: c.gstin }
    set({ customerId: c.id, billTo: party, shipTo: { ...party }, placeOfSupply: c.state || s!.state })
  }

  function valid(): boolean {
    if (!doc!.billTo.name.trim()) { setMsg('Select or enter a customer (Bill To name).'); return false }
    const k = doc!.pkg
    const h = k?.heater
    if (h && !(h.lpd > 0 && h.qty > 0 && h.make.trim())) { setMsg('Fill the water heater details: capacity, make and quantity.'); return false }
    const m = k?.maintenance
    if (m && !(k!.subject.trim() && k!.intro.trim() && m.rows.some((r) => r.item.trim()))) { setMsg('Fill the subject, introduction and at least one particular.'); return false }
    if (k && !h && !m && !(k.kw > 0 && k.panelWatt > 0 && k.panelCount > 0 && k.panelMake && k.inverterMake && k.cableMake)) { setMsg('Fill the system configuration: kW, panel make, watt, panels, inverter and cable make.'); return false }
    if (k && !(k.total > 0)) { setMsg('Enter the total price (inclusive of GST).'); return false }
    if (k && !((k.discount ?? 0) >= 0 && netTotal(k) > 0)) { setMsg('The discount must be less than the total price.'); return false }
    if (!doc!.pkg && doc!.lines.length === 0) { setMsg('Add at least one line item.'); return false }
    return true
  }

  async function save(patch: Partial<Doc> = {}, go = false): Promise<Doc | null> {
    if (!valid()) return null
    let d: Doc = { ...withPkgLines(doc!), ...patch, updatedAt: new Date().toISOString() }
    if (isQ && !d.number) d.number = await allocateNumber(s!.quotationPrefix, d.date)
    d = await docsRepo.save(d)
    setDoc(d); setMsg('Saved.')
    if (go || !id || id === 'new') nav(`/${kind}s/${d.id}`, { replace: true })
    return d
  }

  async function issue() {
    if (!valid()) return
    const blocker = issueBlocker(eff.lines, t.grandTotal)
    if (blocker) { setMsg(blocker); return }
    if (!confirm('Issue this invoice? It will get a number and can no longer be edited.')) return
    const number = await allocateNumber(s!.invoicePrefix, doc!.date)
    await save({ number, status: 'issued', totals: t, company: s! })
  }

  async function convert() {
    if (!valid() || !confirm('Create an invoice from this quotation? The quotation will be locked.')) return
    const q = await save()
    if (!q) return
    const inv = await convertToInvoice(q)
    nav(`/invoices/${inv.id}`)
  }

  async function pdf() {
    if (!valid()) return
    const { downloadPdf } = await import('../pdf/download')
    await downloadPdf(eff, company, t)
  }

  async function share() {
    if (!valid()) return
    const { sharePdf } = await import('../pdf/download')
    setMsg(await sharePdf(eff, company, t))
  }

  async function savePayments(payments: Payment[]) {
    const d: Doc = { ...doc!, payments, updatedAt: new Date().toISOString() }
    setDoc(d)
    await docsRepo.save(d)
    setMsg('Payment saved.')
  }

  // The signature choice only affects printing, so it can also be changed on a locked document.
  async function setSigning(digitalSign: boolean) {
    if (!locked) return set({ digitalSign })
    const d: Doc = { ...doc!, digitalSign, updatedAt: new Date().toISOString() }
    setDoc(d)
    await docsRepo.save(d)
    setMsg('Saved.')
  }

  const statuses = ['draft', 'sent', 'accepted', 'rejected']
  const dis = locked
  const pkg = doc.pkg
  const setPkg = (p: Partial<NonNullable<Doc['pkg']>>) => set({ pkg: { ...pkg!, ...p } })

  async function addCustomer() {
    if (!newCust || !newCust.name.trim()) return
    await customersRepo.save(newCust)
    setCustomers(await customersRepo.list())
    const party = { name: newCust.name, address: newCust.address, gstin: newCust.gstin }
    set({ customerId: newCust.id, billTo: party, shipTo: { ...party }, placeOfSupply: newCust.state || s!.state })
    setNewCust(null)
  }

  return (
    <div>
      <PageHeader title={`${isQ ? `${SECTIONS.find(([k]) => k === sectionOf(doc))![1]} quotation` : 'Invoice'} ${doc.number ?? '(new)'}`}>
        <StatusBadge status={doc.status} />
      </PageHeader>
      {!dis && (
        <div className="mb-4 flex flex-wrap items-end gap-3">
          {!isQ && <Field label="Section" className="w-full sm:w-56">
            <select className={inputCls} value={sectionOf(doc)} onChange={(e) => set({ section: e.target.value as Section })}>
              {SECTIONS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
          </Field>}
          {!isQ && (
            <Field label="Bill type" className="w-full sm:w-64">
              <select className={inputCls} value={doc.plain ? 'plain' : 'gst'} onChange={(e) => set({ plain: e.target.value === 'plain' })}>
                <option value="gst">Tax invoice (with GST)</option>
                <option value="plain">Plain bill (no GST)</option>
              </select>
            </Field>
          )}
        </div>
      )}
      {isQ && !pkg && !dis && sectionOf(doc) === 'panel' && (
        <div className="mb-3 flex items-center justify-between gap-3 rounded-lg border border-brand-200 bg-brand-50 p-3 text-sm text-brand-700">
          <span>This quotation is in the itemized (invoice-style) layout.</span>
          <Button onClick={() => set({ pkg: { ...newPackage(), total: Math.round(t.grandTotal / 100) } })}>Switch to rate-quotation format</Button>
        </div>
      )}
      {!isQ && qNo && <p className="mb-3 text-sm text-slate-600">Against quotation {qNo}</p>}
      {locked && <p className="mb-3 rounded bg-amber-50 p-2 text-sm text-amber-800">This document is locked{isQ ? ' (converted to an invoice)' : ' (issued)'} and cannot be edited.</p>}

      <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <SectionTitle>Customer &amp; details</SectionTitle>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Customer" className="sm:col-span-2">
            <select disabled={dis} className={inputCls} value={doc.customerId ?? ''} onChange={(e) => pickCustomer(e.target.value)}>
              <option value="">— select —</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {!dis && <button type="button" className="mt-1 text-xs underline" onClick={() => setNewCust({ id: newId(), name: '', address: '', state: s!.state, phone: '', email: '', gstin: '' })}>+ Add new customer</button>}
          </Field>
          <Field label="Date"><input disabled={dis} type="date" className={inputCls} value={doc.date} onChange={(e) => set({ date: e.target.value })} /></Field>
          {isQ
            ? <Field label="Valid until"><input disabled={dis} type="date" className={inputCls} value={doc.validUntil} onChange={(e) => set({ validUntil: e.target.value })} /></Field>
            : <Field label="Place of supply"><input disabled={dis} list="states" className={inputCls} value={doc.placeOfSupply} onChange={(e) => set({ placeOfSupply: e.target.value })} /></Field>}
        </div>
        {isQ && <Field label="Place of supply"><input disabled={dis} list="states" className={inputCls} value={doc.placeOfSupply} onChange={(e) => set({ placeOfSupply: e.target.value })} /></Field>}
        <datalist id="states">{INDIAN_STATES.map((x) => <option key={x} value={x} />)}</datalist>

        <SectionTitle>Bill to &amp; ship to</SectionTitle>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(['billTo', 'shipTo'] as const).map((k) => (
            <div key={k} className="space-y-2">
              <div className="text-xs font-medium text-slate-600">{k === 'billTo' ? 'Bill To' : 'Ship To'}</div>
              <input disabled={dis} placeholder="Name" className={inputCls} value={doc[k].name} onChange={(e) => set({ [k]: { ...doc[k], name: e.target.value } })} />
              <textarea disabled={dis} rows={2} placeholder="Address" className={inputCls} value={doc[k].address} onChange={(e) => set({ [k]: { ...doc[k], address: e.target.value } })} />
              {k === 'billTo' && <input disabled={dis} placeholder="GSTIN (optional)" className={inputCls} value={doc.billTo.gstin} onChange={(e) => set({ billTo: { ...doc.billTo, gstin: e.target.value } })} />}
            </div>
          ))}
        </div>

        {!pkg && <Field label="Subject (printed as SUB:-)"><input disabled={dis} className={inputCls} placeholder="e.g. Bill for raw material supply (solar water heater)" value={doc.subject ?? ''} onChange={(e) => set({ subject: e.target.value })} /></Field>}
        <SectionTitle>{pkg ? 'Quotation content' : 'Items'}</SectionTitle>
        {pkg ? <PackageEditor pkg={pkg} setPkg={setPkg} dis={dis} t={t} /> : (<>
        <div className="overflow-x-auto"><table className={`${doc.plain ? 'min-w-[560px]' : 'min-w-[700px]'} w-full text-sm`}>
          <thead className="text-left text-xs uppercase text-slate-600">
            <tr><th className="w-6" /><th>Description</th>{!doc.plain && <th className="w-28">HSN/SAC</th>}<th className="w-20">Qty</th><th className="w-28">Rate</th>{!doc.plain && <th className="w-20">GST %</th>}<th className="w-28 text-right">Amount</th><th className="w-8" /></tr>
          </thead>
          <tbody>
            {doc.lines.map((l, i) => {
              return (
                <tr key={l.id} {...lineDrag.row(i)}>
                  <td className="w-6 pr-1">{!dis && <DragHandle label={`Line ${i + 1}`} {...lineDrag.handle(i)} />}</td>
                  <td className="py-1 pr-2"><input disabled={dis} className={inputCls} value={l.description} onChange={(e) => setLine(i, { description: e.target.value })} /></td>
                  {!doc.plain && <td className="pr-2"><input disabled={dis} className={inputCls} value={l.hsn} onChange={(e) => setLine(i, { hsn: e.target.value })} /></td>}
                  <td className="pr-2"><NumInput disabled={dis} value={l.qty} onChange={(n) => setLine(i, { qty: n })} /></td>
                  <td className="pr-2"><NumInput disabled={dis} value={l.rate} onChange={(n) => setLine(i, { rate: n })} /></td>
                  {!doc.plain && <td className="pr-2"><NumInput disabled={dis} value={l.gstRate} onChange={(n) => setLine(i, { gstRate: n })} /></td>}
                  <td className="text-right">{fmtPaise(Math.round(l.qty * l.rate * 100))}</td>
                  <td>{!dis && <button type="button" className="text-red-600" onClick={() => set({ lines: doc.lines.filter((_, j) => j !== i) })} aria-label="Remove line">✕</button>}</td>
                </tr>
              )
            })}
          </tbody>
        </table></div>
        {!dis && (
          <div className="flex flex-wrap gap-2">
            <select className={`${inputCls} !w-full sm:!w-64`} value="" onChange={(e) => {
              const p = products.find((x) => x.id === e.target.value)
              if (p) set({ lines: [...doc.lines, { id: newId(), description: p.name, hsn: p.hsn, unit: p.unit, qty: 1, rate: p.price, gstRate: p.gstRate }] })
            }}>
              <option value="">+ Add product…</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <Button variant="secondary" onClick={() => set({ lines: [...doc.lines, blankLine()] })}>+ Blank line</Button>
            <Button variant="secondary" onClick={() => set({ lines: [...doc.lines, blankLine('Installation charges')] })}>+ Installation</Button>
            <Button variant="secondary" onClick={() => set({ lines: [...doc.lines, blankLine('Transportation charges')] })}>+ Transportation</Button>
          </div>
        )}

        <div className="ml-auto w-full space-y-1 text-sm sm:w-96">
          {!doc.plain && t.groups.map((g, i) => (
            <div key={i} className="border-b border-slate-100 pb-1">
              <div className="flex justify-between"><span>Taxable @ {g.gstRate}%</span><span>{fmtPaise(g.taxable)}</span></div>
              {t.supply === 'intra'
                ? <><div className="flex justify-between text-slate-600"><span>CGST {g.gstRate / 2}%</span><span>{fmtPaise(g.cgst)}</span></div><div className="flex justify-between text-slate-600"><span>SGST {g.gstRate / 2}%</span><span>{fmtPaise(g.sgst)}</span></div></>
                : <div className="flex justify-between text-slate-600"><span>IGST {g.gstRate}%</span><span>{fmtPaise(g.igst)}</span></div>}
              <div className="flex justify-between font-medium"><span>Sub total {i + 1}</span><span>{fmtPaise(g.subtotal)}</span></div>
            </div>
          ))}
          <div className="flex justify-between font-medium"><span>Total</span><span>{fmtPaise(t.total)}</span></div>
          {!doc.plain && <div className="flex justify-between"><span>Round off</span><span>{fmtPaise(t.roundOff)}</span></div>}
          <div className="flex items-center justify-between gap-2">
            <span>Final amount (optional override)</span>
            <input disabled={dis} type="number" step="0.01" placeholder="auto" className={`${inputCls} !w-32 text-right`}
              value={doc.finalAmount ?? ''} onChange={(e) => set({ finalAmount: e.target.value === '' ? null : Number(e.target.value) })} />
          </div>
          <div className="flex justify-between text-base font-semibold"><span>Grand total (INR)</span><span>{fmtPaise(t.grandTotal)}</span></div>
          <div className="text-xs text-slate-600">{t.words}</div>
        </div>

        </>)}

        {!isQ && doc.status !== 'draft' && <PaymentsPanel doc={doc} totalPaise={t.grandTotal} onChange={savePayments} />}

        <Field label="Signature" className="w-full sm:w-80">
          <select className={inputCls} value={doc.digitalSign ? 'digital' : 'manual'} onChange={(e) => setSigning(e.target.value === 'digital')}>
            <option value="manual">Sign manually (space for signature)</option>
            <option value="digital">Digitally signed (no signature needed)</option>
          </select>
        </Field>

        <Field label="Notes (printed on the document)"><textarea disabled={dis} rows={2} className={inputCls} value={doc.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>

        <div className="sticky bottom-0 -mx-4 -mb-4 flex flex-wrap items-center gap-2 rounded-b-xl border-t border-slate-200 bg-white/95 px-4 py-3 sm:-mx-6 sm:-mb-6 sm:px-6 backdrop-blur">
          {!dis && <Button onClick={() => save()}>Save</Button>}
          <Button variant="secondary" onClick={pdf}>Download PDF</Button>
          <Button variant="secondary" onClick={share}>Share</Button>
          <Button variant="secondary" onClick={duplicate}>Duplicate</Button>
          {isQ && !dis && (
            <select className={`${inputCls} !w-36`} value={doc.status} onChange={(e) => set({ status: e.target.value as Doc['status'] })}>
              {statuses.map((x) => <option key={x}>{x}</option>)}
            </select>
          )}
          {isQ && !dis && doc.status !== 'rejected' && <Button onClick={convert}>Convert to invoice</Button>}
          {isQ && doc.invoiceId && <Button variant="secondary" onClick={() => nav(`/invoices/${doc.invoiceId}`)}>Open invoice</Button>}
          {!isQ && doc.status === 'draft' && <Button onClick={issue}>Issue invoice</Button>}
          {!isQ && doc.status === 'issued' && <Button variant="danger" onClick={async () => { if (confirm('Cancel this invoice? The record is kept.')) await save({ status: 'cancelled' }) }}>Cancel invoice</Button>}
          <span className="text-sm text-slate-600">{msg}</span>
        </div>
      </div>
      {newCust && (
        <Modal title="New customer" onClose={() => setNewCust(null)}>
          <div className="space-y-3">
            {(['name', 'address', 'phone', 'email', 'gstin'] as const).map((f) => (
              <Field key={f} label={f === 'gstin' ? 'GSTIN (optional)' : f[0].toUpperCase() + f.slice(1)}>
                <input className={inputCls} value={newCust[f]} onChange={(e) => setNewCust({ ...newCust, [f]: e.target.value })} />
              </Field>
            ))}
            <Field label="State"><input list="states" className={inputCls} value={newCust.state} onChange={(e) => setNewCust({ ...newCust, state: e.target.value })} /></Field>
            <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setNewCust(null)}>Cancel</Button><Button onClick={addCustomer}>Save customer</Button></div>
          </div>
        </Modal>
      )}
    </div>
  )
}

const KW_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 40, 50, 75, 100]
/** Suggested panel count for the chosen kW/watt, plus a few either side. */
function countOptions(p: NonNullable<Doc['pkg']>): number[] {
  const base = panelsFor(p.kw, p.panelWatt)
  const set = new Set<number>(p.panelCount ? [p.panelCount] : [])
  if (base) for (let n = Math.max(1, base - 3); n <= base + 3; n++) set.add(n)
  return [...set].sort((x, y) => x - y)
}

function Pick({ value, options, onChange, dis }: { value: string; options: string[]; onChange: (v: string) => void; dis: boolean }) {
  return (
    <select disabled={dis} className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">— select —</option>
      {value && !options.includes(value) && <option value={value}>{value}</option>}
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  )
}

function HeaterFields({ pkg, heater, setPkg, dis }: { pkg: NonNullable<Doc['pkg']>; heater: NonNullable<NonNullable<Doc['pkg']>['heater']>; setPkg: (p: Partial<NonNullable<Doc['pkg']>>) => void; dis: boolean }) {
  const cfg = (p: Partial<typeof heater>) => setPkg(reconfigure(pkg, { heater: { ...heater, ...p } }))
  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
      <div className="text-xs font-semibold uppercase tracking-wider text-slate-600">Water heater details</div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Field label="Capacity (litres per day)"><Pick dis={dis} value={heater.lpd ? String(heater.lpd) : ''} options={HEATER_LPD.map(String)} onChange={(v) => cfg({ lpd: Number(v) })} /></Field>
        <Field label="Make"><input disabled={dis} className={inputCls} placeholder="Brand name" value={heater.make} onChange={(e) => cfg({ make: e.target.value })} /></Field>
        <Field label="Quantity"><NumInput blankZero disabled={dis} value={heater.qty} onChange={(n) => cfg({ qty: n })} /></Field>
      </div>
    </div>
  )
}

function MaintenanceFields({ pkg, maintenance, setPkg, dis }: { pkg: NonNullable<Doc['pkg']>; maintenance: NonNullable<NonNullable<Doc['pkg']>['maintenance']>; setPkg: (p: Partial<NonNullable<Doc['pkg']>>) => void; dis: boolean }) {
  const set = (p: Partial<typeof maintenance>) => setPkg({ maintenance: { ...maintenance, ...p } })
  const setRow = (i: number, p: Partial<(typeof maintenance.rows)[number]>) => set({ rows: maintenance.rows.map((r, j) => (j === i ? { ...r, ...p } : r)) })
  const drag = useReorder(maintenance.rows, (rows) => set({ rows }))
  return (
    <div className="space-y-3">
      <Field label="Subject (printed as SUB:-)"><input disabled={dis} className={inputCls} value={pkg.subject} onChange={(e) => setPkg({ subject: e.target.value })} /></Field>
      <Field label="Introduction (add the site or office name)"><textarea disabled={dis} rows={3} className={inputCls} value={pkg.intro} onChange={(e) => setPkg({ intro: e.target.value })} /></Field>
      <div className="space-y-2">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-600">Particulars &amp; remarks</div>
        {maintenance.rows.map((r, i) => (
          <div key={r.id} {...drag.row(i)} className="flex items-center gap-2 max-sm:border-b max-sm:border-slate-200 max-sm:pb-2">
            {!dis && <DragHandle label={`Row ${i + 1}`} {...drag.handle(i)} />}
            <span className="w-5 text-sm text-slate-600">{i + 1}</span>
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:flex-nowrap">
            <input disabled={dis} aria-label={`Particular ${i + 1}`} placeholder="Particular" className={`${inputCls} sm:flex-[2]`} value={r.item} onChange={(e) => setRow(i, { item: e.target.value })} />
            <input disabled={dis} aria-label={`Remarks ${i + 1}`} placeholder="Remarks" className={`${inputCls} sm:flex-1`} value={r.remarks} onChange={(e) => setRow(i, { remarks: e.target.value })} />
            </div>
            {!dis && <button type="button" className="text-red-600" onClick={() => set({ rows: maintenance.rows.filter((_, j) => j !== i) })} aria-label="Remove row">✕</button>}
          </div>
        ))}
        {!dis && <Button variant="secondary" onClick={() => set({ rows: [...maintenance.rows, { id: newId(), item: '', remarks: '' }] })}>+ Blank line</Button>}
      </div>
      <Field label="Signatory name"><input disabled={dis} className={inputCls} value={maintenance.signatory} onChange={(e) => set({ signatory: e.target.value })} /></Field>
    </div>
  )
}

/** Editable equipment table, pre-filled from the configuration. */
function KitRows({ pkg, setPkg, dis }: { pkg: NonNullable<Doc['pkg']>; setPkg: (p: Partial<NonNullable<Doc['pkg']>>) => void; dis: boolean }) {
  const cols = ([['item', 'Item'], ['qty', 'Qty'], ['panels', 'Panels'], ['total', 'Total capacity'], ['make', 'Make']] as const)
    .filter(([k]) => !(pkg.heater && k === 'panels'))
  return (
    <div className="space-y-2">
      <div className="text-xs font-semibold uppercase tracking-wider text-slate-600">Equipment table</div>
      {pkg.kit.map((r, i) => (
        <div key={r.id} className="flex flex-wrap items-end gap-2 max-sm:border-b max-sm:border-slate-200 max-sm:pb-2 sm:flex-nowrap">
          {cols.map(([k, label]) => (
            <Field key={k} label={label} className={k === 'item' ? 'w-full sm:flex-[3]' : 'w-[calc(50%-0.25rem)] sm:flex-1'}>
              <input disabled={dis} className={inputCls} value={r[k]} onChange={(e) => setPkg({ kit: pkg.kit.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)) })} />
            </Field>
          ))}
        </div>
      ))}
      <Field label="Lines below the table"><textarea disabled={dis} rows={2} className={inputCls} value={pkg.capacityNote} onChange={(e) => setPkg({ capacityNote: e.target.value })} /></Field>
    </div>
  )
}

/** Editable accessories table of a solar panel or water heater quotation. */
function AccessoryRows({ rows, setPkg, dis }: { rows: NonNullable<Doc['pkg']>['accessories']; setPkg: (p: Partial<NonNullable<Doc['pkg']>>) => void; dis: boolean }) {
  const setRow = (i: number, p: Partial<(typeof rows)[number]>) => setPkg({ accessories: rows.map((r, j) => (j === i ? { ...r, ...p } : r)) })
  const drag = useReorder(rows, (accessories) => setPkg({ accessories }))
  return (
    <div className="space-y-2">
      <div className="text-xs font-semibold uppercase tracking-wider text-slate-600">Accessories &amp; installation (item, make, amount)</div>
      {rows.map((r, i) => {
        return (
          <div key={r.id} {...drag.row(i)} className="flex items-center gap-2 max-sm:border-b max-sm:border-slate-200 max-sm:pb-2">
            {!dis && <DragHandle label={`Item ${i + 1}`} {...drag.handle(i)} />}
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:flex-nowrap">
            <input disabled={dis} aria-label={`Item ${i + 1}`} placeholder="Item" className={`${inputCls} sm:flex-[2]`} value={r.item} onChange={(e) => setRow(i, { item: e.target.value })} />
            <input disabled={dis} aria-label={`Make ${i + 1}`} placeholder="Make" className={`${inputCls} sm:flex-1`} value={r.make} onChange={(e) => setRow(i, { make: e.target.value })} />
            <input disabled={dis} aria-label={`Amount ${i + 1}`} placeholder="Amount" className={`${inputCls} sm:flex-1`} value={r.amount} onChange={(e) => setRow(i, { amount: e.target.value })} />
            </div>
            {!dis && <button type="button" className="text-red-600" onClick={() => setPkg({ accessories: rows.filter((_, j) => j !== i) })} aria-label="Remove row">✕</button>}
          </div>
        )
      })}
      {!dis && <Button variant="secondary" onClick={() => setPkg({ accessories: [...rows, { id: newId(), item: '', make: '', amount: '' }] })}>+ Blank line</Button>}
    </div>
  )
}

function PackageEditor({ pkg, setPkg, dis, t }: { pkg: NonNullable<Doc['pkg']>; setPkg: (p: Partial<NonNullable<Doc['pkg']>>) => void; dis: boolean; t: ReturnType<typeof computeTotals> }) {
  const cfg = (p: Partial<NonNullable<Doc['pkg']>>) => setPkg(reconfigure(pkg, p))
  return (
    <div className="space-y-3">
      {pkg.maintenance ? <MaintenanceFields pkg={pkg} maintenance={pkg.maintenance} setPkg={setPkg} dis={dis} /> : pkg.heater ? <HeaterFields pkg={pkg} heater={pkg.heater} setPkg={setPkg} dis={dis} /> : pkg.kw !== undefined && (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-600">System configuration</div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Field label="System kW"><Pick dis={dis} value={pkg.kw ? String(pkg.kw) : ''} options={KW_OPTIONS.map(String)} onChange={(v) => cfg({ kw: Number(v), panelCount: panelsFor(Number(v), pkg.panelWatt) })} /></Field>
            <Field label="Panel make"><Pick dis={dis} value={pkg.panelMake} options={PANEL_MAKES} onChange={(v) => cfg({ panelMake: v })} /></Field>
            <Field label="Panel watt">
              <Pick dis={dis} value={pkg.panelWatt ? String(pkg.panelWatt) : ''} options={PANEL_WATTS.map(String)} onChange={(v) => cfg({ panelWatt: Number(v), panelCount: panelsFor(pkg.kw, Number(v)) })} />
            </Field>
            <Field label="No. of panels"><Pick dis={dis} value={pkg.panelCount ? String(pkg.panelCount) : ''} options={countOptions(pkg).map(String)} onChange={(v) => cfg({ panelCount: Number(v) })} /></Field>
            <Field label="Panel type"><Pick dis={dis} value={pkg.dcr ? 'DCR' : 'Non-DCR'} options={['Non-DCR', 'DCR']} onChange={(v) => cfg({ dcr: v === 'DCR' })} /></Field>
            <Field label="Inverter make"><Pick dis={dis} value={pkg.inverterMake} options={INVERTER_MAKES} onChange={(v) => cfg({ inverterMake: v })} /></Field>
            <Field label="Cable / wiring make"><Pick dis={dis} value={pkg.cableMake} options={CABLE_MAKES} onChange={(v) => cfg({ cableMake: v })} /></Field>
          </div>
          <div className="text-xs text-slate-600">Panel capacity: {Number(((pkg.panelCount * pkg.panelWatt) / 1000).toFixed(2))} kW. Panel count is suggested from kW and watt, and can be overridden.</div>
        </div>
      )}
      <Field label="Reference (their letter no. and date)"><input disabled={dis} placeholder="Your Letter No. ... (Dated: ...)" className={inputCls} value={pkg.reference} onChange={(e) => setPkg({ reference: e.target.value })} /></Field>
      {!pkg.maintenance && <>
        <Field label="Subject (printed as SUB:-)"><input disabled={dis} className={inputCls} value={pkg.subject} onChange={(e) => setPkg({ subject: e.target.value })} /></Field>
        <Field label="Introduction"><textarea disabled={dis} rows={4} className={inputCls} value={pkg.intro} onChange={(e) => setPkg({ intro: e.target.value })} /></Field>
        <KitRows pkg={pkg} setPkg={setPkg} dis={dis} />
        <AccessoryRows rows={pkg.accessories} setPkg={setPkg} dis={dis} />
        <Field label="Payment terms"><textarea disabled={dis} rows={2} className={inputCls} value={pkg.paymentTerms} onChange={(e) => setPkg({ paymentTerms: e.target.value })} /></Field>
        <p className="text-xs text-slate-600">This text is pre-filled and can be edited. Changing a dropdown above rewrites only the text that depends on it.</p>
      </>}

      <div className="ml-auto grid w-full grid-cols-2 sm:w-96 items-center gap-2 text-sm">
        {!pkg.heater && !pkg.maintenance && <>
          <span>Price per kW, incl. GST (₹)</span>
          <NumInput blankZero disabled={dis} value={pkg.kw > 0 && pkg.total > 0 ? Math.round(pkg.total / pkg.kw) : 0} onChange={(n) => setPkg({ total: Math.round(n * pkg.kw) })} />
        </>}
        <span className="font-medium">Total, incl. GST (₹)</span>
        <NumInput blankZero disabled={dis} value={pkg.total} onChange={(n) => setPkg({ total: n })} />
        <span>Discount (₹)</span>
        <NumInput blankZero disabled={dis} value={pkg.discount ?? 0} onChange={(n) => setPkg({ discount: n || undefined })} />
        {!!pkg.discount && <>
          <span className="font-medium">Final total after discount (₹)</span>
          <span className="font-medium">{fmtPaise(Math.round(netTotal(pkg) * 100))}</span>
        </>}
        <span>GST % (used when invoiced)</span>
        <Pick dis={dis} value={String(pkg.gstRate)} options={['0', '5', '12', '18']} onChange={(v) => setPkg({ gstRate: Number(v) })} />
        <span className="col-span-2 text-xs text-slate-600">Taxable {fmtPaise(t.groups[0]?.taxable ?? 0)} + GST {fmtPaise(t.groups[0]?.gst ?? 0)} = {t.words}</span>
      </div>
    </div>
  )
}
