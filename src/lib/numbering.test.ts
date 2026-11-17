import { beforeEach, expect, it } from 'vitest'
import { allocateNumber } from './storage'

beforeEach(() => {
  const m = new Map<string, string>()
  ;(globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k),
  }
})

it('invoice numbers follow the order invoices are issued, not the quotation order', async () => {
  const rohanQ = await allocateNumber('QT', '2026-09-16')
  const shyamQ = await allocateNumber('QT', '2026-09-17')
  expect([rohanQ, shyamQ]).toEqual(['QT-2026-27-001', 'QT-2026-27-002'])
  // Shyam's deal closes first, so his invoice is issued first.
  const shyamInv = await allocateNumber('INV', '2026-10-01')
  const rohanInv = await allocateNumber('INV', '2026-10-05')
  expect([shyamInv, rohanInv]).toEqual(['INV-2026-27-001', 'INV-2026-27-002'])
})

it('restarts each financial year (April)', async () => {
  await allocateNumber('INV', '2026-03-31')
  expect(await allocateNumber('INV', '2026-04-01')).toBe('INV-2026-27-001')
})
