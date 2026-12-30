import { describe, expect, it } from 'vitest'
import { formatMad, formatOfferCount } from './format'

describe('formatMad', () => {
  it('converts integer centimes to MAD without floating point errors', () => {
    expect(formatMad(999_000)).toBe('9,990 MAD')
    expect(formatMad(999_050)).toBe('9,990.50 MAD')
    expect(formatMad(810_000)).toBe('8,100 MAD')
    expect(formatMad(5)).toBe('0.05 MAD')
    expect(formatMad(0)).toBe('0 MAD')
    expect(formatMad(123_456_789)).toBe('1,234,567.89 MAD')
  })

  it('supports negative values and omitting the currency label', () => {
    expect(formatMad(-150)).toBe('-1.50 MAD')
    expect(formatMad(999_050, { includeCurrency: false })).toBe('9,990.50')
  })

  it('rejects non-integer or non-finite centimes', () => {
    expect(() => formatMad(9_990.5)).toThrow(RangeError)
    expect(() => formatMad(Number.NaN)).toThrow(RangeError)
    expect(() => formatMad(Number.POSITIVE_INFINITY)).toThrow(RangeError)
  })
})

describe('formatOfferCount', () => {
  it('uses singular and plural labels', () => {
    expect(formatOfferCount(0)).toBe('0 offers')
    expect(formatOfferCount(1)).toBe('1 offer')
    expect(formatOfferCount(3)).toBe('3 offers')
  })

  it('rejects invalid counts', () => {
    expect(() => formatOfferCount(-1)).toThrow(RangeError)
    expect(() => formatOfferCount(1.5)).toThrow(RangeError)
  })
})
