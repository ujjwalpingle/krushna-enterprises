import { describe, expect, it } from 'vitest'
import { calculate, lineAmountPaise } from './gst'
import { amountInWords, integerToWords } from './numberToWords'
import { paiseToString } from './decimal'

// Reference: sample invoice INV-2025-002 (per-unit rates reproduce the printed amounts).
const SAMPLE = [
  { description: 'Redren 540W Mono DCR Solar Module', hsnSac: '85414300', qty: 6, rate: '17500.00', gstRate: 12 },
  { description: 'Cathode Power Solar Inverter', hsnSac: '85044090', qty: 1, rate: '24500.00', gstRate: 12 },
  { description: 'ACDB & DCDB', hsnSac: '85381090', qty: 2, rate: '1950.00', gstRate: 18 },
  { description: 'Solar Net Meter / Gen Meter', hsnSac: '90283010', qty: 2, rate: '2250.00', gstRate: 18 },
  { description: 'Cu 6 SQ mm Copper Cable', hsnSac: '85446020', qty: 120, rate: '49.166667', gstRate: 18 },
  { description: 'Cu Flex 2.5 SQ mm Cable', hsnSac: '85446020', qty: 250, rate: '20.764', gstRate: 18 },
  { description: 'DC Cable', hsnSac: '85446090', qty: 100, rate: '32.38', gstRate: 18 },
  { description: 'Solar Structure', hsnSac: '73089090', qty: 140, rate: '124.092857', gstRate: 18 },
]

describe('line amounts', () => {
  it('matches the sample invoice amounts', () => {
    expect(paiseToString(lineAmountPaise(6, '17500.00'))).toBe('105000.00')
    expect(paiseToString(lineAmountPaise(120, '49.166667'))).toBe('5900.00')
    expect(paiseToString(lineAmountPaise(250, '20.764'))).toBe('5191.00')
    expect(paiseToString(lineAmountPaise(140, '124.092857'))).toBe('17373.00')
  })
  it('rounds half up to the paisa', () => {
    expect(paiseToString(lineAmountPaise(3, '100.005'))).toBe('300.02')
  })
  it('supports fractional quantities', () => {
    expect(paiseToString(lineAmountPaise('2.5', '10.10'))).toBe('25.25')
  })
})

describe('sample invoice, with the sample final amount of 192000', () => {
  const r = calculate(SAMPLE, { finalAmount: 192000 })
  it('has two GST groups in order of appearance', () => {
    expect(r.groups.map((g) => g.gstRateBp)).toEqual([1200, 1800])
  })
  it('group 1 = 12%', () => {
    const g = r.groups[0]
    expect(paiseToString(g.taxablePaise)).toBe('129500.00')
    expect(paiseToString(g.gstPaise)).toBe('15540.00')
    expect(paiseToString(g.subtotalPaise)).toBe('145040.00')
  })
  it('group 2 = 18%', () => {
    const g = r.groups[1]
    expect(paiseToString(g.taxablePaise)).toBe('40102.00')
    expect(paiseToString(g.gstPaise)).toBe('7218.36')
    expect(paiseToString(g.subtotalPaise)).toBe('47320.36')
  })
  it('total, round-off and grand total', () => {
    expect(paiseToString(r.totalPaise)).toBe('192360.36')
    expect(paiseToString(r.roundOffPaise)).toBe('-360.36')
    expect(paiseToString(r.grandTotalPaise)).toBe('192000.00')
  })
  it('amount in words is correct (the sample PDF says Ninety, which is wrong)', () => {
    expect(r.words).toBe('One Lakh Ninety-Two Thousand Only.')
  })
})

describe('rounding and tax type', () => {
  it('defaults to nearest rupee when no final amount is given', () => {
    const r = calculate(SAMPLE)
    expect(paiseToString(r.grandTotalPaise)).toBe('192360.00')
    expect(paiseToString(r.roundOffPaise)).toBe('-0.36')
  })
  it('rounds .50 up', () => {
    const r = calculate([{ description: 'x', qty: 1, rate: '100.50', gstRate: 0 }])
    expect(paiseToString(r.grandTotalPaise)).toBe('101.00')
  })
  it('intra-state splits GST into CGST + SGST', () => {
    const g = calculate(SAMPLE).groups[1]
    expect(paiseToString(g.cgstPaise)).toBe('3609.18')
    expect(paiseToString(g.sgstPaise)).toBe('3609.18')
    expect(g.igstPaise).toBe(0n)
  })
  it('odd paisa of GST goes to SGST so CGST + SGST always equals GST', () => {
    const g = calculate([{ description: 'x', qty: 1, rate: '0.05', gstRate: 18 }]).groups[0]
    expect(g.cgstPaise + g.sgstPaise).toBe(g.gstPaise)
  })
  it('inter-state uses IGST only', () => {
    const g = calculate(SAMPLE, { supply: 'inter' }).groups[1]
    expect(paiseToString(g.igstPaise)).toBe('7218.36')
    expect(g.cgstPaise + g.sgstPaise).toBe(0n)
  })
  it('empty invoice is zero', () => {
    const r = calculate([])
    expect(r.grandTotalPaise).toBe(0n)
    expect(r.words).toBe('Zero Only.')
  })
  it('rejects invalid input', () => {
    expect(() => calculate([{ description: 'x', qty: 'abc', rate: 1, gstRate: 18 }])).toThrow()
    expect(() => calculate([], { finalAmount: -5 })).toThrow()
  })
})

describe('amount in words (Indian system)', () => {
  it('lakh, crore and thousand', () => {
    expect(integerToWords(192000n)).toBe('One Lakh Ninety-Two Thousand')
    expect(integerToWords(10000000n)).toBe('One Crore')
    expect(integerToWords(100000n)).toBe('One Lakh')
    expect(integerToWords(12345678n)).toBe('One Crore Twenty-Three Lakh Forty-Five Thousand Six Hundred Seventy-Eight')
    expect(integerToWords(123n)).toBe('One Hundred Twenty-Three')
  })
  it('paise are kept', () => {
    expect(amountInWords(20050n)).toBe('Two Hundred and Fifty Paise Only.')
    expect(amountInWords(50n)).toBe('Fifty Paise Only.')
    expect(amountInWords(0n)).toBe('Zero Only.')
  })
})
