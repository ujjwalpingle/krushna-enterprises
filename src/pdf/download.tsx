import { pdf } from '@react-pdf/renderer'
import DocumentPdf from './DocumentPdf'
import type { Doc, Settings } from '../lib/types'
import type { Totals } from '../lib/totals'

/** Phones: opens the share sheet with the PDF attached (WhatsApp, email...). Otherwise downloads it and opens WhatsApp with a message. */
/** e.g. "Krushna Enterprises Quotation - Range Forest Officer.pdf" */
export function pdfFileName(doc: Doc, company: Settings): string {
  const kind = doc.kind === 'quotation' ? 'Quotation' : doc.plain ? 'Bill' : 'Invoice'
  const clean = (x: string) => x.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim()
  const customer = clean(doc.billTo.name)
  const base = clean(`${company.businessName} ${kind}${customer ? ` - ${customer}` : ''}`).slice(0, 120).trim()
  return `${base}.pdf`
}

let cached: { key: string; blob: Blob } | null = null

/**
 * Phones only allow the share sheet right after a tap. If building the PDF takes too long the
 * browser refuses; the PDF is kept so a second tap shares instantly.
 */
export async function sharePdf(doc: Doc, company: Settings, totals: Totals): Promise<string> {
  const key = JSON.stringify([doc, company, totals])
  const blob = cached?.key === key ? cached.blob : await pdf(<DocumentPdf doc={doc} company={company} totals={totals} />).toBlob()
  cached = { key, blob }
  const name = pdfFileName(doc, company)
  const file = new File([blob], name, { type: 'application/pdf' })
  const label = doc.kind === 'invoice' ? 'Tax invoice' : 'Quotation'
  const text = `${label} ${doc.number ?? ''} from ${company.businessName}. Please find it attached.`
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name, text }); return '' } catch (e) {
      const n = (e as Error).name
      if (n === 'AbortError') return ''
      return n === 'NotAllowedError' ? 'Your phone needs one more tap: press Share again.' : 'Could not open sharing. Use Download PDF instead.'
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank')
  return 'PDF downloaded. Attach it in the WhatsApp chat that opened.'
}

export async function downloadPdf(doc: Doc, company: Settings, totals: Totals) {
  const blob = await pdf(<DocumentPdf doc={doc} company={company} totals={totals} />).toBlob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = pdfFileName(doc, company)
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
