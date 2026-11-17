/** Indian financial year label for a YYYY-MM-DD date, e.g. 2025-10-18 -> "2025-26". */
export function financialYear(dateISO: string): string {
  const [y, m] = dateISO.split('-').map(Number)
  const start = m >= 4 ? y : y - 1
  return `${start}-${String(start + 1).slice(2)}`
}

export function formatNumber(prefix: string, dateISO: string, seq: number): string {
  return `${prefix}-${financialYear(dateISO)}-${String(seq).padStart(3, '0')}`
}
