import { calculate, type SupplyType } from './gst'
import type { Line } from './types'

export type { SupplyType }

/** JSON-safe view of a calculation. All money values are integer paise. */
export type TotalsLine = {
  serial: number
  description: string
  hsn: string
  unit: string
  qty: number
  amount: number
}

export type TotalsGroup = {
  gstRate: number // percent, e.g. 12
  lines: TotalsLine[]
  taxable: number
  cgst: number
  sgst: number
  igst: number
  gst: number
  subtotal: number
}

export type Totals = {
  supply: SupplyType
  groups: TotalsGroup[]
  total: number
  roundOff: number
  grandTotal: number
  words: string
  manual: boolean
}

const fin = (n: number) => (Number.isFinite(n) ? n : 0)

export function computeTotals(
  lines: Line[],
  supply: SupplyType,
  finalAmount: number | null,
): Totals {
  const input = lines.map((l) => ({
    description: l.description,
    hsnSac: l.hsn,
    unit: l.unit,
    qty: fin(l.qty).toFixed(4),
    rate: fin(l.rate).toFixed(6),
    gstRate: fin(l.gstRate).toString(),
  }))
  const manual = finalAmount !== null && Number.isFinite(finalAmount)
  const r = calculate(input, {
    supply,
    finalAmount: manual ? (finalAmount as number).toFixed(2) : undefined,
  })
  let serial = 1
  return {
    supply,
    manual,
    total: Number(r.totalPaise),
    roundOff: Number(r.roundOffPaise),
    grandTotal: Number(r.grandTotalPaise),
    words: r.words.replace(/\.$/, ''),
    groups: r.groups.map((g) => ({
      gstRate: g.gstRateBp / 100,
      taxable: Number(g.taxablePaise),
      cgst: Number(g.cgstPaise),
      sgst: Number(g.sgstPaise),
      igst: Number(g.igstPaise),
      gst: Number(g.gstPaise),
      subtotal: Number(g.subtotalPaise),
      lines: g.lines.map((l) => {
        const x = l as unknown as { unit: string; qty: string }
        return {
          serial: serial++,
          description: l.description,
          hsn: l.hsnSac ?? '',
          unit: x.unit,
          qty: Number(x.qty),
          amount: Number(l.amountPaise),
        }
      }),
    })),
  }
}

export function fmtPaise(p: number): string {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(p / 100)
}

export const fmtQty = (n: number): string => String(Number(n.toFixed(4)))

/** True when the sale is within the seller's own state (CGST + SGST), else IGST. */
export function isIntraState(placeOfSupply: string, companyState: string): boolean {
  const a = placeOfSupply.trim().toLowerCase()
  return a === '' || a === companyState.trim().toLowerCase()
}

/** Why an invoice cannot be issued yet, or '' if its amounts are complete. An issued invoice cannot be edited. */
export function issueBlocker(lines: { qty: number; rate: number }[], grandTotalPaise: number): string {
  const i = lines.findIndex((l) => !(l.qty > 0 && l.rate > 0))
  if (i >= 0) return `Line ${i + 1} has no quantity or price. Fill it in or remove it before issuing.`
  return grandTotalPaise > 0 ? '' : 'The invoice total must be more than ₹0.'
}
