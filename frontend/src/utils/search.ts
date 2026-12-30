import {
  CATEGORIES,
  CONDITIONS,
  type Category,
  type Condition,
  type SearchQuery,
} from '../types/api'

export const MAX_QUERY_LENGTH = 90

/**
 * Mirror the backend's minimum search contract before calling the API:
 * non-blank, at most 90 characters and containing a Latin letter or digit.
 */
export function validateSearchQuery(raw: string): string | null {
  const value = raw.trim()

  if (!value) {
    return 'Enter a product name or model.'
  }

  if (value.length > MAX_QUERY_LENGTH) {
    return `Keep your search under ${MAX_QUERY_LENGTH} characters.`
  }

  const comparable = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

  if (!/[a-z0-9]/.test(comparable)) {
    return 'Enter a model name or number (for example, iPhone 17).'
  }

  return null
}

export function buildSearchUrl(query: SearchQuery): string {
  const params = new URLSearchParams({
    q: query.q.trim(),
    category: query.category,
    condition: query.condition,
  })

  return `/search?${params.toString()}`
}

/**
 * Category-only URL used by primary navigation until Phase 4 adds the
 * results view. The backend itself always requires a non-empty `q`.
 */
export function buildCategoryUrl(category: Category, condition: Condition = 'all'): string {
  const params = new URLSearchParams({ category, condition })
  return `/search?${params.toString()}`
}

export function isCategory(value: string | null): value is Category {
  return value !== null && (CATEGORIES as readonly string[]).includes(value)
}

export function isCondition(value: string | null): value is Condition {
  return value !== null && (CONDITIONS as readonly string[]).includes(value)
}
