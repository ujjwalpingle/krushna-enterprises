import type { Doc, Section } from './types'

export const SECTIONS: [Section, string][] = [
  ['panel', 'Solar Panel'],
  ['heater', 'Solar Water Heater'],
  ['service', 'Servicing'],
]

export const sectionLabel = (s: Section): string => SECTIONS.find(([k]) => k === s)?.[1] ?? 'Solar Panel'
export const sectionOf = (d: Pick<Doc, 'section'>): Section => d.section ?? 'panel'

/** Plain bills carry no GST: every line is taxed at 0%. */
export function withPlain<T extends Pick<Doc, 'plain' | 'lines'>>(d: T): T {
  return d.plain ? { ...d, lines: d.lines.map((l) => ({ ...l, gstRate: 0 })) } : d
}
