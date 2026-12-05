import { Document, Font, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import type { Doc, Settings } from '../lib/types'
import LogoPdf from './LogoPdf'
import { fmtPaise, fmtQty, type Totals } from '../lib/totals'

Font.registerHyphenationCallback((w) => [w]) // never split words across lines

const S = StyleSheet.create({
  page: { fontFamily: 'Times-Roman', fontSize: 10.5, paddingTop: 40, paddingBottom: 60, paddingHorizontal: 42 },
  c: { textAlign: 'center' }, b: { fontFamily: 'Times-Bold' },
  row: { flexDirection: 'row', borderBottomWidth: 0.7, borderLeftWidth: 0.7, borderRightWidth: 0.7, borderColor: '#000' },
  cell: { padding: 3, borderLeftWidth: 0.7, borderColor: '#000' },
})
const W = { sr: '8%', desc: '44%', hsn: '16%', qty: '10%', amt: '22%' }

function SumRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={S.row} wrap={false}>
      <Text style={[{ width: W.sr, padding: 3 }, { width: '78%', textAlign: 'right', padding: 3 }, bold ? S.b : {}]}>{label}</Text>
      <Text style={[S.cell, { width: '22%', textAlign: 'right' }, bold ? S.b : {}]}>{value}</Text>
    </View>
  )
}

const up = (x: string) => x.toUpperCase()
const dmy = (d: string) => d.split('-').reverse().join('-')
const B = { borderWidth: 0.7, borderColor: '#000' }

/** Table rows with a serial number first. Fully blank rows stay unnumbered, and every empty cell keeps its height. */
function numbered(rows: string[][]): string[][] {
  let n = 0
  return rows.map((r) => [r.some((c) => c.trim()) ? String(++n) : '', ...r].map((c) => c || ' '))
}

const signNote = (what: 'quotation' | 'invoice' | 'bill') => `This is a digitally signed ${what} and does not require a signature.`

function Grid({ widths, head, rows, boldLast, aligns }: { widths: string[]; head: string[]; rows: string[][]; boldLast?: boolean; aligns?: ('center' | 'left' | 'right')[] }) {
  const cell = (w: string, i: number, bold?: boolean) => ({
    width: w, paddingVertical: 3, paddingHorizontal: 6, textAlign: aligns?.[i] ?? (i === 0 ? 'center' : 'left'),
    borderLeftWidth: i ? 0.7 : 0, borderColor: '#000', fontFamily: bold ? 'Times-Bold' : 'Times-Roman',
  })
  return (
    <View style={{ ...B, marginTop: 8 }}>
      <View style={{ flexDirection: 'row', borderBottomWidth: 0.7, backgroundColor: '#ececec' }} wrap={false}>
        {head.map((h, i) => <Text key={h} style={cell(widths[i], i, true)}>{up(h)}</Text>)}
      </View>
      {rows.map((r, ri) => {
        const last = boldLast && ri === rows.length - 1
        return (
          <View key={ri} style={{ flexDirection: 'row', borderBottomWidth: ri === rows.length - 1 ? 0 : 0.7, backgroundColor: last ? '#ececec' : undefined }} wrap={false}>
            {r.map((c, i) => <Text key={i} style={cell(widths[i], i, last)}>{c}</Text>)}
          </View>
        )
      })}
    </View>
  )
}

const rupees = (n: number) => new Intl.NumberFormat('en-IN').format(Math.round(n))

function PackagePdf({ doc, company: c, totals: t }: { doc: Doc; company: Settings; totals: Totals }) {
  const p = doc.pkg!
  const total = rupees(t.grandTotal / 100)
  return (
    <Document title={`Quotation ${doc.number ?? ''}`}>
      <Page size="A4" style={[S.page, { fontSize: p.discount ? 9.4 : 10, paddingTop: 22, paddingBottom: 36 }]}>
        <View style={{ alignItems: 'center', marginBottom: 4 }}><LogoPdf size={46} /></View>
        <Text style={[S.c, S.b, { fontSize: 17 }]}>{up(c.businessName)}</Text>
        <Text style={[S.c, { marginTop: 3 }]}>{up(c.address)}</Text>
        <Text style={S.c}>PHONE: {c.phone}    EMAIL: {c.email}</Text>
        <Text style={[S.c, S.b]}>GSTIN: {c.gstin}</Text>
        <Text style={[S.c, S.b, { marginTop: 6 }]}>{up(c.tagline)}</Text>
        <View style={{ borderBottomWidth: 0.7, marginTop: 6, marginBottom: 8 }} />

        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={S.b}>TO,</Text>
          <Text style={S.b}>DATE: {dmy(doc.date)}</Text>
        </View>
        <Text style={S.b}>{doc.billTo.name}</Text>
        {doc.billTo.address ? <Text style={S.b}>{doc.billTo.address}</Text> : null}
        {doc.billTo.gstin ? <Text style={S.b}>GSTIN: {doc.billTo.gstin}</Text> : null}

        <Text style={[S.b, { marginTop: 9 }]}>SUB: {up(p.subject)}</Text>
        {p.reference ? <Text style={[S.b, { marginTop: 4 }]}>Ref: {p.reference}</Text> : null}
        <Text style={{ marginTop: 8 }}>Sir,</Text>
        <Text style={{ marginTop: 4, textAlign: 'justify' }}>{p.intro}</Text>

        {p.heater
          ? <Grid widths={['11%', '41%', '11%', '17%', '20%']} head={['Sr. No.', 'Solar water heater', 'Qty', 'Capacity', 'Make']}
              rows={p.kit.map((r, i) => [String(i + 1), r.item, r.qty, r.total, r.make])} />
          : <Grid widths={['11%', '30%', '11%', '14%', '14%', '20%']} head={['Sr. No.', 'Solar kit / equipment', 'Qty', 'Panels', 'Total', 'Make']}
              rows={p.kit.map((r, i) => [String(i + 1), r.item, r.qty, r.panels, r.total, r.make])} />}
        {p.capacityNote ? <Text style={[S.b, { marginTop: 8 }]}>{up(p.capacityNote)}</Text> : null}

        <Grid widths={['11%', '39%', '25%', '25%']} head={['Sr. No.', p.heater ? 'Accessories & installation' : 'Accessories, cables & wiring', 'Make', 'Amount']}
          rows={[...numbered(p.accessories.map((r) => [r.item, r.make, r.amount])),
            ...(p.discount ? [[' ', 'Total', ' ', `${rupees(p.total)}/-`], [' ', 'Less: Discount', ' ', `- ${rupees(p.discount)}/-`]] : []),
            ['', 'FINAL TOTAL – Inclusive of all applicable GST', '', `${total}/-`]]} boldLast />
        <Text style={{ marginTop: 6 }}><Text style={S.b}>Amount in words: </Text>{t.words}.</Text>

        <View wrap={false} style={{ marginTop: 8 }}>
          <Text style={[S.b, { textDecoration: 'underline' }]}>PAYMENT TERMS</Text>
          <Text style={{ marginTop: 3 }}>1. {p.paymentTerms}</Text>
          {c.quotationTerms ? <Text style={{ marginTop: 3 }}>{c.quotationTerms}</Text> : null}
          {doc.validUntil ? <Text style={{ marginTop: 3 }}>This quotation is valid until {dmy(doc.validUntil)}.</Text> : null}
          {doc.notes ? <Text style={{ marginTop: 3 }}>{doc.notes}</Text> : null}
        </View>

        <Text wrap={false} style={{ marginTop: 9 }}>We look forward to your valued order and assure you of our best services at all times.</Text>
        {/* Bank details and signature share a row so a standard quotation fits on one page. */}
        <View wrap={false} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 10 }}>
          <View style={{ width: '56%' }}>
            <View style={B}>
              <Text style={[S.b, { textAlign: 'center', padding: 3, borderBottomWidth: 0.7 }]}>BANK DETAILS</Text>
              {([['Bank Name', c.bankName], ['A/C', c.bankAccount], ['IFSC', c.ifsc], ...(c.bankBranch ? [['Branch', c.bankBranch]] : [])] as string[][]).map(([k, v], i, a) => (
                <View key={k} style={{ flexDirection: 'row', borderBottomWidth: i === a.length - 1 ? 0 : 0.7 }}>
                  <Text style={[S.b, { width: '35%', padding: 3 }]}>{k}</Text><Text style={{ padding: 3, borderLeftWidth: 0.7 }}>{v}</Text>
                </View>
              ))}
            </View>
          </View>
          <View style={{ width: '40%' }}>
            <Text>Yours faithfully,</Text>
            <Text style={S.b}>FOR {up(c.businessName)}</Text>
            {doc.digitalSign ? <Text style={{ marginTop: 8 }}>{signNote('quotation')}</Text> : <>
              <View style={{ width: 150, borderBottomWidth: 0.7, marginTop: 24 }} />
              <Text style={S.b}>AUTHORISED SIGNATORY</Text>
            </>}
          </View>
        </View>

        <Text fixed style={{ position: 'absolute', bottom: 16, right: 42, fontSize: 9 }} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
      </Page>
    </Document>
  )
}

/** Repair and maintenance quotation: particulars and remarks with one lump sum. */
function MaintenancePdf({ doc, company: c, totals: t }: { doc: Doc; company: Settings; totals: Totals }) {
  const p = doc.pkg!
  const m = p.maintenance!
  const total = rupees(t.grandTotal / 100)
  return (
    <Document title={`Quotation ${doc.number ?? ''}`}>
      <Page size="A4" style={[S.page, { fontSize: 10, paddingTop: 28, paddingBottom: 44 }]}>
        <View style={{ alignItems: 'center', marginBottom: 4 }}><LogoPdf size={56} /></View>
        <Text style={[S.c, S.b, { fontSize: 17 }]}>{up(c.businessName)}</Text>
        <Text style={[S.c, { marginTop: 3 }]}>{up(c.address)}</Text>
        <Text style={S.c}>PHONE: {c.phone}    EMAIL: {c.email}</Text>
        <Text style={[S.c, S.b]}>GSTIN: {c.gstin}</Text>
        <Text style={[S.c, S.b, { marginTop: 6 }]}>{up(c.tagline)}</Text>
        <View style={{ borderBottomWidth: 0.7, marginTop: 8, marginBottom: 12 }} />

        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={S.b}>TO,</Text>
          <Text style={S.b}>DATE: {dmy(doc.date)}</Text>
        </View>
        <Text style={S.b}>{doc.billTo.name}</Text>
        {doc.billTo.address ? <Text style={S.b}>{doc.billTo.address}</Text> : null}
        {doc.billTo.gstin ? <Text style={S.b}>GSTIN: {doc.billTo.gstin}</Text> : null}

        <Text style={[S.b, { marginTop: 14 }]}>SUB:- {up(p.subject)}</Text>
        {p.reference ? <Text style={[S.b, { marginTop: 4 }]}>Ref: {p.reference}</Text> : null}
        <Text style={[S.b, { marginTop: 18 }]}>SIR,</Text>
        <Text style={{ marginTop: 6, lineHeight: 1.1 }}>{up(p.intro)}</Text>

        <View style={{ marginTop: 18 }}>
          <Grid widths={['11%', '45%', '44%']} head={['Sr. No.', 'Particulars', 'Remarks']}
            rows={numbered(m.rows.map((r) => [r.item, r.remarks]))} />
          {(p.discount ? [['Total', `${rupees(p.total)}/-`], ['Less: Discount', `- ${rupees(p.discount)}/-`]] : []).map(([label, value]) => (
            <View key={label} style={{ ...B, borderTopWidth: 0, flexDirection: 'row' }} wrap={false}>
              <Text style={{ width: '56%', paddingVertical: 3, textAlign: 'center' }}>{label}</Text>
              <Text style={{ width: '44%', paddingVertical: 3, paddingHorizontal: 6, borderLeftWidth: 0.7 }}>{value}</Text>
            </View>
          ))}
          <View style={{ ...B, borderTopWidth: 0, flexDirection: 'row', backgroundColor: '#ececec' }} wrap={false}>
            <Text style={[S.b, { width: '56%', paddingVertical: 3, textAlign: 'center' }]}>FINAL TOTAL – Inclusive of All Applicable GST</Text>
            <Text style={[S.b, { width: '44%', paddingVertical: 3, paddingHorizontal: 6, borderLeftWidth: 0.7 }]}>{total}/-</Text>
          </View>
        </View>
        {doc.validUntil ? <Text style={{ marginTop: 8 }}>This quotation is valid until {dmy(doc.validUntil)}.</Text> : null}
        {doc.notes ? <Text style={{ marginTop: 8 }}>{doc.notes}</Text> : null}

        <View wrap={false} style={{ marginTop: 36, width: '75%', alignSelf: 'center' }}>
          <View style={B}>
            <Text style={[S.b, { textAlign: 'center', padding: 4, borderBottomWidth: 0.7 }]}>BANK DETAILS</Text>
            {([['Bank Name', c.bankName], ['A/C', c.bankAccount], ['IFSC', c.ifsc], ...(c.bankBranch ? [['Branch', c.bankBranch]] : [])] as string[][]).map(([k, v], i, a) => (
              <View key={k} style={{ flexDirection: 'row', borderBottomWidth: i === a.length - 1 ? 0 : 0.7 }}>
                <Text style={[S.b, { width: '20%', padding: 4 }]}>{k}</Text><Text style={{ padding: 4, borderLeftWidth: 0.7 }}>{v}</Text>
              </View>
            ))}
          </View>
        </View>

        <View wrap={false} style={{ marginTop: 40 }}>
          <Text style={S.b}>For {up(c.businessName)}</Text>
          {m.signatory ? <Text style={[S.b, { marginTop: 18 }]}>{up(m.signatory)}</Text> : null}
          {doc.digitalSign ? <Text style={{ marginTop: 8 }}>{signNote('quotation')}</Text> : null}
        </View>

        <Text fixed style={{ position: 'absolute', bottom: 24, right: 42, fontSize: 9 }} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
      </Page>
    </Document>
  )
}

/** Plain bill: items and a total only, no GST lines (matches the INV-2026-005 sample). */
function PlainBillPdf({ doc, company: c, totals: t }: { doc: Doc; company: Settings; totals: Totals }) {
  const lines = t.groups.flatMap((g) => g.lines)
  const rate = (i: number) => (doc.lines[i] ? doc.lines[i].rate.toFixed(2) : '')
  const rows = lines.map((l, i) => [String(l.serial), l.description, fmtQty(l.qty), rate(i), fmtPaise(l.amount)])
  rows.push(...(t.roundOff !== 0 ? [['', 'Round off', '', '', fmtPaise(t.roundOff)]] : []), ['', 'TOTAL', '', '', fmtPaise(t.grandTotal)])
  return (
    <Document title={`Bill ${doc.number ?? ''}`}>
      <Page size="A4" style={[S.page, { fontSize: 10.5, paddingTop: 28, paddingBottom: 44 }]}>
        <View style={{ alignItems: 'center', marginBottom: 4 }}><LogoPdf size={56} /></View>
        <Text style={[S.c, S.b, { fontSize: 17 }]}>{up(c.businessName)}</Text>
        <Text style={[S.c, { marginTop: 3 }]}>{up(c.address)}</Text>
        <Text style={S.c}>PHONE: {c.phone}    EMAIL: {c.email}</Text>
        <Text style={[S.c, S.b]}>GSTIN: {c.gstin}</Text>
        <View style={{ borderBottomWidth: 0.7, marginTop: 8, marginBottom: 12 }} />

        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={S.b}>TO,</Text>
          <Text style={S.b}>BILL NO:- {doc.number ?? ''}</Text>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={[S.b, { maxWidth: '65%' }]}>{up(doc.billTo.name)}</Text>
          <Text style={S.b}>DATE:- {dmy(doc.date).replace(/-/g, '/')}</Text>
        </View>
        {doc.billTo.address ? <Text style={[S.b, { maxWidth: '65%' }]}>{up(doc.billTo.address)}</Text> : null}
        {doc.billTo.gstin ? <Text style={S.b}>GSTIN: {doc.billTo.gstin}</Text> : null}
        {doc.subject ? <Text style={[S.b, { marginTop: 14 }]}>SUB:- {up(doc.subject)}</Text> : null}

        <Grid widths={['10%', '42%', '12%', '16%', '20%']} head={['Sr. No.', 'Description', 'Qty', 'Rate (Rs.)', 'Amount (Rs.)']}
          aligns={['center', 'left', 'center', 'right', 'right']} rows={rows} boldLast />
        <Text style={{ marginTop: 8 }}><Text style={S.b}>AMOUNT IN WORDS: </Text>RUPEES {up(t.words)}</Text>
        {doc.notes ? <Text style={{ marginTop: 6 }}>{doc.notes}</Text> : null}

        <View wrap={false} style={{ marginTop: 14, width: '60%' }}>
          <View style={B}>
            <Text style={[S.b, { textAlign: 'center', padding: 3, borderBottomWidth: 0.7 }]}>BANK DETAILS</Text>
            {([['Bank Name', c.bankName], ['A/C', c.bankAccount], ['IFSC', c.ifsc], ...(c.bankBranch ? [['Branch', c.bankBranch]] : [])] as string[][]).map(([k, v], i, a) => (
              <View key={k} style={{ flexDirection: 'row', borderBottomWidth: i === a.length - 1 ? 0 : 0.7 }}>
                <Text style={[S.b, { width: '35%', padding: 3 }]}>{k}</Text><Text style={{ padding: 3, borderLeftWidth: 0.7 }}>{v}</Text>
              </View>
            ))}
          </View>
        </View>

        <View wrap={false} style={{ marginTop: 24 }}>
          <Text style={S.b}>FOR {up(c.businessName)}</Text>
          {doc.digitalSign ? <Text style={{ marginTop: 8 }}>{signNote('bill')}</Text> : <>
            <View style={{ width: 150, borderBottomWidth: 0.7, marginTop: 30 }} />
            <Text style={S.b}>AUTHORISED SIGNATORY</Text>
          </>}
        </View>
        <Text fixed style={{ position: 'absolute', bottom: 24, right: 42, fontSize: 9 }} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
      </Page>
    </Document>
  )
}

export default function DocumentPdf({ doc, company: c, totals: t }: { doc: Doc; company: Settings; totals: Totals }) {
  if (doc.pkg?.maintenance) return <MaintenancePdf doc={doc} company={c} totals={t} />
  if (doc.pkg) return <PackagePdf doc={doc} company={c} totals={t} />
  if (doc.plain && doc.kind === 'invoice') return <PlainBillPdf doc={doc} company={c} totals={t} />
  const inv = doc.kind === 'invoice'
  const pct = (n: number) => `${Number(n.toFixed(2))}%`
  const contact = `Phone: ${c.phone}    Email: ${c.email}`
  return (
    <Document title={`${inv ? 'Tax Invoice' : 'Quotation'} ${doc.number ?? ''}`}>
      <Page size="A4" style={S.page}>
        <View style={{ alignItems: 'center', marginBottom: 4 }}><LogoPdf size={56} /></View>
        <Text style={[S.c, S.b, { fontSize: 20 }]}>{inv ? 'TAX INVOICE' : 'QUOTATION'}</Text>
        <Text style={[S.c, S.b, { fontSize: 17 }]}>{c.businessName}</Text>
        <Text style={S.c}>{c.address}</Text>
        <Text style={S.c}>{contact}</Text>
        <Text style={S.c}>GSTIN: {c.gstin}</Text>
        <View style={{ borderBottomWidth: 0.7, marginVertical: 10 }} />

        {([[inv ? 'Invoice No.:' : 'Quotation No.:', doc.number ?? ''], [inv ? 'Invoice Date:' : 'Date:', doc.date.split('-').reverse().join('-')],
          ...(doc.validUntil ? [['Valid Until:', doc.validUntil.split('-').reverse().join('-')]] : []),
          ['Place of Supply:', doc.placeOfSupply]] as string[][]).map(([k, v]) => (
          <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={S.b}>{k}</Text><Text>{v}</Text>
          </View>
        ))}

        <View style={{ flexDirection: 'row', marginTop: 10, marginBottom: 10 }}>
          <View style={{ width: '50%', paddingRight: 8 }}>
            <Text style={S.b}>Bill To:</Text><Text>{doc.billTo.name}</Text><Text>{doc.billTo.address}</Text>
            {doc.billTo.gstin ? <Text>GSTIN: {doc.billTo.gstin}</Text> : null}
          </View>
          <View style={{ width: '50%' }}>
            <Text style={S.b}>Ship To:</Text><Text>{doc.shipTo.name}</Text><Text>{doc.shipTo.address}</Text>
          </View>
        </View>

        {doc.subject ? <Text style={[S.b, { marginBottom: 8 }]}>SUB:- {up(doc.subject)}</Text> : null}
        <View style={[S.row, S.b, { borderTopWidth: 0.7 }]} wrap={false}>
          <Text style={[{ width: W.sr, padding: 3, textAlign: 'center' }]}>Sr. No</Text>
          <Text style={[S.cell, { width: W.desc }]}>Description of Goods</Text>
          <Text style={[S.cell, { width: W.hsn, textAlign: 'center' }]}>HSN/SAC</Text>
          <Text style={[S.cell, { width: W.qty, textAlign: 'center' }]}>Qty</Text>
          <Text style={[S.cell, { width: W.amt, textAlign: 'right' }]}>Amount (INR)</Text>
        </View>

        {t.groups.map((g, gi) => (
          <View key={gi}>
            {g.lines.map((l) => (
              <View key={l.serial} style={S.row} wrap={false}>
                <Text style={{ width: W.sr, padding: 3, textAlign: 'center' }}>{l.serial}</Text>
                <Text style={[S.cell, { width: W.desc }]}>{l.description}</Text>
                <Text style={[S.cell, { width: W.hsn, textAlign: 'center' }]}>{l.hsn}</Text>
                <Text style={[S.cell, { width: W.qty, textAlign: 'center' }]}>{fmtQty(l.qty)}</Text>
                <Text style={[S.cell, { width: W.amt, textAlign: 'right' }]}>{fmtPaise(l.amount)}</Text>
              </View>
            ))}
            {t.supply === 'intra' ? (
              <>
                <SumRow label={`CGST @ ${pct(g.gstRate / 2)}`} value={fmtPaise(g.cgst)} />
                <SumRow label={`SGST @ ${pct(g.gstRate / 2)}`} value={fmtPaise(g.sgst)} />
              </>
            ) : (
              <SumRow label={`IGST @ ${pct(g.gstRate)}`} value={fmtPaise(g.igst)} />
            )}
            <SumRow bold label={`SUB TOTAL ${gi + 1}`} value={fmtPaise(g.subtotal)} />
          </View>
        ))}
        <SumRow bold label="Total" value={fmtPaise(t.total)} />
        <SumRow label="Round Off" value={fmtPaise(t.roundOff)} />
        <SumRow bold label="Grand Total (INR)" value={fmtPaise(t.grandTotal)} />

        <Text style={{ marginTop: 10 }}><Text style={S.b}>Amount Chargeable (in words): </Text>{t.words}.</Text>
        {inv && c.declaration ? <Text style={{ marginTop: 10 }}><Text style={S.b}>Declaration: </Text>{c.declaration}</Text> : null}
        {!inv && c.quotationTerms ? <Text style={{ marginTop: 10 }}><Text style={S.b}>Terms: </Text>{c.quotationTerms}</Text> : null}
        {doc.notes ? <Text style={{ marginTop: 10 }}><Text style={S.b}>Notes: </Text>{doc.notes}</Text> : null}

        <View wrap={false} style={{ marginTop: 12 }}>
          <Text style={S.b}>Bank Details:</Text>
          <Text>Bank Name: {c.bankName}</Text><Text>A/C: {c.bankAccount}</Text><Text>IFSC: {c.ifsc}</Text>
          {c.bankBranch ? <Text>Branch: {c.bankBranch}</Text> : null}
        </View>
        {doc.digitalSign ? <Text style={{ marginTop: 24 }}>{signNote(inv ? 'invoice' : 'quotation')}</Text> : (
          <View wrap={false} style={{ marginTop: 24, alignItems: 'flex-end' }}>
            <Text style={S.b}>Authorised Signatory</Text>
            <View style={{ width: 150, borderBottomWidth: 0.7, marginTop: 30 }} />
          </View>
        )}

        <View fixed style={{ position: 'absolute', bottom: 24, left: 42, right: 42, flexDirection: 'row', justifyContent: 'space-between', fontSize: 9 }}>
          <Text>For queries: {c.phone} | {c.email}</Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  )
}
