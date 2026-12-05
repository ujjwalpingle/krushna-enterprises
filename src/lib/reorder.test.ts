import { describe, expect, it } from 'vitest'
import { applyConfig, defaultPackage } from './defaults'
import { moveItem } from './reorder'

describe('moveItem', () => {
  it('moves a row up or down', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a'])
    expect(moveItem(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b'])
  })

  it('ignores moves past either end', () => {
    const rows = ['a', 'b']
    expect(moveItem(rows, 0, -1)).toBe(rows)
    expect(moveItem(rows, 1, 2)).toBe(rows)
  })

  it('keeps auto-filled quotation rows working after reordering', () => {
    const p = defaultPackage()
    const moved = { ...p, accessories: moveItem(p.accessories, 0, 3) }
    const next = applyConfig({ ...moved, panelMake: 'Tata' })
    expect(next.accessories.map((r) => r.id)).toEqual(moved.accessories.map((r) => r.id))
    expect(next.accessories[3]).toMatchObject({ id: 'acc-panels', make: 'Tata' })
  })
})
