import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { ProductComparisonCard } from '../components/search/ProductComparisonCard'
import { SearchFiltersPanel } from '../components/search/SearchFiltersPanel'
import { BookmarkButton } from '../components/saved/BookmarkButton'
import { Reveal } from '../components/ui/Reveal'
import { CATEGORY_META } from '../data/categories'
import { useBodyScrollLock } from '../hooks/useBodyScrollLock'
import { usePageTitle } from '../hooks/usePageTitle'
import { useSavedItems } from '../hooks/useSavedItems'
import { ApiError, searchProducts } from '../services/api'
import {
  isAbortError,
  subscribeInFlight,
  type SharedRequest,
} from '../services/inFlight'
import {
  addSavedSearch,
  removeSavedSearch,
} from '../services/savedStorage'
import type {
  Category,
  Condition,
  SearchQuery,
  SearchResponse,
} from '../types/api'
import type { SavedSearchInput, SavedWriteFailure } from '../types/saved'
import { formatOfferCount } from '../utils/format'
import {
  buildSavedSearchUrl,
} from '../utils/saved'
import { isCategory, isCondition, validateSearchQuery } from '../utils/search'
import { getCachedSearch, setCachedSearch } from '../utils/searchCache'
import {
  availableShopsFromResponse,
  compareGroups,
  countActiveFilters,
  parseMadPrice,
  parseSortOrder,
  type ComparisonFilters,
  type SortOrder,
} from '../utils/searchFilters'

type SearchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | {
      status: 'success'
      q: string
      category: Category
      condition: Condition
      data: SearchResponse
    }
  | {
      status: 'error'
      q: string
      category: Category
      condition: Condition
      error: Error
    }

const inFlightSearches = new Map<string, SharedRequest<SearchResponse>>()

function searchCacheKey(query: SearchQuery): string {
  return `${query.q}\u0000${query.category}\u0000${query.condition}`
}

function subscribeSearch(query: SearchQuery) {
  return subscribeInFlight(inFlightSearches, searchCacheKey(query), (signal) =>
    searchProducts(query, { signal }),
  )
}

function sanitizePriceInput(raw: string): string {
  return /^\d*(?:\.\d{0,2})?$/.test(raw.trim()) ? raw.trim() : ''
}

function formatCheckedAt(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return iso
  }
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

const selectClass =
  'h-10 w-full cursor-pointer rounded-[4px] border border-line bg-white px-3 text-sm font-medium text-ink outline-none transition-colors hover:border-ink/50 focus-visible:border-ink'

export default function SearchResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()

  const rawQuery = searchParams.get('q') ?? ''
  const q = rawQuery.trim()
  const hasQuery = q.length > 0
  const queryError = hasQuery ? validateSearchQuery(q) : null
  const rawCategory = searchParams.get('category')
  const category: Category | null =
    rawCategory === null ? 'phone' : isCategory(rawCategory) ? rawCategory : null
  const categoryError = category === null ? 'Choose a valid category first.' : null
  const rawCondition = searchParams.get('condition')
  const condition: Condition = isCondition(rawCondition) ? rawCondition : 'all'

  const minValue = sanitizePriceInput(searchParams.get('min') ?? '')
  const maxValue = sanitizePriceInput(searchParams.get('max') ?? '')
  const minPriceCentimes = parseMadPrice(minValue)
  const maxPriceCentimes = parseMadPrice(maxValue)
  const invalidPriceRange =
    minPriceCentimes !== null &&
    maxPriceCentimes !== null &&
    minPriceCentimes > maxPriceCentimes
  const sort = parseSortOrder(searchParams.get('sort'))
  const selectedShops = useMemo(
    () =>
      Array.from(new Set(searchParams.getAll('shop').map((shop) => shop.trim()).filter(Boolean))),
    [searchParams],
  )

  const canSearch = Boolean(hasQuery && !queryError && category && !categoryError)

  const [state, setState] = useState<SearchState>(() => {
    if (!canSearch || !category) {
      return { status: 'idle' }
    }
    const cached = getCachedSearch({ q, category, condition })
    if (cached) {
      return {
        status: 'success',
        q,
        category,
        condition: cached.condition,
        data: cached.data,
      }
    }
    return { status: 'idle' }
  })
  const [retryToken, setRetryToken] = useState(0)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const stateRef = useRef(state)
  const drawerRef = useRef<HTMLDivElement>(null)
  const filtersButtonRef = useRef<HTMLButtonElement>(null)

  usePageTitle(hasQuery ? `Search · ${q} · PrixMaroc` : 'Search · PrixMaroc')
  useBodyScrollLock(drawerOpen)

  useEffect(() => {
    stateRef.current = state
  }, [state])

  const updateParams = useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          mutate(next)
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  useEffect(() => {
    if (!canSearch || !category) {
      return
    }

    const current = stateRef.current
    if (
      current.status === 'success' &&
      current.q === q &&
      current.category === category &&
      (current.condition === 'all' || current.condition === condition)
    ) {
      return
    }

    // Query parameters can change without remounting the route.
    const cached = getCachedSearch({ q, category, condition })
    if (cached) {
      setState({ status: 'success', q, category, ...cached })
      return
    }

    let ignore = false
    const subscription = subscribeSearch({ q, category, condition })
    setState({ status: 'loading' })

    subscription.promise.then(
      (data) => {
        if (!ignore) {
          setCachedSearch({ q, category, condition }, data)
          setState({ status: 'success', q, category, condition, data })
        }
      },
      (caught: unknown) => {
        if (ignore || isAbortError(caught)) {
          return
        }
        const error =
          caught instanceof Error ? caught : new Error('Could not load the catalogues.')
        setState({ status: 'error', q, category, condition, error })
      },
    )

    return () => {
      ignore = true
      subscription.cancel()
    }
  }, [canSearch, q, category, condition, retryToken])

  useEffect(() => {
    if (!drawerOpen) {
      return
    }

    const panel = drawerRef.current
    const focusableSelector =
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled])'
    const focusableItems = () =>
      Array.from(panel?.querySelectorAll<HTMLElement>(focusableSelector) ?? [])

    focusableItems()[0]?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        setDrawerOpen(false)
        filtersButtonRef.current?.focus()
        return
      }

      if (event.key !== 'Tab') {
        return
      }

      const items = focusableItems()
      if (items.length === 0) {
        return
      }

      const first = items[0]!
      const last = items[items.length - 1]!
      const active = document.activeElement

      if (event.shiftKey && (active === first || active === panel)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [drawerOpen])

  const matchesLoaded =
    state.status === 'success' &&
    state.q === q &&
    state.category === category &&
    (state.condition === 'all' || state.condition === condition)
  const activeData = matchesLoaded ? state.data : null
  const matchesError =
    state.status === 'error' &&
    state.q === q &&
    state.category === category &&
    state.condition === condition

  const filters: ComparisonFilters = useMemo(
    () => ({
      condition,
      minPriceCentimes,
      maxPriceCentimes,
      shops: selectedShops,
      sort,
    }),
    [condition, minPriceCentimes, maxPriceCentimes, selectedShops, sort],
  )

  const activeFilterCount = countActiveFilters(filters)

  const shops = useMemo(() => {
    const names = new Set(availableShopsFromResponse(activeData))
    for (const shop of selectedShops) {
      names.add(shop)
    }
    return Array.from(names).sort((left, right) => left.localeCompare(right))
  }, [activeData, selectedShops])

  const comparedGroups = useMemo(
    () => (activeData ? compareGroups(activeData.groups, filters) : []),
    [activeData, filters],
  )

  const savedItems = useSavedItems()
  const savedSearchInput = useMemo<SavedSearchInput | null>(() => {
    if (!canSearch || !category) {
      return null
    }
    return {
      q,
      category,
      condition,
      minPriceCentimes,
      maxPriceCentimes,
      shops: selectedShops,
      sort,
    }
  }, [
    canSearch,
    category,
    q,
    condition,
    minPriceCentimes,
    maxPriceCentimes,
    selectedShops,
    sort,
  ])
  const savedSearchId = savedSearchInput
    ? buildSavedSearchUrl(savedSearchInput)
    : null
  const isSearchSaved = Boolean(
    savedSearchId &&
      savedItems.data.searches.some((search) => search.id === savedSearchId),
  )

  function saveCurrentSearch() {
    if (!savedSearchInput) {
      return { ok: false, reason: 'invalid' as SavedWriteFailure }
    }
    return addSavedSearch(savedSearchInput)
  }

  function removeCurrentSearch() {
    if (!savedSearchId) {
      return { ok: false, reason: 'invalid' as SavedWriteFailure }
    }
    return removeSavedSearch(savedSearchId)
  }

  function changeCategory(nextCategory: Category) {
    updateParams((params) => {
      params.set('category', nextCategory)
    })
  }

  function changeCondition(nextCondition: Condition) {
    updateParams((params) => {
      params.set('condition', nextCondition)
    })
  }

  function changeMin(value: string) {
    updateParams((params) => {
      if (value.trim() === '') {
        params.delete('min')
      } else {
        params.set('min', value)
      }
    })
  }

  function changeMax(value: string) {
    updateParams((params) => {
      if (value.trim() === '') {
        params.delete('max')
      } else {
        params.set('max', value)
      }
    })
  }

  function toggleShop(shop: string, checked: boolean) {
    updateParams((params) => {
      const nextShops = new Set(params.getAll('shop').filter(Boolean))
      if (checked) {
        nextShops.add(shop)
      } else {
        nextShops.delete(shop)
      }
      params.delete('shop')
      Array.from(nextShops)
        .sort((left, right) => left.localeCompare(right))
        .forEach((name) => params.append('shop', name))
    })
  }

  function changeSort(nextSort: SortOrder) {
    updateParams((params) => {
      if (nextSort === 'lowest') {
        params.delete('sort')
      } else {
        params.set('sort', nextSort)
      }
    })
  }

  function resetFilters() {
    updateParams((params) => {
      params.delete('min')
      params.delete('max')
      params.delete('shop')
      params.delete('sort')
      params.set('condition', 'all')
    })
  }

  function closeDrawer() {
    setDrawerOpen(false)
    filtersButtonRef.current?.focus()
  }

  function retry() {
    setState({ status: 'idle' })
    setRetryToken((token) => token + 1)
  }

  const filtersPanelProps = {
    category: category ?? 'phone',
    condition,
    minValue,
    maxValue,
    shops,
    selectedShops,
    invalidPriceRange,
    activeFilterCount,
    onCategoryChange: changeCategory,
    onConditionChange: changeCondition,
    onMinChange: changeMin,
    onMaxChange: changeMax,
    onToggleShop: toggleShop,
    onReset: resetFilters,
  }

  const totalOffers = comparedGroups.reduce((sum, group) => sum + group.offers.length, 0)

  return (
    <section className="bg-paper text-ink">
      <div className="shell py-6 md:py-8">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="h-1.5 w-1.5 bg-accent" />
          <span className="tech-label text-muted">
            {hasQuery ? 'Search results' : 'Search results · Start here'}
          </span>
        </div>

        <div className="mt-4 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-4xl">
            {!hasQuery ? (
              <>
                <h1 className="font-display text-[clamp(2.4rem,5.8vw,4.6rem)] font-semibold uppercase leading-[0.92] tracking-[-0.05em]">
                  Start with
                  <br />
                  a model.
                </h1>
                <p className="mt-3 max-w-xl text-base leading-relaxed text-ink/65">
                  Enter a model name and choose a category to see offers.
                </p>
              </>
            ) : queryError || categoryError ? (
              <>
                <h1 className="font-display text-[clamp(2.4rem,5.8vw,4.6rem)] font-semibold uppercase leading-[0.92] tracking-[-0.05em]">
                  That search needs
                  <br />
                  another look.
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-ink/65">
                  {queryError ?? categoryError}
                </p>
              </>
            ) : (
              <>
                <h1 className="font-display text-[clamp(2.2rem,5.2vw,4.4rem)] font-semibold uppercase leading-[0.94] tracking-[-0.05em] [overflow-wrap:anywhere]">
                  Results for “{q}”
                </h1>
                <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink/65 md:text-base">
                  Offers are grouped by configuration and condition.
                </p>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
            {savedSearchInput && (
              <BookmarkButton
                saved={isSearchSaved}
                itemLabel={`search for “${q}”`}
                onSave={saveCurrentSearch}
                onRemove={removeCurrentSearch}
                showLabel
                saveText="Save search"
                savedText="Search saved"
              />
            )}
            <Link to="/#search" className="btn btn-outline">
              <Search size={16} strokeWidth={2} aria-hidden="true" />
              {hasQuery ? 'New search' : 'Go to search'}
            </Link>
          </div>
        </div>

        {canSearch && category && (
          <div className="mt-8 grid gap-6 lg:mt-10 lg:grid-cols-[16.5rem_minmax(0,1fr)] lg:gap-8">
            <aside className="hidden lg:block" aria-label="Search filters">
              <div className="sticky top-[calc(var(--header-height)+1.5rem)] rounded-[4px] border border-line bg-white p-5">
                <div className="mb-5 flex items-center justify-between gap-3 border-b border-line pb-4">
                  <h2 className="font-display text-xl font-semibold tracking-[-0.03em] text-ink">
                    Filters
                  </h2>
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                    {CATEGORY_META[category].label}
                  </span>
                </div>
                <SearchFiltersPanel idPrefix="desktop-filters" {...filtersPanelProps} />
              </div>
            </aside>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                <div className="flex items-center gap-2">
                  <button
                    ref={filtersButtonRef}
                    type="button"
                    onClick={() => setDrawerOpen(true)}
                    aria-haspopup="dialog"
                    aria-expanded={drawerOpen}
                    className="btn btn-outline min-h-10 px-3.5 text-xs lg:hidden"
                  >
                    <SlidersHorizontal size={15} strokeWidth={2} aria-hidden="true" />
                    Filters
                    {activeFilterCount > 0 && (
                      <span className="rounded-[3px] bg-ink px-1.5 py-0.5 font-mono text-[10px] leading-none text-paper">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>
                  {activeData && (
                    <p className="font-mono text-[11px] leading-none text-ink/70">
                      {comparedGroups.length}{' '}
                      {comparedGroups.length === 1 ? 'variant' : 'variants'} ·{' '}
                      {formatOfferCount(totalOffers)}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="results-sort"
                    className="tech-label whitespace-nowrap text-[10px] text-muted"
                  >
                    Sort
                  </label>
                  <div className="relative">
                    <select
                      id="results-sort"
                      value={sort}
                      onChange={(event) => changeSort(event.target.value as SortOrder)}
                      className={`${selectClass} appearance-none w-auto min-w-[12rem] pr-10`}
                    >
                      <option value="lowest">Lowest price</option>
                      <option value="highest">Highest price</option>
                    </select>
                    <ChevronDown
                      size={15}
                      strokeWidth={1.75}
                      aria-hidden="true"
                      className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink/60"
                    />
                  </div>
                </div>
              </div>

              {activeData && (
                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                  <span className="inline-flex items-center gap-2 text-ink">
                    <span aria-hidden="true" className="h-1.5 w-1.5 bg-accent" />
                    {activeData.mode === 'demo' ? 'Demo data' : 'Catalogue snapshots'}
                  </span>
                  <span aria-hidden="true" className="hidden h-3 w-px bg-line sm:block" />
                  <span>
                    {activeData.sources.filter((source) => source.status === 'ok').length}/
                    {activeData.sources.length} catalogues
                  </span>
                  <span aria-hidden="true" className="hidden h-3 w-px bg-line sm:block" />
                  <span>Read at {formatCheckedAt(activeData.checked)}</span>
                  {activeData.sources
                    .filter((source) => source.status !== 'ok')
                    .map((source) => (
                      <span key={source.name} className="text-accent-pressed">
                        {source.name} — {source.status}
                      </span>
                    ))}
                </div>
              )}

              <div className="mt-5">
                {!activeData && matchesError && state.status === 'error' ? (
                  <div
                    role="alert"
                    className="rounded-[4px] border border-accent/40 bg-white p-6 md:p-8"
                  >
                    <p className="tech-label text-[10px] text-accent-pressed">Request failed</p>
                    <h2 className="mt-3 font-display text-2xl font-semibold tracking-[-0.035em] text-ink">
                      Could not load catalogues.
                    </h2>
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink/65">
                      {state.error instanceof ApiError
                        ? state.error.detail ?? state.error.message
                        : state.error.message}
                    </p>
                    <button type="button" onClick={retry} className="btn btn-dark mt-5">
                      Try again
                    </button>
                  </div>
                ) : !activeData ? (
                  <div role="status" aria-live="polite">
                    <p className="tech-label text-[10px] text-muted">Checking catalogues…</p>
                    <div
                      aria-hidden="true"
                      className="mt-4 grid gap-4 xl:grid-cols-2"
                    >
                      {[0, 1].map((item) => (
                        <div
                          key={item}
                          className="animate-pulse overflow-hidden rounded-[4px] border border-line bg-white"
                        >
                          <div className="h-44 border-b border-line bg-paper/70" />
                          <div className="space-y-3 p-5 md:p-6">
                            <div className="h-6 w-2/3 rounded-[2px] bg-paper" />
                            <div className="h-3 w-1/3 rounded-[2px] bg-paper" />
                            <div className="h-px w-full bg-line" />
                            <div className="h-7 w-1/2 rounded-[2px] bg-paper" />
                            <div className="space-y-2 border-t border-line pt-4">
                              <div className="h-10 w-full rounded-[2px] bg-paper/80" />
                              <div className="h-10 w-full rounded-[2px] bg-paper/80" />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : comparedGroups.length === 0 ? (
                  <div className="rounded-[4px] border border-line bg-white p-6 md:p-8">
                    {activeFilterCount > 0 ? (
                      <>
                        <p className="tech-label text-[10px] text-muted">No filtered matches</p>
                        <h2 className="mt-3 font-display text-2xl font-semibold tracking-[-0.035em] text-ink">
                          No offers match these filters.
                        </h2>
                        <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink/65">
                          Widen the price range, include more shops or reset the filters to see the
                          recorded variants again.
                        </p>
                        <button type="button" onClick={resetFilters} className="btn btn-dark mt-5">
                          Reset all filters
                        </button>
                      </>
                    ) : (
                      <>
                        <p className="tech-label text-[10px] text-muted">Empty result</p>
                        <h2 className="mt-3 font-display text-2xl font-semibold tracking-[-0.035em] text-ink">
                          No matching offers.
                        </h2>
                        <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink/65">
                          The demo catalogue recognises a limited set of configurations.
                        </p>
                        <Link to="/#search" className="btn btn-dark mt-5">
                          Search another product
                        </Link>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="grid gap-4 xl:grid-cols-2">
                    {comparedGroups.map((group, index) => (
                      <Reveal key={group.key} delay={Math.min(index, 4) * 60} className="h-full">
                        <ProductComparisonCard
                          group={group}
                          category={category}
                          index={index}
                          returnTo={`${location.pathname}${location.search}`}
                          checkedAt={activeData.checked}
                        />
                      </Reveal>
                    ))}
                  </div>
                )}
              </div>

              {activeData && (
                <p className="mt-6 max-w-3xl border-t border-line pt-4 text-xs leading-relaxed text-muted">
                  {activeData.mode === 'demo'
                    ? 'Fictional shops and prices — no live retailer is connected.'
                    : 'Catalogue snapshots. Check the price with the retailer before buying.'}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div
            aria-hidden="true"
            onClick={closeDrawer}
            className="drawer-backdrop absolute inset-0 bg-ink/55 backdrop-blur-[2px]"
          />
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-filters-title"
            className="drawer-panel absolute inset-y-0 right-0 flex w-full max-w-sm flex-col border-l border-line bg-paper shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
              <div>
                <p className="tech-label text-[10px] text-muted">Filter results</p>
                <h2
                  id="mobile-filters-title"
                  className="mt-1 font-display text-xl font-semibold tracking-[-0.03em] text-ink"
                >
                  Refine comparison
                </h2>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close filters"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border border-line bg-white text-ink transition-colors hover:border-ink"
              >
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">
              <SearchFiltersPanel idPrefix="mobile-filters" {...filtersPanelProps} />
            </div>

            <div className="border-t border-line bg-paper px-5 py-4">
              <button type="button" onClick={closeDrawer} className="btn btn-dark w-full">
                Show {comparedGroups.length}{' '}
                {comparedGroups.length === 1 ? 'variant' : 'variants'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
