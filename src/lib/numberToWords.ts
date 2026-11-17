const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen',
  'Eighteen', 'Nineteen',
]
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

function below100(n: number): string {
  if (n < 20) return ONES[n]
  const t = TENS[Math.floor(n / 10)]
  const o = ONES[n % 10]
  return o ? `${t}-${o}` : t
}

function below1000(n: number): string {
  const h = Math.floor(n / 100)
  const r = n % 100
  const parts: string[] = []
  if (h) parts.push(`${ONES[h]} Hundred`)
  if (r) parts.push(below100(r))
  return parts.join(' ')
}

/** Whole number in the Indian system (thousand, lakh, crore). */
export function integerToWords(n: bigint): string {
  if (n < 0n) throw new Error('Negative amounts are not supported')
  if (n === 0n) return 'Zero'
  let rest = n
  const parts: string[] = []
  const crore = rest / 10_000_000n
  rest %= 10_000_000n
  const lakh = rest / 100_000n
  rest %= 100_000n
  const thousand = rest / 1000n
  rest %= 1000n
  // Crores can themselves exceed 99, so recurse for that part.
  if (crore > 0n) parts.push(`${integerToWords(crore)} Crore`)
  if (lakh > 0n) parts.push(`${below100(Number(lakh))} Lakh`)
  if (thousand > 0n) parts.push(`${below100(Number(thousand))} Thousand`)
  if (rest > 0n) parts.push(below1000(Number(rest)))
  return parts.join(' ')
}

/** Amount in paise -> "One Lakh Ninety-Two Thousand Only." / "... and Fifty Paise Only." */
export function amountInWords(paise: bigint): string {
  if (paise < 0n) throw new Error('Negative amounts are not supported')
  const rupees = paise / 100n
  const ps = Number(paise % 100n)
  if (paise === 0n) return 'Zero Only.'
  const parts: string[] = []
  if (rupees > 0n) parts.push(integerToWords(rupees))
  if (ps > 0) parts.push(`${rupees > 0n ? 'and ' : ''}${below100(ps)} Paise`)
  return `${parts.join(' ')} Only.`
}
