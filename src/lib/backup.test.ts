import { expect, it, vi } from 'vitest'
import { customersRepo, docsRepo, exportBackup } from './storage'
import { DEFAULT_SETTINGS, newDoc } from './defaults'
import { issueBlocker } from './totals'

// Always use the in-memory store, never the real database.
vi.mock('./supabase', () => ({ isCloud: false, supabase: null }))
const mem = new Map<string, string>()
vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) })

it('backs up saved records', async () => {
  await customersRepo.save({ id: 'c', name: 'Test', address: '', state: '', phone: '', email: '', gstin: '' })
  const d = await docsRepo.save(newDoc('invoice', DEFAULT_SETTINGS))
  const b = JSON.parse(await exportBackup())
  expect([b.app, b.customers.length, b.docs[0].id]).toEqual(['krushna-enterprises', 1, d.id])
  expect(Object.keys(b)).toEqual(expect.arrayContaining(['products', 'services', 'settings', 'counters']))
})

it('blocks issuing an invoice with a missing price', () => {
  expect(issueBlocker([{ qty: 1, rate: 100 }, { qty: 1, rate: 0 }], 10000)).toContain('Line 2')
  expect(issueBlocker([{ qty: 0, rate: 100 }], 0)).toContain('Line 1')
  expect(issueBlocker([{ qty: 1, rate: 100 }], 0)).toContain('total')
  expect(issueBlocker([{ qty: 1, rate: 100 }], 10000)).toBe('')
})
