import type { ServiceVisit } from './types'

const DAY = 86_400_000
const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`)

/** Whole days from `today` (YYYY-MM-DD) to `iso`; negative when past. */
export const daysUntil = (iso: string, today: string): number => Math.round((utc(iso) - utc(today)) / DAY)

export type VisitState = 'done' | 'overdue' | 'soon' | 'later'

/** A scheduled visit is overdue once its date has passed and "soon" within the next 7 days. */
export function visitState(v: ServiceVisit, today: string): VisitState {
  if (v.status === 'done') return 'done'
  const d = daysUntil(v.date, today)
  return d < 0 ? 'overdue' : d <= 7 ? 'soon' : 'later'
}

/** Marks a visit done and, when a next date was given, schedules the follow-up visit. */
export function completeVisit(v: ServiceVisit, newId: () => string, nowIso: string): ServiceVisit[] {
  const done: ServiceVisit = { ...v, status: 'done', nextDue: '' }
  if (!v.nextDue) return [done]
  return [done, { ...v, id: newId(), status: 'scheduled', date: v.nextDue, nextDue: '', charge: 0, notes: '', createdAt: nowIso }]
}
