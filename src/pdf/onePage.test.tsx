import { writeFileSync } from 'node:fs'
import { renderToBuffer } from '@react-pdf/renderer'
import { expect, it } from 'vitest'
import DocumentPdf from './DocumentPdf'
import { DEFAULT_SETTINGS, applyHeaterConfig, defaultPackage, heaterPackage, maintenancePackage } from '../lib/defaults'
import { computeTotals } from '../lib/totals'
import type { Doc, Package } from '../lib/types'

const heater = heaterPackage()
const cases: [string, Package][] = [
  ['panel', defaultPackage()],
  ['heater', applyHeaterConfig(heater, { ...heater.heater!, lpd: 1000, make: 'Test Make' })],
  ['maintenance', maintenancePackage()],
]

it.each(cases)('fits the default %s quotation on one page', async (name, pkg) => {
  // The digitally signed copy also carries a discount, so both layouts are checked.
  for (const digitalSign of [false, true]) {
    const discount = digitalSign ? 15000 : undefined
    const net = 965000 - (discount ?? 0)
    const t = computeTotals([{ id: 'a', description: 'Work', hsn: '', unit: 'Nos', qty: 1, rate: net, gstRate: 0 }], 'intra', net)
    const doc: Doc = { id: name, kind: 'quotation', number: 'QT-2026-27-001', date: '2026-09-16', validUntil: '', status: 'draft', customerId: null,
      billTo: { name: 'Mr. Test Customer Name,', address: 'S.No.72, Example Niwas, Example Mala,\nExample Village, Nashik (M Corp.),\nTaluka: Nashik, District: Nashik - 422003', gstin: '' },
      shipTo: { name: '', address: '', gstin: '' }, placeOfSupply: 'Maharashtra', lines: [], finalAmount: net, notes: '', digitalSign,
      pkg: { ...pkg, total: 965000, discount, reference: 'Your Letter No. ABC/Quotation/751 (Dated: 24/08/2026)' }, createdAt: '', updatedAt: '' }
    const buf = await renderToBuffer(<DocumentPdf doc={doc} company={DEFAULT_SETTINGS} totals={t} />)
    if (process.env.PDF_DIR) writeFileSync(`${process.env.PDF_DIR}/onepage-${name}-${digitalSign ? 'digital' : 'manual'}.pdf`, buf)
    expect(buf.toString('latin1').match(/\/Type \/Page\b/g)).toHaveLength(1)
  }
})
