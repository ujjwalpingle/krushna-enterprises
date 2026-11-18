import { expect, it } from 'vitest'
import { paidPaise, payState } from './payments'
import type { Doc } from './types'

const d = (over: Partial<Doc>): Doc => ({ id: 'x', kind: 'invoice', number: null, date: '2026-01-01', validUntil: '', status: 'issued', customerId: null,
  billTo: { name: '', address: '', gstin: '' }, shipTo: { name: '', address: '', gstin: '' }, placeOfSupply: '', lines: [], finalAmount: null, notes: '',
  createdAt: '', updatedAt: '2026-01-01T00:00:00Z', ...over })

it('tracks the 40% advance then the balance', () => {
  const total = 96500000 // Rs 9,65,000 in paise
  const pay = (amount: number) => ({ id: String(amount), date: '', amount, mode: 'UPI', note: '' })
  expect(payState(d({}), total)).toBe('due')
  const adv = d({ payments: [pay(386000)] })
  expect(paidPaise(adv)).toBe(38600000)
  expect(payState(adv, total)).toBe('partial')
  expect(payState(d({ payments: [pay(386000), pay(579000)] }), total)).toBe('paid')
})
