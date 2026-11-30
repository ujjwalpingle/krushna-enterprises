import { allocateNumber, docsRepo, getSettings, newId } from './storage'
import { today } from './defaults'
import { SECTION_STARTERS, sectionOf } from './sections'
import type { Doc } from './types'

/** Creates a draft invoice from a saved quotation and marks the quotation as converted. */
export async function convertToInvoice(q: Doc): Promise<Doc> {
  const now = new Date().toISOString()
  // A duplicated quotation has no number until it is saved.
  const number = q.number ?? await allocateNumber((await getSettings()).quotationPrefix, q.date)
  const inv = await docsRepo.save({
    ...q, id: newId(), kind: 'invoice', number: null, date: today(), validUntil: '', status: 'draft',
    subject: q.subject || SECTION_STARTERS[sectionOf(q)].subject,
    quotationId: q.id, invoiceId: undefined, pkg: undefined, totals: undefined, company: undefined,
    lines: q.lines.map((l) => ({ ...l, id: newId() })), createdAt: now, updatedAt: now,
  })
  await docsRepo.save({ ...q, number, status: 'converted', invoiceId: inv.id, updatedAt: now })
  return inv
}

/** Deletes a draft. If it was an invoice made from a quotation, that quotation can be converted again. */
export async function removeDraft(d: Doc): Promise<void> {
  await docsRepo.remove(d.id)
  if (!d.quotationId) return
  const q = await docsRepo.get(d.quotationId)
  if (q?.invoiceId === d.id) await docsRepo.save({ ...q, status: 'accepted', invoiceId: undefined, updatedAt: new Date().toISOString() })
}
