import type { Totals } from './totals'

export type Settings = {
  businessName: string
  address: string
  phone: string
  email: string
  gstin: string
  /** Line printed under the header of a rate quotation. */
  tagline: string
  state: string
  bankName: string
  bankAccount: string
  ifsc: string
  bankBranch: string
  declaration: string
  quotationTerms: string
  invoicePrefix: string
  quotationPrefix: string
}

export type Customer = {
  id: string
  name: string
  address: string
  state: string
  phone: string
  email: string
  gstin: string
}

export type Product = {
  id: string
  name: string
  hsn: string
  unit: string
  price: number
  gstRate: number
}

export type Line = {
  id: string
  description: string
  hsn: string
  unit: string
  qty: number
  rate: number
  gstRate: number
}

export type Party = { name: string; address: string; gstin: string }

export type KitRow = { id: string; item: string; qty: string; panels: string; total: string; make: string }
export type AccRow = { id: string; item: string; make: string; amount: string }

export type MaintenanceRow = { id: string; item: string; remarks: string }
export type MaintenanceConfig = { rows: MaintenanceRow[]; signatory: string }

export type HeaterConfig = { lpd: number; make: string; qty: number }

/** Letter-style "rate quotation": equipment tables and one lump sum inclusive of GST. */
export type Package = {
  /** System configuration; the tables below are generated from it (see applyConfig) and stay editable. */
  kw: number
  panelWatt: number
  panelMake: string
  dcr: boolean
  panelCount: number
  inverterMake: string
  cableMake: string
  subject: string
  reference: string
  intro: string
  kit: KitRow[]
  capacityNote: string
  accessories: AccRow[]
  paymentTerms: string
  /** Present only on solar water heater quotations; the solar panel fields above are then unused. */
  heater?: HeaterConfig
  /** Present only on maintenance quotations: a particulars/remarks table instead of the equipment tables. */
  maintenance?: MaintenanceConfig
  /** Lump-sum price inclusive of all GST, in rupees. */
  total: number
  /** Rupees taken off `total`; the customer pays total - discount. Absent on quotations without a discount. */
  discount?: number
  /** GST % used to split the lump sum when it becomes a tax invoice. */
  gstRate: number
}

/** Which line of the solar business a document belongs to. Documents saved before sections existed count as 'panel'. */
export type Section = 'panel' | 'heater' | 'service'

export type ServiceKind = 'Cleaning' | 'Repair' | 'AMC visit' | 'Inspection' | 'Other'

/** A servicing visit for a customer's solar panel or water heater system. */
export type ServiceVisit = {
  id: string
  customerId: string
  system: 'panel' | 'heater'
  kind: ServiceKind
  /** Scheduled or actual visit date, YYYY-MM-DD. */
  date: string
  status: 'scheduled' | 'done'
  /** Rupees charged, if any. */
  charge: number
  /** When marking done: date of the next visit to schedule automatically. */
  nextDue: string
  notes: string
  createdAt: string
}

export type DocKind = 'quotation' | 'invoice'
export type DocStatus =
  | 'draft'
  | 'sent'
  | 'accepted'
  | 'rejected'
  | 'converted'
  | 'issued'
  | 'cancelled'

export type Payment = { id: string; date: string; amount: number; mode: string; note: string }

export type Doc = {
  id: string
  kind: DocKind
  number: string | null
  date: string // YYYY-MM-DD
  validUntil: string
  status: DocStatus
  customerId: string | null
  billTo: Party
  shipTo: Party
  placeOfSupply: string
  lines: Line[]
  /** Manual final amount. null = automatic round to nearest rupee. */
  finalAmount: number | null
  notes: string
  section?: Section
  /** Prints a "digitally signed" note in place of the space for a signature. Absent means signed by hand. */
  digitalSign?: boolean
  /** Plain bill: items and a total only, no GST lines (invoices). */
  plain?: boolean
  /** Printed as "SUB:-" under the customer. */
  subject?: string
  /** Present only on rate quotations. */
  pkg?: Package
  /** Payments received (invoices). Rupees. */
  payments?: Payment[]
  quotationId?: string
  invoiceId?: string
  /** Frozen copies, written when an invoice is issued. */
  totals?: Totals
  company?: Settings
  createdAt: string
  updatedAt: string
}
