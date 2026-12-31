import type { Condition, SearchQuery, SearchResponse } from '../types/api'

interface CachedSearch {
  data: SearchResponse
  savedAt: number
}

export interface CachedSearchHit {
  data: SearchResponse
  /** Condition the response was actually fetched with (may be "all"). */
  condition: Condition
}

const CACHE_TTL_MS = 2 * 60 * 1000
const MAX_CACHED_SEARCHES = 8
const cache = new Map<string, CachedSearch>()

function cacheKey(query: SearchQuery): string {
  return `${query.q}\u0000${query.category}\u0000${query.condition}`
}

/**
 * Reuse a very recent search response (for example when returning from a
 * product detail page) so the same query does not write duplicate search rows.
 */
export function getCachedSearch(query: SearchQuery): CachedSearchHit | null {
  const now = Date.now()
  const candidates =
    query.condition === 'all'
      ? [query]
      : [query, { ...query, condition: 'all' as const }]

  for (const candidate of candidates) {
    const key = cacheKey(candidate)
    const hit = cache.get(key)
    if (!hit) {
      continue
    }
    if (now - hit.savedAt > CACHE_TTL_MS) {
      cache.delete(key)
      continue
    }
    return { data: hit.data, condition: candidate.condition }
  }

  return null
}

export function setCachedSearch(query: SearchQuery, data: SearchResponse): void {
  const key = cacheKey(query)
  cache.delete(key)
  cache.set(key, { data, savedAt: Date.now() })

  while (cache.size > MAX_CACHED_SEARCHES) {
    const oldestKey = cache.keys().next().value
    if (oldestKey === undefined) {
      break
    }
    cache.delete(oldestKey)
  }
}

export function clearSearchCache(): void {
  cache.clear()
}
