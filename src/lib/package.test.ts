import { describe, expect, it } from 'vitest'
import { applyConfig, applyHeaterConfig, defaultPackage, netTotal, heaterPackage, newPackage, panelsFor, reconfigure } from './defaults'

const cfg = { kw: 20, panelWatt: 600, panelMake: 'Waaree', panelCount: panelsFor(20, 600), inverterMake: 'SOLARYAAN', cableMake: 'POLYCAB' }

it('starts empty', () => {
  const p = newPackage()
  expect([p.kw, p.panelWatt, p.panelCount, p.panelMake, p.inverterMake, p.cableMake, p.total]).toEqual([0, 0, 0, '', '', '', 0])
})

it('reproduces the 20 kW sheet: 34 x 600W = 20.4 KW', () => {
  expect(panelsFor(20, 600)).toBe(34)
  const p = applyConfig({ ...newPackage(), ...cfg })
  expect(p.kit[0].panels).toBe('34')
  expect(p.kit[0].total).toBe('20.4 KW')
  expect(p.capacityNote).toContain('20 KW')
  expect(p.accessories.find((r) => r.item === 'Wiring')?.make).toBe('POLYCAB')
})

it('changes with kW, panel make and watt', () => {
  const p = applyConfig({ ...newPackage(), ...cfg, kw: 10, panelWatt: 540, panelMake: 'Tata', panelCount: panelsFor(10, 540), dcr: true })
  expect(p.kit[0].panels).toBe('19')
  expect(p.kit[0].total).toBe('10.26 KW')
  expect(p.kit[0].make).toBe('Tata')
  expect(p.kit[0].item).toContain('DCR Panel 540W')
  expect(p.subject).toContain('10 kW')
  expect(p.accessories[0].item).toBe('19 Nos. DCR 540W solar panels')
})

it('builds the water heater template from its details', () => {
  const base = heaterPackage()
  const p = applyHeaterConfig(base, { ...base.heater!, lpd: 200, make: 'Test Make', qty: 2 })
  expect(p.subject).toContain('200 LPD solar water heater')
  expect(p.kit).toHaveLength(1)
  expect(p.kit[0].total).toBe('400 LPD')
  expect(p.accessories[0].item).toBe('2 No. 200 LPD solar water heater')
  expect(p.accessories[0].make).toBe('Test Make')
  expect(p.intro).not.toContain('solar project')
})

it('preloads the 8 kW solar panel quotation and keeps added lines when the setup changes', () => {
  const p = defaultPackage()
  expect([p.kw, p.panelCount, p.total]).toEqual([8, 14, 0])
  expect(p.accessories[0].item).toBe('14 Nos. DCR 610W solar panels')
  expect(p.accessories[1].item).toBe('1 No. 8 KW inverter')
  const added = { id: 'x', item: 'Net meter', make: '', amount: 'Included' }
  const next = applyConfig({ ...p, accessories: [...p.accessories, added], inverterMake: 'POLYCAB' })
  expect(next.accessories.at(-1)).toEqual(added)
})

describe('editing predefined text', () => {
  it('keeps hand edits when an unrelated dropdown changes, and rewrites dependent text', () => {
    const p = defaultPackage()
    const edited = {
      ...p, subject: 'My subject',
      accessories: p.accessories.map((r) => (r.id === 'acc-panels' ? { ...r, item: 'My panels' } : r)),
    }
    const inverter = reconfigure(edited, { inverterMake: 'POLYCAB' })
    expect(inverter.subject).toBe('My subject')
    expect(inverter.accessories[0].item).toBe('My panels')
    expect(inverter.accessories[1].make).toBe('POLYCAB')
    expect(inverter.kit[1].make).toBe('POLYCAB')

    const watt = reconfigure(edited, { panelWatt: 612 })
    expect(watt.accessories[0].item).toContain('612W')
    expect(watt.subject).toBe('My subject')
  })

  it('does the same for water heaters and leaves removed rows removed', () => {
    const p = heaterPackage()
    const edited = { ...p, capacityNote: 'My note', accessories: p.accessories.slice(1) }
    const next = reconfigure(edited, { heater: { ...p.heater!, make: 'Racold' } })
    expect(next.capacityNote).toBe('My note')
    expect(next.accessories).toHaveLength(p.accessories.length - 1)
    expect(next.kit[0].make).toBe('Racold')
  })
})

it('shows the sanction load for the selected kW', () => {
  const p = defaultPackage()
  expect(p.capacityNote).toContain('MSEB Sanction Load: 8 KW')
  expect(reconfigure(p, { kw: 5 }).capacityNote).toContain('MSEB Sanction Load: 5 KW')
  expect(p.paymentTerms).toContain('60% after completion')
  expect(heaterPackage().capacityNote).not.toContain('Sanction')
})

it('takes the discount off the final total', () => {
  expect(netTotal({ ...defaultPackage(), total: 400000 })).toBe(400000)
  expect(netTotal({ ...defaultPackage(), total: 400000, discount: 15000 })).toBe(385000)
})
