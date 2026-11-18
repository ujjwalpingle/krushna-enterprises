import { expect, it } from 'vitest'
import { completeVisit, daysUntil, visitState } from './services'
import type { ServiceVisit } from './types'

const v = (over: Partial<ServiceVisit> = {}): ServiceVisit => ({ id: 'a', customerId: 'c', system: 'panel', kind: 'Cleaning', date: '2026-12-01', status: 'scheduled',
  charge: 500, nextDue: '', notes: 'x', createdAt: '', ...over })

it('flags overdue, soon and later visits', () => {
  expect(daysUntil('2026-12-01', '2026-11-18')).toBe(13)
  expect(visitState(v({ date: '2026-11-10' }), '2026-11-18')).toBe('overdue')
  expect(visitState(v({ date: '2026-11-25' }), '2026-11-18')).toBe('soon')
  expect(visitState(v({ date: '2026-12-25' }), '2026-11-18')).toBe('later')
  expect(visitState(v({ status: 'done' }), '2026-11-18')).toBe('done')
})

it('schedules the next visit when one is completed', () => {
  const [done, next] = completeVisit(v({ nextDue: '2027-05-01' }), () => 'b', 'now')
  expect(done.status).toBe('done')
  expect(next).toMatchObject({ id: 'b', status: 'scheduled', date: '2027-05-01', charge: 0, notes: '' })
  expect(completeVisit(v(), () => 'b', 'now')).toHaveLength(1)
})
