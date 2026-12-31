import { describe, expect, it } from 'vitest'
import type { HistoryObservation } from '../types/api'
import {
  buildPriceHistory,
  formatHistoryAxisLabel,
  formatObservationDate,
} from './priceHistory'

const firstCheck: HistoryObservation[] = [
  { shop: 'Rif', centimes: 999_000, observed_at: '2026-12-30T10:00:00+00:00' },
  { shop: 'Atlas', centimes: 1_049_000, observed_at: '2026-12-30T10:00:00+00:00' },
  { shop: 'Souss', centimes: 1_070_000, observed_at: '2026-12-30T10:00:00+00:00' },
]

const secondCheck: HistoryObservation[] = [
  { shop: 'Rif', centimes: 989_000, observed_at: '2026-12-31T11:00:41+00:00' },
  { shop: 'Atlas', centimes: 1_049_000, observed_at: '2026-12-31T11:00:41+00:00' },
]

describe('price history formatting', () => {
  it('formats observation dates in UTC', () => {
    expect(formatObservationDate('2026-12-31T11:00:41+00:00')).toContain('31 Dec 2026')
    expect(formatObservationDate('2026-12-31T11:00:41+00:00')).toContain('11:00 UTC')
    expect(formatHistoryAxisLabel('2026-12-31T11:00:41+00:00')).toContain('31 Dec')
    expect(formatObservationDate('not-a-date')).toBe('not-a-date')
  })
})

describe('buildPriceHistory', () => {
  it('returns an empty summary for no observations', () => {
    const summary = buildPriceHistory([])

    expect(summary.rows).toEqual([])
    expect(summary.series).toEqual([])
    expect(summary.shops).toEqual([])
    expect(summary.observationCount).toBe(0)
    expect(summary.checkCount).toBe(0)
    expect(summary.min).toBeNull()
    expect(summary.max).toBeNull()
    expect(summary.latest).toBeNull()
    expect(summary.isSingleCheck).toBe(true)
  })

  it('handles a single observation without inventing extra points', () => {
    const summary = buildPriceHistory([
      { shop: 'Rif', centimes: 999_000, observed_at: '2026-12-30T10:00:00+00:00' },
    ])

    expect(summary.rows).toHaveLength(1)
    expect(summary.rows[0]).toMatchObject({ shop_0: 999_000 })
    expect(summary.series).toHaveLength(1)
    expect(summary.min?.centimes).toBe(999_000)
    expect(summary.max?.centimes).toBe(999_000)
    expect(summary.latest?.lowest.centimes).toBe(999_000)
    expect(summary.isSingleCheck).toBe(true)
    expect(summary.observationCount).toBe(1)
    expect(summary.checkCount).toBe(1)
  })

  it('keeps missing shop checks as gaps and orders checks chronologically', () => {
    const summary = buildPriceHistory([...secondCheck, ...firstCheck])

    expect(summary.checkCount).toBe(2)
    expect(summary.observationCount).toBe(5)
    expect(summary.shops).toEqual(['Atlas', 'Rif', 'Souss'])
    expect(summary.rows[0]?.iso).toBe('2026-12-30T10:00:00+00:00')
    expect(summary.rows[1]?.iso).toBe('2026-12-31T11:00:41+00:00')
    // Souss is missing at the later check: null gap, not an interpolated value.
    expect(summary.rows[1]?.shop_2).toBeNull()
    expect(summary.rows[1]?.shop_0).toBe(1_049_000)
    expect(summary.rows[1]?.shop_1).toBe(989_000)
    expect(summary.isSingleCheck).toBe(false)
  })

  it('calculates historical min, max and the lowest latest check', () => {
    const summary = buildPriceHistory([...secondCheck, ...firstCheck])

    expect(summary.min).toMatchObject({ shop: 'Rif', centimes: 989_000 })
    expect(summary.max).toMatchObject({ shop: 'Souss', centimes: 1_070_000 })
    expect(summary.latest?.observedAt).toBe('2026-12-31T11:00:41+00:00')
    expect(summary.latest?.lowest).toMatchObject({ shop: 'Rif', centimes: 989_000 })
    expect(summary.latest?.tiedShops).toEqual(['Rif'])
    expect(summary.latest?.offers.map((offer) => offer.shop)).toEqual(['Rif', 'Atlas'])
  })

  it('reports tied shops at the latest check', () => {
    const summary = buildPriceHistory([
      { shop: 'Rif', centimes: 989_000, observed_at: '2026-12-31T11:00:41+00:00' },
      { shop: 'Atlas', centimes: 989_000, observed_at: '2026-12-31T11:00:41+00:00' },
      { shop: 'Souss', centimes: 1_010_000, observed_at: '2026-12-31T11:00:41+00:00' },
    ])

    expect(summary.latest?.tiedShops).toEqual(['Atlas', 'Rif'])
  })
})
