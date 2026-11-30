import { writeFileSync } from 'node:fs'
import { renderToBuffer } from '@react-pdf/renderer'
import { expect, it } from 'vitest'
import DocumentPdf from './DocumentPdf'
import { DEFAULT_SETTINGS, applyConfig, applyHeaterConfig, heaterPackage, maintenancePackage, newPackage, panelsFor } from '../lib/defaults'
import { computeTotals } from '../lib/totals'
import type { Doc, Line } from '../lib/types'

const L = (description: string, hsn: string, qty: number, rate: number, gstRate: number): Line =>
  ({ id: description, description, hsn, unit: 'Nos', qty, rate, gstRate })

const lines = [
  L('Redren 540W Mono DCR Solar Module', '85414300', 6, 17500, 12), L('Cathode Power Solar Inverter', '85044090', 1, 24500, 12),
  L('ACDB & DCDB', '85381090', 2, 1950, 18), L('Solar Net Meter / Gen Meter', '90283010', 2, 2250, 18),
  L('Cu 6 SQ mm Copper Cable', '85446020', 120, 49.166667, 18), L('Cu Flex 2.5 SQ mm Cable', '85446020', 250, 20.764, 18),
  L('DC Cable', '85446090', 100, 32.38, 18), L('Solar Structure', '73089090', 140, 124.092857, 18),
]
const party = { name: 'Purushottam Rajaram Sonawane', address: 'RNOS Sarvadnya RH, S.No. 243, Plot No. 37-38, Ras-Meri Link Road, Nashik - 422003', gstin: '' }

it('renders the sample invoice to a PDF', async () => {
  const t = computeTotals(lines, 'intra', 192000)
  expect(t.grandTotal).toBe(19200000)
  expect(t.words).toBe('One Lakh Ninety-Two Thousand Only')
  const doc: Doc = { id: 'x', kind: 'invoice', number: 'INV-2025-26-001', date: '2025-10-18', validUntil: '', status: 'issued',
    customerId: null, billTo: party, shipTo: party, placeOfSupply: 'Maharashtra', lines, finalAmount: 192000, notes: '', createdAt: '', updatedAt: '' }
  const buf = await renderToBuffer(<DocumentPdf doc={doc} company={DEFAULT_SETTINGS} totals={t} />)
  expect(buf.subarray(0, 4).toString()).toBe('%PDF')
  if (process.env.PDF_OUT) writeFileSync(process.env.PDF_OUT, buf)
})

it('renders the 20 kW rate quotation (Rs 9,65,000 inclusive of GST)', async () => {
  const pkg = { ...applyConfig({ ...newPackage(), kw: 20, panelWatt: 600, panelCount: panelsFor(20, 600), panelMake: 'Waaree', inverterMake: 'SOLARYAAN', cableMake: 'POLYCAB' }), total: 965000, reference: 'Your Letter No. RFO/Quotation/751 (Dated: 24/08/2026)' }
  const rate = Number((965000 / 1.12).toFixed(6))
  const lines = [{ id: 'a', description: 'Solar power system', hsn: '8541', unit: 'Nos', qty: 1, rate, gstRate: 12 }]
  const t = computeTotals(lines, 'intra', 965000)
  expect(t.grandTotal).toBe(96500000)
  expect(t.words).toBe('Nine Lakh Sixty-Five Thousand Only')
  const doc: Doc = { id: 'q', kind: 'quotation', number: 'QT-2026-27-001', date: '2026-09-16', validUntil: '', status: 'draft', customerId: null,
    billTo: { name: 'Range Forest Officer', address: 'Untwadi, Nashik - 422008', gstin: '' }, shipTo: { name: '', address: '', gstin: '' },
    placeOfSupply: 'Maharashtra', lines, finalAmount: 965000, notes: '', pkg, createdAt: '', updatedAt: '' }
  const buf = await renderToBuffer(<DocumentPdf doc={doc} company={DEFAULT_SETTINGS} totals={t} />)
  expect(buf.subarray(0, 4).toString()).toBe('%PDF')
  if (process.env.PDF_OUT2) writeFileSync(process.env.PDF_OUT2, buf)
})

it('renders the INV-2026-005 plain bill (solar water heater, Rs 11,200)', async () => {
  const lines: Line[] = [L('Solar Tube 58-1800', '', 5, 1500, 0), L('Gas Kit 58-1800', '', 20, 150, 0), L('Kitech FTA & Jointer', '', 1, 700, 0)]
  const t = computeTotals(lines, 'intra', null)
  expect(t.grandTotal).toBe(1120000)
  const doc: Doc = { id: 'b', kind: 'invoice', number: 'INV-2026-005', date: '2026-08-23', validUntil: '', status: 'issued', customerId: null, plain: true, section: 'heater',
    subject: 'Bill for raw material supply (Solar Water Heater)', billTo: { name: 'Office of the Forest Range Officer, Nashik', address: '', gstin: '' },
    shipTo: { name: '', address: '', gstin: '' }, placeOfSupply: 'Maharashtra', lines, finalAmount: null, notes: '', createdAt: '', updatedAt: '' }
  const buf = await renderToBuffer(<DocumentPdf doc={doc} company={DEFAULT_SETTINGS} totals={t} />)
  expect(buf.subarray(0, 4).toString()).toBe('%PDF')
  if (process.env.PDF_OUT3) writeFileSync(process.env.PDF_OUT3, buf)
})

it('renders the maintenance and water heater quotations', async () => {
  const heater = heaterPackage()
  // A blank line in the middle of the table, followed by a filled one.
  const withBlank = (p: ReturnType<typeof maintenancePackage>) => ({ ...p, maintenance: { ...p.maintenance!, rows: [...p.maintenance!.rows, { id: 'blank', item: '', remarks: '' }, { id: 'last', item: 'Row after the blank line', remarks: 'Included' }] } })
  const cases = [
    { pkg: withBlank({ ...maintenancePackage(), total: 150000 }), name: 'maintenance' },
    { pkg: { ...applyHeaterConfig(heater, { ...heater.heater!, lpd: 200, make: 'Test Make' }), total: 150000 }, name: 'heater' },
  ]
  const t = computeTotals([L('Work', '', 1, 150000, 0)], 'intra', 150000)
  for (const { pkg, name } of cases) {
    const doc: Doc = { id: name, kind: 'quotation', number: 'QT-2026-27-002', date: '2026-09-30', validUntil: '', status: 'draft', customerId: null,
      billTo: { name: 'Range Forest Officer', address: 'Untwadi, Van Visram Gruha, Samaji Chowk, Nashik - 422002', gstin: '' }, shipTo: { name: '', address: '', gstin: '' },
      placeOfSupply: 'Maharashtra', lines: [], finalAmount: 150000, notes: '', pkg, createdAt: '', updatedAt: '' }
    const buf = await renderToBuffer(<DocumentPdf doc={doc} company={DEFAULT_SETTINGS} totals={t} />)
    expect(buf.subarray(0, 4).toString()).toBe('%PDF')
    if (process.env.PDF_DIR) writeFileSync(`${process.env.PDF_DIR}/${name}.pdf`, buf)
    for (const [suffix, extra] of [['digital', {}], ['digital-invoice', { kind: 'invoice', pkg: undefined }], ['digital-bill', { kind: 'invoice', pkg: undefined, plain: true }]] as const) {
      const signed = await renderToBuffer(<DocumentPdf doc={{ ...doc, ...extra, digitalSign: true }} company={DEFAULT_SETTINGS} totals={t} />)
      expect(signed.subarray(0, 4).toString()).toBe('%PDF')
      if (process.env.PDF_DIR) writeFileSync(`${process.env.PDF_DIR}/${name}-${suffix}.pdf`, signed)
    }
  }
})
