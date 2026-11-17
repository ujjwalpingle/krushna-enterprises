import { pdf } from '@react-pdf/renderer'
import DocumentPdf from './DocumentPdf'
import type { Doc, Settings } from '../lib/types'
import type { Totals } from '../lib/totals'

export async function downloadPdf(doc: Doc, company: Settings, totals: Totals) {
  const blob = await pdf(<DocumentPdf doc={doc} company={company} totals={totals} />).toBlob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${doc.number ?? doc.kind}.pdf`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
