import { describe, expect, it } from 'vitest'
import type { ProductOffer } from '../types/api'
import {
  buildProductUrl,
  compareProductOffers,
  isApprovedOfferUrl,
  parseProductKey,
  returnPathFromState,
  safeReturnPath,
} from './product'

const offers: ProductOffer[] = [
  {
    shop: 'Souss',
    centimes: 1_070_000,
    observed_at: '2026-12-31T11:00:41+00:00',
    url: null,
  },
  {
    shop: 'Rif',
    centimes: 999_000,
    observed_at: '2026-12-31T11:00:41+00:00',
    url: null,
  },
  {
    shop: 'Atlas',
    centimes: 999_000,
    observed_at: '2026-12-31T11:00:41+00:00',
    url: null,
  },
]

describe('parseProductKey', () => {
  it('parses model, variant and condition', () => {
    expect(parseProductKey('iPhone 17|256 GB|new')).toEqual({
      model: 'iPhone 17',
      variant: '256 GB',
      condition: 'new',
    })
    expect(parseProductKey('ThinkPad T14 Gen 3|i5 / 16 GB / 512 GB|used')).toEqual({
      model: 'ThinkPad T14 Gen 3',
      variant: 'i5 / 16 GB / 512 GB',
      condition: 'used',
    })
  })

  it('rejects malformed keys', () => {
    expect(parseProductKey('iPhone 17|256 GB')).toBeNull()
    expect(parseProductKey('iPhone 17|256 GB|damaged')).toBeNull()
    expect(parseProductKey('|256 GB|new')).toBeNull()
    expect(parseProductKey('iPhone 17||new')).toBeNull()
    expect(parseProductKey('iPhone 17|256 GB|new|extra')).toBeNull()
  })
})

describe('buildProductUrl', () => {
  it('encodes the key and includes the category query parameter', () => {
    expect(buildProductUrl('iPhone 17|256 GB|new', 'phone')).toBe(
      '/product/iPhone%2017%7C256%20GB%7Cnew?category=phone',
    )
    expect(buildProductUrl('ThinkPad T14 Gen 3|i5 / 16 GB / 512 GB|used', 'laptop')).toBe(
      '/product/ThinkPad%20T14%20Gen%203%7Ci5%20%2F%2016%20GB%20%2F%20512%20GB%7Cused?category=laptop',
    )
  })

  it('omits category when not provided', () => {
    expect(buildProductUrl('Galaxy S25|128 GB|new')).toBe(
      '/product/Galaxy%20S25%7C128%20GB%7Cnew',
    )
  })
})

describe('return paths', () => {
  it('keeps internal search URLs and their query strings', () => {
    expect(safeReturnPath('/search?q=iPhone+17&shop=Rif&sort=highest')).toBe(
      '/search?q=iPhone+17&shop=Rif&sort=highest',
    )
    expect(safeReturnPath('/search')).toBe('/search')
  })

  it('rejects external or malformed return targets', () => {
    expect(safeReturnPath('https://example.org/search')).toBeNull()
    expect(safeReturnPath('//evil.example/search?q=x')).toBeNull()
    expect(safeReturnPath('/search//evil')).toBeNull()
    expect(safeReturnPath('/product/x')).toBeNull()
    expect(safeReturnPath(42)).toBeNull()
  })

  it('extracts a safe path from router state', () => {
    expect(
      returnPathFromState({ from: '/search?q=ThinkPad+T14&category=laptop&condition=used' }),
    ).toBe('/search?q=ThinkPad+T14&category=laptop&condition=used')
    expect(returnPathFromState({ from: 'https://example.org' })).toBeNull()
    expect(returnPathFromState(null)).toBeNull()
    expect(returnPathFromState({})).toBeNull()
  })
})

describe('isApprovedOfferUrl', () => {
  it('accepts only absolute HTTPS URLs without credentials', () => {
    expect(isApprovedOfferUrl('https://shop.example/item/1')).toBe(true)
    expect(isApprovedOfferUrl('http://shop.example/item/1')).toBe(false)
    expect(isApprovedOfferUrl('javascript:alert(1)')).toBe(false)
    expect(isApprovedOfferUrl('https://user:pass@shop.example/item')).toBe(false)
    expect(isApprovedOfferUrl('https://user@shop.example/item')).toBe(false)
    expect(isApprovedOfferUrl('not a url')).toBe(false)
    expect(isApprovedOfferUrl(null)).toBe(false)
    expect(isApprovedOfferUrl(undefined)).toBe(false)
  })
})

describe('compareProductOffers', () => {
  it('sorts offers and marks every tied lowest offer', () => {
    const snapshot = JSON.stringify(offers)
    const result = compareProductOffers(offers)

    expect(result.lowestPriceCentimes).toBe(999_000)
    expect(result.highestPriceCentimes).toBe(1_070_000)
    expect(result.spreadCentimes).toBe(71_000)
    expect(result.offers.map((offer) => offer.shop)).toEqual(['Atlas', 'Rif', 'Souss'])
    expect(result.offers.map((offer) => offer.isLowest)).toEqual([true, true, false])
    expect(result.offers.map((offer) => offer.differenceCentimes)).toEqual([0, 0, 71_000])
    expect(JSON.stringify(offers)).toBe(snapshot)
  })

  it('handles empty and single-offer lists', () => {
    expect(compareProductOffers([])).toEqual({
      offers: [],
      lowestPriceCentimes: null,
      highestPriceCentimes: null,
      spreadCentimes: 0,
    })
    expect(compareProductOffers([offers[1]!])).toMatchObject({
      lowestPriceCentimes: 999_000,
      highestPriceCentimes: 999_000,
      spreadCentimes: 0,
    })
  })
})
