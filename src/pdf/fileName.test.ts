import { expect, it } from 'vitest'
import { pdfFileName } from './download'
import { DEFAULT_SETTINGS } from '../lib/defaults'
import type { Doc } from '../lib/types'

const doc = (kind: Doc['kind'], name: string) => ({ kind, billTo: { name, address: '', gstin: '' } }) as Doc

it('names the file after the business, document type and customer', () => {
  expect(pdfFileName(doc('quotation', 'Range Forest Officer'), DEFAULT_SETTINGS)).toBe('Krushna Enterprises Quotation - Range Forest Officer.pdf')
  expect(pdfFileName(doc('invoice', 'Gaytri Yogesh Kadbhane'), DEFAULT_SETTINGS)).toBe('Krushna Enterprises Invoice - Gaytri Yogesh Kadbhane.pdf')
})

it('names plain bills "Bill"', () => {
  expect(pdfFileName({ ...doc('invoice', 'Forest Office'), plain: true } as Doc, DEFAULT_SETTINGS)).toBe('Krushna Enterprises Bill - Forest Office.pdf')
})

it('removes characters that are not allowed in file names', () => {
  expect(pdfFileName(doc('quotation', 'A/B: "Traders" <Nashik>'), DEFAULT_SETTINGS)).toBe('Krushna Enterprises Quotation - A B Traders Nashik.pdf')
})
