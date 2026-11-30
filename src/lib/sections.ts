import type { Doc, Section } from './types'

export const SECTIONS: [Section, string][] = [
  ['panel', 'Solar Panel'],
  ['heater', 'Solar Water Heater'],
  ['service', 'Maintenance'],
]

/** Starting subject and item line for each section; also the single priced line behind a letter-style quotation. */
export const SECTION_STARTERS: Record<Section, { subject: string; description: string; hsn: string; unit: string; gstRate: number }> = {
  panel: { subject: 'Bill for solar power system', description: 'Solar power system – supply, installation & commissioning', hsn: '8541', unit: 'Nos', gstRate: 12 },
  heater: { subject: 'Bill for solar water heater', description: 'Solar water heater – supply, installation & commissioning', hsn: '8419', unit: 'Nos', gstRate: 5 },
  service: { subject: 'Bill for repair and maintenance of solar system', description: 'Repair and maintenance of solar system', hsn: '9987', unit: 'Job', gstRate: 18 },
}

export const sectionLabel = (s: Section): string => SECTIONS.find(([k]) => k === s)?.[1] ?? 'Solar Panel'
export const sectionOf = (d: Pick<Doc, 'section'>): Section => d.section ?? 'panel'

/** Plain bills carry no GST: every line is taxed at 0%. */
export function withPlain<T extends Pick<Doc, 'plain' | 'lines'>>(d: T): T {
  return d.plain ? { ...d, lines: d.lines.map((l) => ({ ...l, gstRate: 0 })) } : d
}
