/// <reference types="node" />
import { describe, expect, it } from 'vitest'
import { getPriceHistory, getProductDetail, searchProducts } from './api'

const runLive = process.env.RUN_LIVE_API_TESTS === '1'

describe.skipIf(!runLive)('live FastAPI integration', () => {
  it('searches and reads recorded history through the configured API base URL', async () => {
    const result = await searchProducts({
      q: 'iPhone 17',
      category: 'phone',
      condition: 'new',
    })

    expect(['demo', 'approved']).toContain(result.mode)
    expect(result.sources.length).toBeGreaterThan(0)
    expect(result.sources.every((source) => source.name.length > 0)).toBe(true)
    expect(new Date(result.checked).toString()).not.toBe('Invalid Date')

    const group = result.groups.find((item) => item.variant === '256 GB')
    expect(group).toBeDefined()

    const history = await getPriceHistory(group!.key)
    expect(history.length).toBeGreaterThan(0)
    for (const observation of history) {
      expect(observation).toEqual({
        shop: expect.any(String),
        centimes: expect.any(Number),
        observed_at: expect.any(String),
      })
      expect(Number.isInteger(observation.centimes)).toBe(true)
    }

    const detail = await getProductDetail(group!.key, { category: 'phone' })
    expect(detail.key).toBe(group!.key)
    expect(detail.model).toBe(group!.model)
    expect(detail.variant).toBe(group!.variant)
    expect(detail.condition).toBe(group!.condition)
    expect(detail.mode).toBe(result.mode)
    expect(detail.offers.length).toBeGreaterThan(0)
    expect(detail.offers.map((offer) => offer.centimes).sort((a, b) => a - b)).toEqual(
      group!.offers.map((offer) => offer.centimes).sort((a, b) => a - b),
    )
    expect(new Date(detail.checked).toString()).not.toBe('Invalid Date')
  })

  it('surfaces FastAPI validation details as ApiError', async () => {
    await expect(
      searchProducts({ q: '---', category: 'phone', condition: 'all' }),
    ).rejects.toMatchObject({
      name: 'ApiError',
      status: 422,
      detail: 'Enter a model name or number.',
    })
  })
})
