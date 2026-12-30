import { describe, expect, it } from 'vitest'
import {
  MAX_QUERY_LENGTH,
  buildCategoryUrl,
  buildSearchUrl,
  isCategory,
  isCondition,
  validateSearchQuery,
} from './search'

describe('validateSearchQuery', () => {
  it('rejects blank input', () => {
    expect(validateSearchQuery('')).toBe('Enter a product name or model.')
    expect(validateSearchQuery('    ')).toBe('Enter a product name or model.')
  })

  it('accepts supported model names and numbers', () => {
    expect(validateSearchQuery('iPhone 17')).toBeNull()
    expect(validateSearchQuery('  Galaxy S25  ')).toBeNull()
    expect(validateSearchQuery('55DU7000')).toBeNull()
    expect(validateSearchQuery('e')).toBeNull()
  })

  it('mirrors the backend requirement for a Latin letter or digit', () => {
    expect(validateSearchQuery('---')).toBe(
      'Enter a model name or number (for example, iPhone 17).',
    )
    expect(validateSearchQuery('آيفون')).toBe(
      'Enter a model name or number (for example, iPhone 17).',
    )
  })

  it('rejects queries longer than the backend limit', () => {
    expect(MAX_QUERY_LENGTH).toBe(90)
    expect(validateSearchQuery('a'.repeat(90))).toBeNull()
    expect(validateSearchQuery('a'.repeat(91))).toBe('Keep your search under 90 characters.')
  })
})

describe('search URL builders', () => {
  it('builds the documented /search contract and trims the query', () => {
    expect(buildSearchUrl({ q: '  iPhone 17  ', category: 'phone', condition: 'all' })).toBe(
      '/search?q=iPhone+17&category=phone&condition=all',
    )
  })

  it('builds category-only URLs for primary navigation', () => {
    expect(buildCategoryUrl('TV')).toBe('/search?category=TV&condition=all')
    expect(buildCategoryUrl('laptop', 'used')).toBe('/search?category=laptop&condition=used')
  })

  it('validates category and condition URL values', () => {
    expect(isCategory('phone')).toBe(true)
    expect(isCategory('TV')).toBe(true)
    expect(isCategory('tablet')).toBe(false)
    expect(isCategory(null)).toBe(false)
    expect(isCondition('all')).toBe(true)
    expect(isCondition('used')).toBe(true)
    expect(isCondition('damaged')).toBe(false)
  })
})
