import { describe, expect, it } from 'vitest'
import {
  buildSavedSearchUrl,
  createSavedProduct,
  createSavedSearch,
  formatSavedDate,
  makeSavedProductId,
  parseSavedProduct,
  parseSavedSearch,
  savedWriteFailureMessage,
} from './saved'

const savedAt = '2026-12-31T12:45:00.000Z'

const productInput = {
  category: 'phone' as const,
  key: 'iPhone 17|256 GB|new',
  model: 'iPhone 17',
  variant: '256 GB',
  condition: 'new' as const,
  lastPriceCentimes: 999_000,
  lastPriceObservedAt: '2026-12-31T11:00:41+00:00',
}

const searchInput = {
  q: 'iPhone 17',
  category: 'phone' as const,
  condition: 'new' as const,
  minPriceCentimes: 900_000,
  maxPriceCentimes: 1_100_000,
  shops: ['Rif', 'Atlas', 'Rif'],
  sort: 'highest' as const,
}

describe('saved product helpers', () => {
  it('builds a stable id from category, model, variant and condition', () => {
    expect(makeSavedProductId('phone', 'iPhone 17|256 GB|new')).toBe(
      'phone:iPhone 17|256 GB|new',
    )
    expect(makeSavedProductId('laptop', 'iPhone 17|256 GB|new')).not.toBe(
      makeSavedProductId('phone', 'iPhone 17|256 GB|new'),
    )
  })

  it('creates and parses a valid product snapshot', () => {
    const product = createSavedProduct(productInput, savedAt)
    expect(product).toEqual({
      id: 'phone:iPhone 17|256 GB|new',
      category: 'phone',
      key: 'iPhone 17|256 GB|new',
      model: 'iPhone 17',
      variant: '256 GB',
      condition: 'new',
      savedAt,
      lastPriceCentimes: 999_000,
      lastPriceObservedAt: '2026-12-31T11:00:41+00:00',
    })
    expect(parseSavedProduct(product)).toEqual(product)
    expect(parseSavedProduct(product ? { ...product, id: 'wrong' } : null)).toBeNull()
  })

  it('rejects mismatched identity, bad prices and missing timestamps', () => {
    expect(
      createSavedProduct({ ...productInput, key: 'iPhone 17|512 GB|new' }, savedAt),
    ).toBeNull()
    expect(
      createSavedProduct({ ...productInput, condition: 'used' }, savedAt),
    ).toBeNull()
    expect(
      createSavedProduct({ ...productInput, lastPriceCentimes: -1 }, savedAt),
    ).toBeNull()
    expect(
      createSavedProduct({ ...productInput, lastPriceObservedAt: null }, savedAt),
    ).toBeNull()
    expect(
      createSavedProduct(
        { ...productInput, lastPriceCentimes: null, lastPriceObservedAt: null },
        'not-a-date',
      ),
    ).toBeNull()
  })
})

describe('saved search helpers', () => {
  it('builds a canonical URL preserving query and every active filter', () => {
    expect(buildSavedSearchUrl(searchInput)).toBe(
      '/search?q=iPhone+17&category=phone&condition=new&min=9000&max=11000&shop=Atlas&shop=Rif&sort=highest',
    )
    expect(
      buildSavedSearchUrl({
        ...searchInput,
        minPriceCentimes: null,
        maxPriceCentimes: null,
        shops: [],
        sort: 'lowest',
      }),
    ).toBe('/search?q=iPhone+17&category=phone&condition=new')
  })

  it('creates and parses a valid saved search with sorted unique shops', () => {
    const search = createSavedSearch(searchInput, savedAt)
    expect(search).toEqual({
      id: '/search?q=iPhone+17&category=phone&condition=new&min=9000&max=11000&shop=Atlas&shop=Rif&sort=highest',
      q: 'iPhone 17',
      category: 'phone',
      condition: 'new',
      minPriceCentimes: 900_000,
      maxPriceCentimes: 1_100_000,
      shops: ['Atlas', 'Rif'],
      sort: 'highest',
      savedAt,
    })
    expect(parseSavedSearch(search)).toEqual(search)
    expect(parseSavedSearch(search ? { ...search, id: '/search?q=other' } : null)).toBeNull()
  })

  it('rejects invalid queries, filters and malformed timestamps', () => {
    expect(createSavedSearch({ ...searchInput, q: '---' }, savedAt)).toBeNull()
    expect(
      createSavedSearch({ ...searchInput, minPriceCentimes: -10 }, savedAt),
    ).toBeNull()
    expect(createSavedSearch({ ...searchInput, shops: ['  '] }, savedAt)).toBeNull()
    expect(createSavedSearch(searchInput, 'bad-date')).toBeNull()
    expect(parseSavedSearch({ ...searchInput, id: 'wrong' })).toBeNull()
  })
})

describe('saved date and failure messages', () => {
  it('formats saved timestamps in UTC and returns readable failure messages', () => {
    expect(formatSavedDate(savedAt)).toBe('31 Dec 2026, 12:45 UTC')
    expect(formatSavedDate('not-a-date')).toBe('not-a-date')
    expect(savedWriteFailureMessage('quota')).toMatch(/storage is full/i)
    expect(savedWriteFailureMessage('unavailable')).toMatch(/unavailable/i)
    expect(savedWriteFailureMessage('invalid')).toMatch(/could not be saved/i)
    expect(savedWriteFailureMessage(undefined)).toMatch(/could not be saved/i)
  })
})
