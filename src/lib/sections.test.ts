import { expect, it } from 'vitest'
import { computeTotals } from './totals'
import { sectionOf, withPlain } from './sections'
import type { Doc } from './types'

it('old documents count as solar panel', () => {
  expect(sectionOf({})).toBe('panel')
  expect(sectionOf({ section: 'heater' })).toBe('heater')
})

it('reproduces the INV-2026-005 plain bill: total 11,200 with no GST', () => {
  const lines = [
    { id: '1', description: 'Solar Tube 58-1800', hsn: '', unit: 'Nos', qty: 5, rate: 1500, gstRate: 18 },
    { id: '2', description: 'Gas Kit 58-1800', hsn: '', unit: 'Nos', qty: 20, rate: 150, gstRate: 18 },
    { id: '3', description: 'Kitech FTA & Jointer', hsn: '', unit: 'Nos', qty: 1, rate: 700, gstRate: 18 },
  ]
  const d = withPlain({ plain: true, lines } as Pick<Doc, 'plain' | 'lines'>)
  const t = computeTotals(d.lines, 'intra', null)
  expect(t.grandTotal).toBe(1120000)
  expect(t.words).toBe('Eleven Thousand Two Hundred Only')
  expect(t.groups).toHaveLength(1)
  expect(t.groups[0].gst).toBe(0)
})
