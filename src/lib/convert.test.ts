import { expect, it, vi } from 'vitest'
import { convertToInvoice, removeDraft } from './convert'
import { docsRepo } from './storage'
import { DEFAULT_SETTINGS, newDoc } from './defaults'

// Always use the in-memory store, never the real database.
vi.mock('./supabase', () => ({ isCloud: false, supabase: null }))
const mem = new Map<string, string>()
vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) })

it('converts a quotation, and deleting the draft invoice allows converting again', async () => {
  const q = await docsRepo.save({ ...newDoc('quotation', DEFAULT_SETTINGS), section: 'heater' })
  const inv = await convertToInvoice(q)
  expect([inv.kind, inv.status, inv.number, inv.quotationId, inv.subject]).toEqual(['invoice', 'draft', null, q.id, 'Bill for solar water heater'])
  const converted = (await docsRepo.get(q.id))!
  expect([converted.status, converted.invoiceId]).toEqual(['converted', inv.id])
  expect(converted.number).toBeTruthy()

  await removeDraft(inv)
  const reopened = (await docsRepo.get(q.id))!
  expect([reopened.status, reopened.invoiceId]).toEqual(['accepted', undefined])
})
