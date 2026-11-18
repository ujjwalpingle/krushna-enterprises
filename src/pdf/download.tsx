import { pdf } from '@react-pdf/renderer'
import DocumentPdf from './DocumentPdf'
import type { Doc, Settings } from '../lib/types'
import type { Totals } from '../lib/totals'

/** Phones: opens the share sheet with the PDF attached (WhatsApp, email...). Otherwise downloads it and opens WhatsApp with a message. */
export async function sharePdf(doc: Doc, company: Settings, totals: Totals): Promise<string> {
  const blob = await pdf(<DocumentPdf doc={doc} company={company} totals={totals} />).toBlob()
  const name = `${doc.number ?? doc.kind}.pdf`
  const file = new File([blob], name, { type: 'application/pdf' })
  const label = doc.kind === 'invoice' ? 'Tax invoice' : 'Quotation'
  const text = `${label} ${doc.number ?? ''} from ${company.businessName}. Please find it attached.`
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name, text }); return '' } catch { return 'Share cancelled.' }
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
  a.download = `${doc.number ?? doc.kind}.pdf`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
