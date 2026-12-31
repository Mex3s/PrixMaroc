import { describe, expect, it } from 'vitest'
import type { ProductGroup, SearchResponse } from '../types/api'
import {
  availableShopsFromResponse,
  compareGroups,
  countActiveFilters,
  parseMadPrice,
  parseSortOrder,
  toMadInputValue,
  type ComparisonFilters,
} from './searchFilters'

const groups: ProductGroup[] = [
  {
    model: 'iPhone 17',
    variant: '256 GB',
    condition: 'new',
    key: 'iPhone 17|256 GB|new',
    offers: [
      { shop: 'Rif', title: 'IPHONE17 256GB', centimes: 999_000, url: null },
      { shop: 'Atlas', title: 'Apple iPhone 17 256 Go', centimes: 1_049_000, url: null },
      { shop: 'Souss', title: 'Apple iPhone 17 256 GB', centimes: 1_070_000, url: null },
    ],
  },
  {
    model: 'iPhone 17',
    variant: '256 GB',
    condition: 'used',
    key: 'iPhone 17|256 GB|used',
    offers: [
      { shop: 'Rif', title: 'iPhone 17 256 Go', centimes: 810_000, url: null },
      { shop: 'Atlas', title: 'iPhone 17 256GB', centimes: 860_000, url: null },
    ],
  },
  {
    model: 'iPhone 17',
    variant: '512 GB',
    condition: 'new',
    key: 'iPhone 17|512 GB|new',
    offers: [
      { shop: 'Souss', title: 'iPhone 17 512GB', centimes: 1_170_000, url: null },
      { shop: 'Atlas', title: 'iPhone 17 512 GB', centimes: 1_199_000, url: null },
    ],
  },
]

const baseFilters: ComparisonFilters = {
  condition: 'all',
  minPriceCentimes: null,
  maxPriceCentimes: null,
  shops: [],
  sort: 'lowest',
}

describe('price parsing helpers', () => {
  it('parses MAD amounts into integer centimes', () => {
    expect(parseMadPrice('9990')).toBe(999_000)
    expect(parseMadPrice(' 9,990.50 ')).toBe(999_050)
    expect(parseMadPrice('9990.5')).toBe(999_050)
    expect(parseMadPrice('0')).toBe(0)
  })

  it('rejects blank and malformed prices', () => {
    expect(parseMadPrice('')).toBeNull()
    expect(parseMadPrice(null)).toBeNull()
    expect(parseMadPrice('abc')).toBeNull()
    expect(parseMadPrice('9.999')).toBeNull()
    expect(parseMadPrice('-5')).toBeNull()
  })

  it('formats centimes back for the price inputs', () => {
    expect(toMadInputValue(999_000)).toBe('9990')
    expect(toMadInputValue(null)).toBe('')
  })

  it('normalises sort values', () => {
    expect(parseSortOrder('highest')).toBe('highest')
    expect(parseSortOrder('lowest')).toBe('lowest')
    expect(parseSortOrder(null)).toBe('lowest')
    expect(parseSortOrder('weird')).toBe('lowest')
  })
})

describe('compareGroups', () => {
  it('keeps storage variants and conditions separated, sorted by starting price', () => {
    const result = compareGroups(groups, baseFilters)

    expect(result.map((group) => group.key)).toEqual([
      'iPhone 17|256 GB|used',
      'iPhone 17|256 GB|new',
      'iPhone 17|512 GB|new',
    ])
    expect(result.map((group) => group.startingPriceCentimes)).toEqual([
      810_000, 999_000, 1_170_000,
    ])
  })

  it('filters by condition without merging groups', () => {
    const result = compareGroups(groups, { ...baseFilters, condition: 'new' })

    expect(result).toHaveLength(2)
    expect(result.every((group) => group.condition === 'new')).toBe(true)
  })

  it('filters offers by price range and recalculates starting price', () => {
    const result = compareGroups(groups, {
      ...baseFilters,
      maxPriceCentimes: 1_000_000,
    })

    expect(result.map((group) => group.key)).toEqual([
      'iPhone 17|256 GB|used',
      'iPhone 17|256 GB|new',
    ])
    expect(result[1]!.offers.map((offer) => offer.shop)).toEqual(['Rif'])
    expect(result[1]!.startingPriceCentimes).toBe(999_000)
  })

  it('filters by shop and drops groups with no matching offer', () => {
    const result = compareGroups(groups, {
      ...baseFilters,
      shops: ['Rif', 'Atlas'],
      minPriceCentimes: 850_000,
    })

    expect(result.map((group) => group.key)).toEqual([
      'iPhone 17|256 GB|used',
      'iPhone 17|256 GB|new',
      'iPhone 17|512 GB|new',
    ])
    const new256 = result.find((group) => group.key === 'iPhone 17|256 GB|new')!
    expect(new256.offers.map((offer) => offer.shop)).toEqual(['Rif', 'Atlas'])
    const used = result.find((group) => group.key === 'iPhone 17|256 GB|used')!
    expect(used.offers.map((offer) => offer.shop)).toEqual(['Atlas'])
  })

  it('marks every tied lowest offer and calculates differences from the cheapest', () => {
    const tied: ProductGroup[] = [
      {
        model: 'Galaxy S25',
        variant: '128 GB',
        condition: 'new',
        key: 'Galaxy S25|128 GB|new',
        offers: [
          { shop: 'Rif', title: 'Galaxy S25', centimes: 730_000, url: null },
          { shop: 'Atlas', title: 'Galaxy S25', centimes: 730_000, url: null },
          { shop: 'Souss', title: 'Galaxy S25', centimes: 759_000, url: null },
        ],
      },
    ]

    const [group] = compareGroups(tied, baseFilters)
    expect(group!.offers.map((offer) => offer.isLowest)).toEqual([true, true, false])
    expect(group!.offers.map((offer) => offer.differenceCentimes)).toEqual([0, 0, 29_000])
  })

  it('sorts groups from highest to lowest starting price', () => {
    const result = compareGroups(groups, { ...baseFilters, sort: 'highest' })

    expect(result.map((group) => group.startingPriceCentimes)).toEqual([
      1_170_000, 999_000, 810_000,
    ])
  })

  it('does not mutate the input offers or groups', () => {
    const snapshot = JSON.stringify(groups)
    compareGroups(groups, { ...baseFilters, sort: 'highest' })

    expect(JSON.stringify(groups)).toBe(snapshot)
    expect(groups[0]!.offers.map((offer) => offer.shop)).toEqual(['Rif', 'Atlas', 'Souss'])
  })
})

describe('filter metadata helpers', () => {
  it('lists unique shops in alphabetical order', () => {
    const response: SearchResponse = {
      mode: 'demo',
      sources: [],
      groups,
      checked: '2026-12-31T11:00:41+00:00',
    }

    expect(availableShopsFromResponse(response)).toEqual(['Atlas', 'Rif', 'Souss'])
    expect(availableShopsFromResponse(null)).toEqual([])
  })

  it('counts active filters', () => {
    expect(countActiveFilters(baseFilters)).toBe(0)
    expect(
      countActiveFilters({
        condition: 'new',
        minPriceCentimes: 500_000,
        maxPriceCentimes: 1_500_000,
        shops: ['Atlas', 'Rif'],
        sort: 'highest',
      }),
    ).toBe(6)
  })
})
