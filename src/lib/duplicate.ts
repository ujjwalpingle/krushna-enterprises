import { docsRepo, newId } from './storage'
import { today } from './defaults'
import type { Doc } from './types'

/** Copy a document as a fresh draft (new id, no number, no payments) so only the customer needs changing. */
export async function duplicateDoc(d: Doc): Promise<Doc> {
  const now = new Date().toISOString()
  return docsRepo.save({
    ...d, id: newId(), number: null, date: today(), status: 'draft',
    quotationId: undefined, invoiceId: undefined, totals: undefined, company: undefined, payments: undefined,
    lines: d.lines.map((l) => ({ ...l, id: newId() })), createdAt: now, updatedAt: now,
  })
}
