import { expect, it } from 'vitest'
import { applyConfig, applyHeaterConfig, defaultPackage, heaterPackage, newPackage, panelsFor } from './defaults'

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
