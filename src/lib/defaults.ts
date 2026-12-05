import type { Doc, DocKind, HeaterConfig, Package, Settings } from './types'

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat',
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh',
  'Uttarakhand', 'West Bengal', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Chandigarh',
  'Puducherry', 'Dadra and Nagar Haveli and Daman and Diu', 'Lakshadweep',
  'Andaman and Nicobar Islands',
]

// Values taken from the existing sample invoice. Editable in Settings.
export const DEFAULT_SETTINGS: Settings = {
  businessName: 'Krushna Enterprises',
  address: 'GANESH NAGAR, MAHALE GARDEN, MAKHMALABAD, NASHIK - 422003',
  phone: '+91-9922815952',
  email: 'vanitapingle1234@gmail.com',
  gstin: '27BXRPP6689M1Z3',
  tagline: 'Dealer of stabilizers and solar home lights, deals in rooftop solar projects and all type of solar enquiries',
  state: 'Maharashtra',
  bankName: 'Bank Of India',
  bankAccount: '080810110000150',
  ifsc: 'BKID0000808',
  bankBranch: '',
  declaration:
    'We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.',
  quotationTerms: '',
  invoicePrefix: 'INV',
  quotationPrefix: 'QT',
}

export const today = (): string => new Date().toLocaleDateString('en-CA')

export function newDoc(kind: DocKind, s: Settings): Doc {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    kind,
    number: null,
    date: today(),
    validUntil: '',
    status: 'draft',
    customerId: null,
    billTo: { name: '', address: '', gstin: '' },
    shipTo: { name: '', address: '', gstin: '' },
    placeOfSupply: s.state,
    lines: [],
    finalAmount: null,
    notes: '',
    createdAt: now,
    updatedAt: now,
  }
}

export const DEFAULT_INTRO =
  'With reference to your requirement for the proposed solar project, we are pleased to submit our rate quotation for your kind consideration. We have been working in the solar field for the past 20 years and have gained extensive knowledge and experience in solar projects. Our team of technically qualified and experienced professionals will undertake the proposed work, and we assure you of quality materials, professional workmanship and reliable service in accordance with the project requirements and applicable standards.'

// Dropdown choices. Add a brand here to make it appear in the quotation form.
export const PANEL_MAKES = ['Waaree', 'Tata', 'Redren', 'Adani']
export const INVERTER_MAKES = ['SOLARYAAN', 'POLYCAB']
export const CABLE_MAKES = ['POLYCAB']
// 440 W to 700 W in steps of 5, plus the 612 W model.
export const PANEL_WATTS = [...Array.from({ length: 53 }, (_, i) => 440 + i * 5), 612].sort((a, b) => a - b)

const trimNum = (n: number) => String(Number(n.toFixed(2)))
const dash = (v: string | number) => (v ? String(v) : '–')

/** Panels needed to reach at least `kw` with panels of `watt` W (e.g. 20 kW / 600 W -> 34). */
export const panelsFor = (kw: number, watt: number): number => (kw > 0 && watt > 0 ? Math.ceil((kw * 1000) / watt - 1e-9) : 0)

/** Regenerates the equipment tables, capacity line and subject from the configuration fields. */
export function applyConfig(p: Package): Package {
  const kit = p.kw > 0 ? trimNum(p.kw) : '–'
  const dc = p.panelCount > 0 && p.panelWatt > 0 ? trimNum((p.panelCount * p.panelWatt) / 1000) : '–'
  const type = p.dcr ? 'DCR' : 'Non-DCR'
  const watt = p.panelWatt > 0 ? `${p.panelWatt}W` : '–'
  const accessories = p.accessories.map((r) =>
    r.id === 'acc-panels' ? { ...r, item: `${dash(p.panelCount)} Nos. ${type} ${watt} solar panels`, make: dash(p.panelMake) }
    : r.id === 'acc-inv' ? { ...r, item: `1 No. ${kit} KW inverter`, make: dash(p.inverterMake) }
    : r.id === 'acc-wiring' ? { ...r, make: dash(p.cableMake) } : r)
  return {
    ...p,
    subject: `Submission of rate quotation for ${kit} kW solar system`,
    kit: [
      { id: 'kit-panels', item: `${kit} KW Solar Kit (${type} Panel ${watt})`, qty: '1', panels: dash(p.panelCount), total: `${dc} KW`, make: dash(p.panelMake) },
      { id: 'kit-inv', item: `${kit} KW Inverter`, qty: '1', panels: '–', total: `${kit} KW`, make: dash(p.inverterMake) },
    ],
    capacityNote: `Total solar panel & inverter capacity: ${kit} KW\nMSCB Sanction Load: ${kit} KW`,
    accessories,
  }
}

/**
 * Applies a configuration change while keeping hand edits to the predefined text:
 * a field is rewritten only when the change alters what the template would put there.
 */
export function reconfigure(p: Package, patch: Partial<Package>): Package {
  const generate = (x: Package) => (x.heater ? applyHeaterConfig(x, x.heater) : applyConfig(x))
  const next = { ...p, ...patch }
  const before = generate(p)
  const after = generate(next)
  const keep = <T>(current: T, a: T, b: T): T => (a === b ? current : b)
  const rows = <R extends { id: string }>(current: R[], a: R[], b: R[]): R[] => current.map((row) => {
    const x = a.find((r) => r.id === row.id)
    const y = b.find((r) => r.id === row.id)
    if (!x || !y) return row
    return Object.fromEntries(Object.entries(row).map(([k, v]) => [k, keep<unknown>(v, x[k as keyof R], y[k as keyof R])])) as R
  })
  return {
    ...next,
    subject: keep(p.subject, before.subject, after.subject),
    capacityNote: keep(p.capacityNote, before.capacityNote, after.capacityNote),
    kit: rows(p.kit, before.kit, after.kit),
    accessories: rows(p.accessories, before.accessories, after.accessories),
  }
}

/** What the customer pays on a rate quotation: the GST-inclusive price less any discount. */
export const netTotal = (p: Package): number => Number((p.total - (p.discount ?? 0)).toFixed(2))

export function newPackage(): Package {
  const id = () => crypto.randomUUID()
  return applyConfig({
    kw: 0, panelWatt: 0, panelMake: '', dcr: false, panelCount: 0, inverterMake: '', cableMake: '',
    subject: '',
    reference: '',
    intro: DEFAULT_INTRO,
    kit: [],
    capacityNote: '',
    accessories: [
      { id: 'acc-panels', item: '', make: '', amount: 'Included' },
      { id: 'acc-inv', item: '', make: '', amount: 'Included' },
      { id: 'acc-wiring', item: 'Wiring', make: '', amount: 'Included' },
      { id: id(), item: 'ACDB & DCDB – set', make: '–', amount: 'Included' },
      { id: id(), item: 'Lightning Arrester (L.A)', make: '–', amount: 'Included' },
      { id: id(), item: 'Earthing rod with bag', make: '–', amount: 'Included' },
      { id: id(), item: 'Fabrication structure', make: 'Custom', amount: 'As required' },
      { id: id(), item: 'Installation and labor charges', make: '–', amount: 'As per standards' },
    ],
    paymentTerms: '40% to be paid in advance for material and equipment delivery, and 60% after completion of the project.',
    total: 0,
    gstRate: 12,
  })
}

/** The standard 8 kW rate quotation, fully pre-loaded. Only the price, reference and the dropdowns need touching. */
export function defaultPackage(): Package {
  return applyConfig({
    ...newPackage(), kw: 8, panelWatt: 610, dcr: true, panelCount: panelsFor(8, 610),
    panelMake: PANEL_MAKES[0], inverterMake: INVERTER_MAKES[0], cableMake: CABLE_MAKES[0],
  })
}

export const HEATER_LPD = [100, 150, 200, 250, 300, 400, 500, 600, 700, 750, 800, 900, 1000]

export const HEATER_INTRO = DEFAULT_INTRO
  .replace('proposed solar project', 'proposed solar water heater')
  .replace('experience in solar projects', 'experience in solar systems')

/** Water heater counterpart of applyConfig: regenerates the tables, capacity line and subject. */
export function applyHeaterConfig(p: Package, heater: HeaterConfig): Package {
  const { lpd, make, qty } = heater
  const each = lpd > 0 ? `${lpd} LPD` : '–'
  const total = lpd > 0 && qty > 0 ? `${lpd * qty} LPD` : '–'
  return {
    ...p,
    heater,
    subject: `Submission of rate quotation for ${each} solar water heater`,
    kit: [{ id: 'kit-heater', item: `${each} Solar Water Heater`, qty: dash(qty), panels: '', total, make: dash(make) }],
    capacityNote: `Total solar water heater capacity: ${total}`,
    accessories: p.accessories.map((r) =>
      r.id === 'acc-heater' ? { ...r, item: `${dash(qty)} No. ${each} solar water heater`, make: dash(make) } : r),
  }
}

export function heaterPackage(): Package {
  const id = () => crypto.randomUUID()
  return applyHeaterConfig({
    ...newPackage(),
    intro: HEATER_INTRO,
    accessories: [
      { id: 'acc-heater', item: '', make: '', amount: 'Included' },
      { id: id(), item: 'Mounting stand', make: '–', amount: 'Included' },
      { id: id(), item: 'Pipes and fittings', make: '–', amount: 'As required' },
      { id: id(), item: 'Installation and labor charges', make: '–', amount: 'As per standards' },
    ],
    gstRate: 5,
  }, { lpd: 0, make: '', qty: 1 })
}

/** Repair and maintenance quotation. Subject, introduction and table rows are edited per job. */
export function maintenancePackage(): Package {
  const row = (item: string, remarks = 'Included') => ({ id: crypto.randomUUID(), item, remarks })
  return {
    ...newPackage(),
    subject: 'Submission of rate quotation for repair and maintenance of existing solar system',
    intro: 'I am submitting herewith a rate quotation for repairing of solar system at your premises, for your kind information and sanction.',
    kit: [], capacityNote: '', accessories: [], paymentTerms: '',
    maintenance: {
      rows: [
        row('Panel Shifting'), row('New Fabrication'), row('New Wiring'), row('Maintenance'),
        row('Labor Charges for Panel Shifting, Fabrication, Wiring and Installation', 'As Per Standards'),
      ],
      signatory: 'Vanita Pingle',
    },
    gstRate: 18,
  }
}
