import {
  ArrowUpRight,
  Bookmark,
  Search,
  Trash2,
} from 'lucide-react'
import {
  type KeyboardEvent as ReactKeyboardEvent,
  useEffect,
  useRef,
  useState,
} from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ProductImage } from '../components/product/ProductImage'
import { Reveal } from '../components/ui/Reveal'
import { BookmarkButton } from '../components/saved/BookmarkButton'
import { CATEGORY_META } from '../data/categories'
import { resolveProductMedia } from '../media/productMedia'
import { useBodyScrollLock } from '../hooks/useBodyScrollLock'
import { usePageTitle } from '../hooks/usePageTitle'
import { useSavedItems } from '../hooks/useSavedItems'
import {
  clearAllSavedItems,
  removeSavedProduct,
  removeSavedSearch,
} from '../services/savedStorage'
import type {
  SavedMutationResult,
  SavedProduct,
  SavedSearch,
  SavedWriteFailure,
} from '../types/saved'
import { formatMad } from '../utils/format'
import { formatObservationDate } from '../utils/priceHistory'
import { buildProductUrl } from '../utils/product'
import {
  buildSavedSearchUrl,
  formatSavedDate,
  savedWriteFailureMessage,
} from '../utils/saved'

type SavedTab = 'products' | 'searches'

const TABS: readonly SavedTab[] = ['products', 'searches']

function parseTab(raw: string | null): SavedTab {
  return raw === 'searches' ? 'searches' : 'products'
}

function conditionLabel(condition: SavedSearch['condition']): string {
  if (condition === 'new') return 'New'
  if (condition === 'used') return 'Used'
  return 'All conditions'
}

function priceRangeLabel(search: SavedSearch): string {
  const min = search.minPriceCentimes
  const max = search.maxPriceCentimes
  if (min !== null && max !== null) {
    return `${formatMad(min)} – ${formatMad(max)}`
  }
  if (min !== null) return `From ${formatMad(min)}`
  if (max !== null) return `Up to ${formatMad(max)}`
  return 'Any price'
}

interface SavedProductCardProps {
  product: SavedProduct
  onRemove: (product: SavedProduct) => SavedMutationResult
}

function SavedProductCard({ product, onRemove }: SavedProductCardProps) {
  const meta = CATEGORY_META[product.category]
  const isNew = product.condition === 'new'
  const media = resolveProductMedia(product.category, product.model)
  const itemLabel = `${product.model} ${product.variant} (${product.condition})`
  const remove = () => onRemove(product)

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[4px] border border-line bg-white transition-[border-color,box-shadow] duration-300 ease-signal hover:border-ink/35 hover:shadow-[0_16px_34px_rgb(16_16_16_/_0.07)]">
      <div className="relative flex h-60 items-center justify-center overflow-hidden border-b border-line bg-paper/60 px-3 pt-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_62%,rgb(255_108_47_/_0.09),transparent_60%)] opacity-0 transition-opacity duration-500 ease-signal group-hover:opacity-100"
        />
        <span className="tech-label absolute left-4 top-4 z-10 text-[10px] text-ink/65">
          {meta.singular}
        </span>
        <span
          className={`absolute right-4 top-3.5 z-10 rounded-[3px] px-2 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.1em] ${
            isNew ? 'border border-ink/15 bg-white text-ink' : 'bg-ink text-paper'
          }`}
        >
          {isNew ? 'New' : 'Used'}
        </span>
        <ProductImage
          media={media}
          sizes="(min-width: 1280px) 380px, (min-width: 768px) 46vw, 88vw"
          className="relative h-full w-full object-contain drop-shadow-[0_14px_16px_rgb(16_16_16_/_0.12)] transition-transform duration-500 ease-signal group-hover:scale-[1.03]"
          wrapperClassName="h-full w-full [&>picture]:size-full"
        />
      </div>

      <div className="flex flex-1 flex-col p-5 md:p-6">
        <div>
          <p className="tech-label text-[10px] text-muted">{meta.label}</p>
          <h3 className="mt-2 font-display text-[1.45rem] font-semibold leading-tight tracking-[-0.035em] text-ink">
            {product.model}
          </h3>
          <p className="mt-1.5 font-mono text-[12px] leading-relaxed text-muted">
            {product.variant}
          </p>
        </div>

        <div className="mt-4 border-t border-line pt-4">
          <p className="tech-label text-[10px] text-muted">Last recorded snapshot</p>
          {product.lastPriceCentimes !== null && product.lastPriceObservedAt ? (
            <>
              <p className="mt-1.5 font-mono text-[1.35rem] font-medium leading-none tracking-[-0.04em] text-ink">
                {formatMad(product.lastPriceCentimes)}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                Observed {formatObservationDate(product.lastPriceObservedAt)}
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm leading-relaxed text-ink/70">
              No price snapshot stored.
            </p>
          )}
          <p className="mt-2 text-xs leading-relaxed text-muted">
            Saved price snapshot only — not a current verified price. Run a new search to check
            the catalogues.
          </p>
        </div>

        <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
          Saved {formatSavedDate(product.savedAt)}
        </p>

        <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-line pt-4 md:mt-5">
          <Link
            to={buildProductUrl(product.key, product.category)}
            className="btn btn-dark min-h-10 px-3.5 text-xs"
          >
            View product details
            <ArrowUpRight size={14} strokeWidth={2} aria-hidden="true" />
          </Link>
          <BookmarkButton
            saved
            itemLabel={itemLabel}
            onSave={remove}
            onRemove={remove}
            showLabel
            saveText="Saved"
            savedText="Remove"
            announce={false}
          />
        </div>
      </div>
    </article>
  )
}

interface SavedSearchCardProps {
  search: SavedSearch
  onRemove: (search: SavedSearch) => SavedMutationResult
}

function SavedSearchCard({ search, onRemove }: SavedSearchCardProps) {
  const meta = CATEGORY_META[search.category]
  const remove = () => onRemove(search)
  const itemLabel = `search for “${search.q}”`

  return (
    <article className="flex h-full flex-col rounded-[4px] border border-line bg-white p-5 md:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="tech-label text-[10px] text-muted">{meta.label} · Saved search</p>
          <h3 className="mt-2 break-words font-display text-[1.55rem] font-semibold leading-tight tracking-[-0.035em] text-ink">
            “{search.q}”
          </h3>
        </div>
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border border-line bg-paper text-ink/70"
        >
          <Search size={17} strokeWidth={1.8} />
        </span>
      </div>

      <dl className="mt-5 grid gap-x-5 gap-y-3 border-t border-line pt-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="tech-label text-[10px] text-muted">Condition</dt>
          <dd className="mt-1 text-ink/75">{conditionLabel(search.condition)}</dd>
        </div>
        <div>
          <dt className="tech-label text-[10px] text-muted">Price range</dt>
          <dd className="mt-1 text-ink/75">{priceRangeLabel(search)}</dd>
        </div>
        <div>
          <dt className="tech-label text-[10px] text-muted">Shops</dt>
          <dd className="mt-1 break-words text-ink/75">
            {search.shops.length > 0 ? search.shops.join(', ') : 'All shops'}
          </dd>
        </div>
        <div>
          <dt className="tech-label text-[10px] text-muted">Sort</dt>
          <dd className="mt-1 text-ink/75">
            {search.sort === 'highest' ? 'Highest price first' : 'Lowest price first'}
          </dd>
        </div>
      </dl>

      <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
        Saved {formatSavedDate(search.savedAt)}
      </p>

      <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-line pt-4 md:mt-5">
        <Link
          to={buildSavedSearchUrl(search)}
          className="btn btn-dark min-h-10 px-3.5 text-xs"
        >
          Repeat search
          <ArrowUpRight size={14} strokeWidth={2} aria-hidden="true" />
        </Link>
        <BookmarkButton
          saved
          itemLabel={itemLabel}
          onSave={remove}
          onRemove={remove}
          showLabel
          saveText="Saved"
          savedText="Remove"
          announce={false}
        />
      </div>
    </article>
  )
}

export default function SavedPage() {
  usePageTitle('Saved items · PrixMaroc')

  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = parseTab(searchParams.get('tab'))
  const saved = useSavedItems()
  const products = saved.data.products
  const searches = saved.data.searches
  const totalItems = products.length + searches.length

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [clearError, setClearError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState({ key: 0, text: '' })
  const clearButtonRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const cancelButtonRef = useRef<HTMLButtonElement>(null)
  const tabRefs = useRef<Record<SavedTab, HTMLButtonElement | null>>({
    products: null,
    searches: null,
  })

  useBodyScrollLock(confirmOpen)

  useEffect(() => {
    if (!confirmOpen) {
      return
    }

    const dialog = dialogRef.current
    const focusableItems = () =>
      Array.from(
        dialog?.querySelectorAll<HTMLElement>('button:not([disabled])') ?? [],
      )

    cancelButtonRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        setConfirmOpen(false)
        clearButtonRef.current?.focus()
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

      if (event.shiftKey && (active === first || active === dialog)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [confirmOpen])

  function announce(text: string) {
    setFeedback((previous) => ({ key: previous.key + 1, text }))
  }

  function selectTab(tab: SavedTab) {
    const next = new URLSearchParams(searchParams)
    next.set('tab', tab)
    setSearchParams(next, { replace: true })
  }

  function handleTabKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    const currentIndex = TABS.indexOf(activeTab)
    let nextIndex: number | null = null

    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % TABS.length
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + TABS.length) % TABS.length
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = TABS.length - 1
    }

    if (nextIndex === null) {
      return
    }

    event.preventDefault()
    const next = TABS[nextIndex]!
    selectTab(next)
    tabRefs.current[next]?.focus()
  }

  function handleRemoveProduct(product: SavedProduct): SavedMutationResult {
    const result = removeSavedProduct(product.id)
    announce(
      result.ok
        ? `${product.model} ${product.variant} (${product.condition}) removed from saved items.`
        : savedWriteFailureMessage(result.reason),
    )
    return result
  }

  function handleRemoveSearch(search: SavedSearch): SavedMutationResult {
    const result = removeSavedSearch(search.id)
    announce(
      result.ok
        ? `Saved search for “${search.q}” removed.`
        : savedWriteFailureMessage(result.reason),
    )
    return result
  }

  function openClearDialog() {
    setClearError(null)
    setConfirmOpen(true)
  }

  function closeClearDialog() {
    setConfirmOpen(false)
    setClearError(null)
    clearButtonRef.current?.focus()
  }

  function confirmClearAll() {
    const result = clearAllSavedItems()
    if (!result.ok) {
      setClearError(
        savedWriteFailureMessage(result.reason as SavedWriteFailure | undefined),
      )
      return
    }

    setConfirmOpen(false)
    setClearError(null)
    announce('All saved items were removed from this device.')
    window.requestAnimationFrame(() => tabRefs.current[activeTab]?.focus())
  }

  const productsTabId = 'saved-tab-products'
  const searchesTabId = 'saved-tab-searches'
  const productsPanelId = 'saved-panel-products'
  const searchesPanelId = 'saved-panel-searches'

  return (
    <section className="bg-paper text-ink">
      <div className="shell py-10 md:py-14">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="h-1.5 w-1.5 bg-accent" />
              <span className="tech-label text-muted">Saved · Stored on this device</span>
            </div>
            <h1 className="mt-5 font-display text-[clamp(2.3rem,5.4vw,4.4rem)] font-semibold uppercase leading-[0.94] tracking-[-0.05em]">
              Saved on this device.
            </h1>
            <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-ink/65 md:text-base">
              Bookmarked products and searches live in this browser&apos;s local storage on this
              device only. They are not synced to an account or other devices. Saved product
              prices are snapshots, never current verified prices.
            </p>
          </div>

          {totalItems > 0 && (
            <button
              ref={clearButtonRef}
              type="button"
              onClick={openClearDialog}
              className="btn btn-outline self-start lg:self-auto"
            >
              <Trash2 size={16} strokeWidth={1.9} aria-hidden="true" />
              Clear all
            </button>
          )}
        </div>

        {saved.readIssue === 'corrupt' && (
          <div
            role="status"
            className="mt-6 flex flex-col gap-1.5 rounded-[4px] border border-accent/40 bg-white px-4 py-3.5 text-sm leading-relaxed text-ink/75 sm:flex-row sm:items-center sm:gap-3"
          >
            <span className="tech-label shrink-0 text-[10px] text-accent-pressed">
              Storage warning
            </span>
            <span>
              Some saved data on this device could not be read, so only valid items are shown.
              Saving a new item will replace the damaged entry.
            </span>
          </div>
        )}

        {saved.readIssue === 'unavailable' && (
          <div
            role="alert"
            className="mt-6 flex flex-col gap-1.5 rounded-[4px] border border-accent/40 bg-white px-4 py-3.5 text-sm leading-relaxed text-ink/75 sm:flex-row sm:items-center sm:gap-3"
          >
            <span className="tech-label shrink-0 text-[10px] text-accent-pressed">
              Storage unavailable
            </span>
            <span>
              Browser storage is blocked or unavailable, so saved items cannot be read or changed
              here.
            </span>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-end justify-between gap-4 border-b border-line">
          <div role="tablist" aria-label="Saved item type" className="flex items-end gap-1">
            <button
              ref={(element) => {
                tabRefs.current.products = element
              }}
              id={productsTabId}
              type="button"
              role="tab"
              aria-selected={activeTab === 'products'}
              aria-controls={productsPanelId}
              tabIndex={activeTab === 'products' ? 0 : -1}
              onClick={() => selectTab('products')}
              onKeyDown={handleTabKeyDown}
              className={`-mb-px inline-flex min-h-12 items-center gap-2 border-b-2 px-3 text-sm font-semibold transition-colors ${
                activeTab === 'products'
                  ? 'border-accent text-ink'
                  : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              Products
              <span
                className={`rounded-[3px] px-1.5 py-0.5 font-mono text-[10px] leading-none ${
                  activeTab === 'products'
                    ? 'bg-ink text-paper'
                    : 'bg-white text-muted'
                }`}
              >
                {products.length}
              </span>
            </button>
            <button
              ref={(element) => {
                tabRefs.current.searches = element
              }}
              id={searchesTabId}
              type="button"
              role="tab"
              aria-selected={activeTab === 'searches'}
              aria-controls={searchesPanelId}
              tabIndex={activeTab === 'searches' ? 0 : -1}
              onClick={() => selectTab('searches')}
              onKeyDown={handleTabKeyDown}
              className={`-mb-px inline-flex min-h-12 items-center gap-2 border-b-2 px-3 text-sm font-semibold transition-colors ${
                activeTab === 'searches'
                  ? 'border-accent text-ink'
                  : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              Searches
              <span
                className={`rounded-[3px] px-1.5 py-0.5 font-mono text-[10px] leading-none ${
                  activeTab === 'searches'
                    ? 'bg-ink text-paper'
                    : 'bg-white text-muted'
                }`}
              >
                {searches.length}
              </span>
            </button>
          </div>

          <p className="pb-3 font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
            {products.length} {products.length === 1 ? 'product' : 'products'} ·{' '}
            {searches.length} {searches.length === 1 ? 'search' : 'searches'}
          </p>
        </div>

        <div className="mt-6">
          {activeTab === 'products' ? (
            <div
              id={productsPanelId}
              role="tabpanel"
              aria-labelledby={productsTabId}
              tabIndex={0}
              className="focus:outline-none"
            >
              {products.length === 0 ? (
                <div className="rounded-[4px] border border-line bg-white p-8 text-center md:p-12">
                  <span
                    aria-hidden="true"
                    className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-line bg-paper text-ink"
                  >
                    <Bookmark size={20} strokeWidth={1.8} />
                  </span>
                  <p className="tech-label mt-5 text-[10px] text-muted">Saved products</p>
                  <h2 className="mt-3 font-display text-2xl font-semibold tracking-[-0.035em] text-ink">
                    No saved products yet.
                  </h2>
                  <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-ink/65">
                    Bookmark a search result or product page to keep its exact model, storage or
                    configuration, category and condition on this device.
                  </p>
                  <Link to="/#search" className="btn btn-dark mt-5">
                    <Search size={16} strokeWidth={2} aria-hidden="true" />
                    Search products
                  </Link>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {products.map((product, index) => (
                    <Reveal key={product.id} delay={Math.min(index, 4) * 60} className="h-full">
                      <SavedProductCard
                        product={product}
                        onRemove={handleRemoveProduct}
                      />
                    </Reveal>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div
              id={searchesPanelId}
              role="tabpanel"
              aria-labelledby={searchesTabId}
              tabIndex={0}
              className="focus:outline-none"
            >
              {searches.length === 0 ? (
                <div className="rounded-[4px] border border-line bg-white p-8 text-center md:p-12">
                  <span
                    aria-hidden="true"
                    className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-line bg-paper text-ink"
                  >
                    <Search size={20} strokeWidth={1.8} />
                  </span>
                  <p className="tech-label mt-5 text-[10px] text-muted">Saved searches</p>
                  <h2 className="mt-3 font-display text-2xl font-semibold tracking-[-0.035em] text-ink">
                    No saved searches yet.
                  </h2>
                  <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-ink/65">
                    Run a search, choose your filters and sorting, then use Save search to return
                    to the same parameters later.
                  </p>
                  <Link to="/#search" className="btn btn-dark mt-5">
                    <Search size={16} strokeWidth={2} aria-hidden="true" />
                    Start a search
                  </Link>
                </div>
              ) : (
                <div className="grid gap-4 lg:grid-cols-2">
                  {searches.map((search, index) => (
                    <Reveal key={search.id} delay={Math.min(index, 4) * 60} className="h-full">
                      <SavedSearchCard
                        search={search}
                        onRemove={handleRemoveSearch}
                      />
                    </Reveal>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <p className="mt-8 max-w-3xl border-t border-line pt-4 text-xs leading-relaxed text-muted">
          Saved items are stored only in this browser&apos;s local storage. Clearing browser data
          or opening PrixMaroc in another browser or device will not show them. No account
          information or retailer credentials are stored.
        </p>

        <span
          key={feedback.key}
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="sr-only"
        >
          {feedback.text}
        </span>
      </div>

      {confirmOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div
            aria-hidden="true"
            onClick={closeClearDialog}
            className="modal-backdrop absolute inset-0 bg-ink/55 backdrop-blur-[2px]"
          />
          <div
            ref={dialogRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="clear-saved-title"
            aria-describedby="clear-saved-description"
            className="modal-panel relative w-full max-w-md rounded-[4px] border border-line bg-paper p-5 shadow-2xl md:p-6"
          >
            <p className="tech-label text-[10px] text-muted">Confirm clear</p>
            <h2
              id="clear-saved-title"
              className="mt-3 font-display text-2xl font-semibold tracking-[-0.035em] text-ink"
            >
              Clear all saved items?
            </h2>
            <p
              id="clear-saved-description"
              className="mt-2 text-sm leading-relaxed text-ink/65"
            >
              This removes {products.length} saved{' '}
              {products.length === 1 ? 'product' : 'products'} and {searches.length} saved{' '}
              {searches.length === 1 ? 'search' : 'searches'} from this device. It cannot be
              undone.
            </p>
            {clearError && (
              <p
                role="alert"
                className="mt-4 rounded-[4px] border border-accent/40 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-accent-pressed"
              >
                {clearError}
              </p>
            )}
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                ref={cancelButtonRef}
                type="button"
                onClick={closeClearDialog}
                className="btn btn-outline"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmClearAll}
                className="btn btn-primary"
              >
                <Trash2 size={16} strokeWidth={1.9} aria-hidden="true" />
                Clear all
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
