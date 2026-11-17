import { divRound, toScaled } from './decimal'
import { amountInWords } from './numberToWords'

export type SupplyType = 'intra' | 'inter' // intra-state: CGST+SGST, inter-state: IGST

export interface LineInput {
  description: string
  hsnSac?: string
  qty: string | number // decimals allowed, e.g. "2.5"
  rate: string | number // rupees per unit, up to 6 decimals, e.g. "49.166667"
  gstRate: string | number // percent, e.g. "12" or "18"
}

export interface CalcLine extends LineInput {
  amountPaise: bigint // round(qty x rate, 2dp)
}

export interface TaxGroup {
  gstRateBp: number // percent x 100 (12% -> 1200)
  lines: CalcLine[]
  taxablePaise: bigint
  cgstPaise: bigint
  sgstPaise: bigint
  igstPaise: bigint
  gstPaise: bigint
  subtotalPaise: bigint // taxable + GST (the "SUB TOTAL n" row)
}

export interface CalcResult {
  groups: TaxGroup[]
  totalPaise: bigint // sum of group subtotals
  roundOffPaise: bigint // grandTotal - total
  grandTotalPaise: bigint
  words: string
}

export interface CalcOptions {
  supply?: SupplyType // default 'intra'
  /** Manual final amount in rupees; if omitted the total is rounded to the nearest rupee. */
  finalAmount?: string | number
}

const QTY_SCALE = 4
const RATE_SCALE = 6

export function lineAmountPaise(qty: string | number, rate: string | number): bigint {
  // (qty x 10^4) * (rate x 10^6) = amount x 10^10 -> paise needs 10^8 removed
  return divRound(toScaled(qty, QTY_SCALE) * toScaled(rate, RATE_SCALE), 10n ** 8n)
}

/**
 * Group lines by GST rate (in order of first appearance, matching the sample
 * invoice), add GST per group, then total and round off.
 */
export function calculate(lines: LineInput[], options: CalcOptions = {}): CalcResult {
  const supply = options.supply ?? 'intra'
  const byRate = new Map<number, CalcLine[]>()

  for (const l of lines) {
    const bp = Number(toScaled(l.gstRate, 2)) // 12 -> 1200
    if (bp < 0) throw new Error('GST rate cannot be negative')
    const cl: CalcLine = { ...l, amountPaise: lineAmountPaise(l.qty, l.rate) }
    const list = byRate.get(bp)
    if (list) list.push(cl)
    else byRate.set(bp, [cl])
  }

  const groups: TaxGroup[] = []
  let total = 0n
  for (const [bp, glines] of byRate) {
    const taxable = glines.reduce((s, l) => s + l.amountPaise, 0n)
    const gst = divRound(taxable * BigInt(bp), 10000n)
    let cgst = 0n
    let sgst = 0n
    let igst = 0n
    if (supply === 'intra') {
      cgst = gst / 2n
      sgst = gst - cgst
    } else {
      igst = gst
    }
    const subtotal = taxable + gst
    total += subtotal
    groups.push({
      gstRateBp: bp, lines: glines, taxablePaise: taxable,
      cgstPaise: cgst, sgstPaise: sgst, igstPaise: igst,
      gstPaise: gst, subtotalPaise: subtotal,
    })
  }

  const grand =
    options.finalAmount !== undefined && options.finalAmount !== ''
      ? toScaled(options.finalAmount, 2)
      : divRound(total, 100n) * 100n
  if (grand < 0n) throw new Error('Final amount cannot be negative')

  return {
    groups,
    totalPaise: total,
    roundOffPaise: grand - total,
    grandTotalPaise: grand,
    words: amountInWords(grand),
  }
}
