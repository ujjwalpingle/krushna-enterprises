import type { Doc, Line } from './types'
import { DEFAULT_SETTINGS } from './defaults'
import { allocateNumber, customersRepo, docsRepo, productsRepo, newId } from './storage'

/** Loads the customer, products and quotation from the sample invoice so it can be reproduced. */
export async function loadSampleData(): Promise<void> {
  const cust = {
    id: newId(),
    name: 'Purushottam Rajaram Sonawane',
    address: 'RNOS Sarvadnya RH, S.No. 243, Plot No. 37-38, Ras-Meri Link Road, Nashik - 422003',
    state: 'Maharashtra', phone: '', email: '', gstin: '',
  }
  await customersRepo.save(cust)

  const rows: [string, string, number, number, number][] = [
    // name, hsn, qty, rate, gst
    ['Redren 540W Mono DCR Solar Module', '85414300', 6, 17500, 12],
    ['Cathode Power Solar Inverter', '85044090', 1, 24500, 12],
    ['ACDB & DCDB', '85381090', 2, 1950, 18],
    ['Solar Net Meter / Gen Meter', '90283010', 2, 2250, 18],
    ['Cu 6 SQ mm Copper Cable', '85446020', 120, 49.166667, 18],
    ['Cu Flex 2.5 SQ mm Cable', '85446020', 250, 20.764, 18],
    ['DC Cable', '85446090', 100, 32.38, 18],
    ['Solar Structure', '73089090', 140, 124.092857, 18],
  ]
  const lines: Line[] = []
  for (const [name, hsn, qty, rate, gstRate] of rows) {
    await productsRepo.save({ id: newId(), name, hsn, unit: 'Nos', price: rate, gstRate })
    lines.push({ id: newId(), description: name, hsn, unit: 'Nos', qty, rate, gstRate })
  }

  const date = '2025-10-18'
  const party = { name: cust.name, address: cust.address, gstin: '' }
  const now = new Date().toISOString()
  const doc: Doc = {
    id: newId(), kind: 'quotation', number: await allocateNumber(DEFAULT_SETTINGS.quotationPrefix, date),
    date, validUntil: '', status: 'accepted', customerId: cust.id,
    billTo: party, shipTo: party, placeOfSupply: 'Maharashtra', lines,
    finalAmount: 192000, notes: '', createdAt: now, updatedAt: now,
  }
  await docsRepo.save(doc)
}
