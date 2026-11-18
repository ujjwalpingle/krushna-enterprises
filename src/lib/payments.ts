import type { Doc } from './types'

export const paidPaise = (d: Doc): number => Math.round((d.payments ?? []).reduce((s, p) => s + p.amount, 0) * 100)

export type PayState = 'paid' | 'partial' | 'due'
export function payState(d: Doc, totalPaise: number): PayState {
  const paid = paidPaise(d)
  if (paid <= 0) return 'due'
  return paid >= totalPaise ? 'paid' : 'partial'
}
