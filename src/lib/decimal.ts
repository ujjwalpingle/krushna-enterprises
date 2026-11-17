/**
 * Exact decimal helpers. Money is stored as integer paise (bigint) and never as
 * floating point, so GST and totals cannot drift by a paisa.
 */

/** Divide n by d, rounding half away from zero (standard commercial rounding). */
export function divRound(n: bigint, d: bigint): bigint {
  if (d === 0n) throw new Error('Division by zero')
  const neg = n < 0n !== d < 0n
  const an = n < 0n ? -n : n
  const ad = d < 0n ? -d : d
  const q = (an * 2n + ad) / (ad * 2n)
  return neg ? -q : q
}

/** Parse a decimal string like "49.166667" into an integer scaled by 10^scale. */
export function toScaled(input: string | number, scale: number): bigint {
  const s = String(input).trim()
  if (!/^-?\d+(\.\d+)?$/.test(s)) throw new Error(`Invalid number: "${s}"`)
  const neg = s.startsWith('-')
  const [whole, frac = ''] = (neg ? s.slice(1) : s).split('.')
  const padded = frac.padEnd(scale, '0')
  let v = BigInt(whole + padded.slice(0, scale))
  // Round half up if more fractional digits were supplied than the scale keeps.
  if (frac.length > scale && Number(frac[scale]) >= 5) v += 1n
  return neg ? -v : v
}

/** Parse rupees ("105000.50") into paise. */
export const rupeesToPaise = (input: string | number): bigint => toScaled(input, 2)

/** Format paise as a plain decimal string with two places, e.g. 19236036n -> "192360.36". */
export function paiseToString(paise: bigint): string {
  const neg = paise < 0n
  const a = neg ? -paise : paise
  const s = `${a / 100n}.${(a % 100n).toString().padStart(2, '0')}`
  return neg ? `-${s}` : s
}
