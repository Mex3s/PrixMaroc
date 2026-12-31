import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  History,
  Store,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { PriceHistoryChart } from '../components/product/PriceHistoryChart'
import { BookmarkButton } from '../components/saved/BookmarkButton'
import { CATEGORY_META } from '../data/categories'
import { usePageTitle } from '../hooks/usePageTitle'
import { useSavedItems } from '../hooks/useSavedItems'
import { ApiError, getPriceHistory, getProductDetail } from '../services/api'
import {
  isAbortError,
  subscribeInFlight,
  type SharedRequest,
} from '../services/inFlight'
import {
  addSavedProduct,
  removeSavedProduct,
} from '../services/savedStorage'
import type {
  HistoryObservation,
  ProductDetailResponse,
} from '../types/api'
import type { SavedWriteFailure } from '../types/saved'
import { formatMad, formatOfferCount } from '../utils/format'
import {
  buildPriceHistory,
  formatObservationDate,
} from '../utils/priceHistory'
import {
  compareProductOffers,
  isApprovedOfferUrl,
  parseProductKey,
  returnPathFromState,
} from '../utils/product'
import { makeSavedProductId } from '../utils/saved'
import { isCategory } from '../utils/search'

type SettledLoad<T> =
  | { status: 'success'; data: T }
  | { status: 'error'; error: Error }

type LoadState<T> = { status: 'loading' } | SettledLoad<T>

interface SettledRequest<T> {
  requestKey: string
  state: SettledLoad<T>
}

const productRequests = new Map<string, SharedRequest<ProductDetailResponse>>()
const historyRequests = new Map<string, SharedRequest<HistoryObservation[]>>()

function asError(caught: unknown, fallback: string): Error {
  return caught instanceof Error ? caught : new Error(fallback)
}

function errorMessage(error: Error): string {
  if (error instanceof ApiError) {
    return error.detail ?? error.message
  }
  return error.message
}

function DetailSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <p className="tech-label text-[10px] text-muted">Loading product details…</p>
      <div aria-hidden="true" className="mt-5 space-y-5">
        <div className="grid gap-4 rounded-[4px] border border-line bg-white p-4 md:p-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-8">
          <div className="h-64 animate-pulse rounded-[4px] bg-paper/70 md:h-80" />
          <div className="space-y-4 py-2">
            <div className="h-3 w-28 animate-pulse rounded-[2px] bg-paper" />
            <div className="h-10 w-2/3 animate-pulse rounded-[2px] bg-paper" />
            <div className="h-4 w-1/3 animate-pulse rounded-[2px] bg-paper" />
            <div className="h-px w-full bg-line" />
            <div className="h-12 w-1/2 animate-pulse rounded-[2px] bg-paper" />
            <div className="h-16 w-full animate-pulse rounded-[2px] bg-paper/70" />
          </div>
        </div>
        <div className="rounded-[4px] border border-line bg-white p-5 md:p-6">
          <div className="h-7 w-56 animate-pulse rounded-[2px] bg-paper" />
          <div className="mt-5 space-y-3">
            <div className="h-11 w-full animate-pulse rounded-[2px] bg-paper/80" />
            <div className="h-11 w-full animate-pulse rounded-[2px] bg-paper/80" />
            <div className="h-11 w-full animate-pulse rounded-[2px] bg-paper/80" />
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ProductDetailPage() {
  const params = useParams<{ key: string }>()
  const key = params.key ?? ''
  const parsedKey = useMemo(() => parseProductKey(key), [key])
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const rawCategory = searchParams.get('category')
  const category = isCategory(rawCategory) ? rawCategory : null
  const meta = category ? CATEGORY_META[category] : null
  const returnPath = returnPathFromState(location.state) ?? '/search'

  const [detailResult, setDetailResult] = useState<SettledRequest<ProductDetailResponse> | null>(
    null,
  )
  const [historyResult, setHistoryResult] = useState<SettledRequest<HistoryObservation[]> | null>(
    null,
  )
  const [detailAttempt, setDetailAttempt] = useState(0)
  const [historyAttempt, setHistoryAttempt] = useState(0)

  const detailRequestKey = `${key}\u0000${category ?? ''}\u0000${detailAttempt}`
  const historyRequestKey = `${key}\u0000${historyAttempt}`
  const detailState: LoadState<ProductDetailResponse> =
    parsedKey && detailResult?.requestKey === detailRequestKey
      ? detailResult.state
      : { status: 'loading' }
  const historyState: LoadState<HistoryObservation[]> =
    parsedKey && historyResult?.requestKey === historyRequestKey
      ? historyResult.state
      : { status: 'loading' }

  const detail = detailState.status === 'success' ? detailState.data : null
  const modelName = detail?.model ?? parsedKey?.model ?? ''
  const variantName = detail?.variant ?? parsedKey?.variant ?? ''
  const savedItems = useSavedItems()
  const savedProductId =
    category && parsedKey ? makeSavedProductId(category, key) : null
  const isSaved = Boolean(
    savedProductId &&
      savedItems.data.products.some((product) => product.id === savedProductId),
  )

  usePageTitle(
    parsedKey
      ? `${modelName} ${variantName} · PrixMaroc`
      : 'Product details · PrixMaroc',
  )

  useEffect(() => {
    if (!parsedKey) {
      return
    }

    let ignore = false
    const requestKey = detailRequestKey
    const subscription = subscribeInFlight(productRequests, requestKey, (signal) =>
      getProductDetail(key, { category: category ?? undefined, signal }),
    )

    subscription.promise.then(
      (data) => {
        if (!ignore) {
          setDetailResult({ requestKey, state: { status: 'success', data } })
        }
      },
      (caught: unknown) => {
        if (ignore || isAbortError(caught)) {
          return
        }
        setDetailResult({
          requestKey,
          state: {
            status: 'error',
            error: asError(caught, 'Could not load this product.'),
          },
        })
      },
    )

    return () => {
      ignore = true
      subscription.cancel()
    }
  }, [key, category, parsedKey, detailRequestKey])

  useEffect(() => {
    if (!parsedKey) {
      return
    }

    let ignore = false
    const requestKey = historyRequestKey
    const subscription = subscribeInFlight(historyRequests, requestKey, (signal) =>
      getPriceHistory(key, { signal }),
    )

    subscription.promise.then(
      (data) => {
        if (!ignore) {
          setHistoryResult({ requestKey, state: { status: 'success', data } })
        }
      },
      (caught: unknown) => {
        if (ignore || isAbortError(caught)) {
          return
        }
        setHistoryResult({
          requestKey,
          state: {
            status: 'error',
            error: asError(caught, 'Could not load price history.'),
          },
        })
      },
    )

    return () => {
      ignore = true
      subscription.cancel()
    }
  }, [key, parsedKey, historyRequestKey])

  const offerComparison = useMemo(
    () => compareProductOffers(detail?.offers ?? []),
    [detail],
  )

  const historyObservations =
    historyState.status === 'success' ? historyState.data : null
  const historySummary = useMemo(
    () => (historyObservations ? buildPriceHistory(historyObservations) : null),
    [historyObservations],
  )

  const isNotFound =
    detailState.status === 'error' &&
    detailState.error instanceof ApiError &&
    detailState.error.status === 404

  function saveCurrentProduct() {
    if (!detail || !category || !parsedKey) {
      return { ok: false, reason: 'invalid' as SavedWriteFailure }
    }
    return addSavedProduct({
      category,
      key: detail.key,
      model: detail.model,
      variant: detail.variant,
      condition: detail.condition,
      lastPriceCentimes: offerComparison.lowestPriceCentimes,
      lastPriceObservedAt:
        offerComparison.lowestPriceCentimes === null ? null : detail.checked,
    })
  }

  function removeCurrentProduct() {
    if (!savedProductId) {
      return { ok: false, reason: 'invalid' as SavedWriteFailure }
    }
    return removeSavedProduct(savedProductId)
  }

  return (
    <section className="bg-paper text-ink">
      <div className="shell py-8 md:py-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={returnPath}
            className="inline-flex items-center gap-2 text-sm font-semibold text-ink underline decoration-ink/25 underline-offset-4 transition-colors hover:text-accent-hover"
          >
            <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
            Back to results
          </Link>
          <span className="tech-label text-[10px] text-muted">Product details · Recorded offers</span>
        </div>

        {!parsedKey ? (
          <div className="mt-8 rounded-[4px] border border-line bg-white p-6 md:p-8">
            <p className="tech-label text-[10px] text-muted">Invalid product link</p>
            <h1 className="mt-3 font-display text-3xl font-semibold tracking-[-0.04em] text-ink">
              Product not found.
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink/65">
              This address does not contain a valid product variant key. Search again and open a
              result card to see its recorded offers.
            </p>
            <Link to="/search" className="btn btn-dark mt-5">
              Go to search
            </Link>
          </div>
        ) : detailState.status === 'loading' ? (
          <div className="mt-8">
            <DetailSkeleton />
          </div>
        ) : detailState.status === 'error' ? (
          <div
            role="alert"
            className="mt-8 rounded-[4px] border border-accent/40 bg-white p-6 md:p-8"
          >
            <p className="tech-label text-[10px] text-accent-pressed">
              {isNotFound ? 'No recorded product' : 'Request failed'}
            </p>
            <h1 className="mt-3 font-display text-3xl font-semibold tracking-[-0.04em] text-ink">
              {isNotFound ? 'No recorded product found.' : 'Could not load this product.'}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink/65">
              {errorMessage(detailState.error)}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setDetailAttempt((attempt) => attempt + 1)}
                className="btn btn-dark"
              >
                Try again
              </button>
              <Link to="/search" className="btn btn-outline">
                New search
              </Link>
            </div>
          </div>
        ) : detail ? (
          <>
            <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-8">
              <div className="relative flex min-h-[18rem] items-center justify-center overflow-hidden rounded-[4px] border border-line bg-white px-6 pb-10 pt-14 md:min-h-[24rem]">
                <span className="tech-label absolute left-5 top-5 text-[10px] text-ink/65">
                  {meta ? meta.singular : 'Recorded variant'}
                </span>
                <span
                  className={`absolute right-5 top-4 rounded-[3px] px-2 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.1em] ${
                    detail.condition === 'new'
                      ? 'border border-ink/15 bg-white text-ink'
                      : 'bg-ink text-paper'
                  }`}
                >
                  {detail.condition === 'new' ? 'New' : 'Used'}
                </span>
                {meta ? (
                  <img
                    src={meta.image}
                    alt={meta.imageAlt}
                    width={meta.width}
                    height={meta.height}
                    className="h-[210px] w-auto max-w-[78%] object-contain md:h-[280px]"
                  />
                ) : (
                  <div className="max-w-xs text-center">
                    <Store
                      size={42}
                      strokeWidth={1.4}
                      aria-hidden="true"
                      className="mx-auto text-ink/35"
                    />
                    <p className="mt-3 text-sm leading-relaxed text-muted">
                      Category illustration unavailable for this direct link.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-col justify-center rounded-[4px] border border-line bg-white p-5 md:p-7">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="tech-label text-[10px] text-muted">
                    {meta ? meta.label : 'Product variant'}
                  </span>
                  <span aria-hidden="true" className="h-3 w-px bg-line" />
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink/70">
                    {detail.condition === 'new' ? 'New condition' : 'Used condition'}
                  </span>
                </div>

                <h1 className="mt-3 font-display text-[clamp(2.1rem,4.8vw,3.6rem)] font-semibold leading-[0.98] tracking-[-0.045em] text-ink">
                  {detail.model}
                </h1>
                <p className="mt-3 font-mono text-sm leading-relaxed text-muted">{detail.variant}</p>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <BookmarkButton
                    saved={isSaved}
                    itemLabel={`${detail.model} ${detail.variant} (${detail.condition})`}
                    onSave={saveCurrentProduct}
                    onRemove={removeCurrentProduct}
                    showLabel
                    saveText="Save product"
                    savedText="Saved"
                    disabled={!category}
                    disabledReason={
                      category
                        ? undefined
                        : 'Saving needs a category. Open this product from search results.'
                    }
                  />
                  {!category && (
                    <p className="text-xs leading-relaxed text-muted">
                      Saving needs a category — open this product from search results.
                    </p>
                  )}
                </div>

                <div className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
                  <div>
                    <p className="tech-label text-[10px] text-muted">Lowest price</p>
                    <p className="mt-1.5 font-mono text-[clamp(1.8rem,3vw,2.35rem)] font-medium leading-none tracking-[-0.05em] text-ink">
                      {offerComparison.lowestPriceCentimes === null
                        ? 'No offers'
                        : formatMad(offerComparison.lowestPriceCentimes)}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-muted">
                      {offerComparison.offers.filter((offer) => offer.isLowest).length > 1
                        ? `${offerComparison.offers.filter((offer) => offer.isLowest).length} offers tied for lowest`
                        : 'Lowest recorded offer for this variant'}
                    </p>
                  </div>
                  <div>
                    <p className="tech-label text-[10px] text-muted">Highest–lowest spread</p>
                    <p className="mt-1.5 font-mono text-[clamp(1.8rem,3vw,2.35rem)] font-medium leading-none tracking-[-0.05em] text-ink">
                      {formatMad(offerComparison.spreadCentimes)}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-muted">
                      {formatOfferCount(offerComparison.offers.length)} recorded
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={13} strokeWidth={1.75} aria-hidden="true" />
                    Checked {formatObservationDate(detail.checked)}
                  </span>
                  <span>
                    {detail.mode === 'demo' ? 'Demo data' : 'Approved catalogue mode'}
                  </span>
                </div>
              </div>
            </div>

            {detail.mode === 'demo' && (
              <div
                role="note"
                className="mt-5 flex flex-col gap-1.5 rounded-[4px] border border-accent/40 bg-white px-4 py-3.5 text-sm leading-relaxed text-ink/75 sm:flex-row sm:items-center sm:gap-3"
              >
                <span className="tech-label shrink-0 text-[10px] text-accent-pressed">Demo data</span>
                <span>
                  Fictional shops and prices from the demo catalogues. No live retailer is connected
                  and retailer links are disabled.
                </span>
              </div>
            )}

            <section aria-labelledby="retailer-comparison-heading" className="mt-10 md:mt-12">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="tech-label text-[10px] text-muted">Retailer comparison</p>
                  <h2
                    id="retailer-comparison-heading"
                    className="mt-2 font-display text-[clamp(1.7rem,3vw,2.25rem)] font-semibold tracking-[-0.04em] text-ink"
                  >
                    Offers for this variant
                  </h2>
                </div>
                <p className="font-mono text-[11px] text-ink/65">
                  {formatOfferCount(offerComparison.offers.length)}
                </p>
              </div>

              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink/65">
                Each row is a retailer offer recorded for this exact model, storage/configuration
                and condition. Every offer tied at the lowest price is marked.
              </p>

              {offerComparison.offers.length === 0 ? (
                <div className="mt-5 rounded-[4px] border border-line bg-white p-6">
                  <p className="text-sm leading-relaxed text-ink/65">
                    No offers are recorded for this variant yet.
                  </p>
                </div>
              ) : (
                <div className="mt-5 overflow-hidden rounded-[4px] border border-line bg-white">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] border-collapse text-left">
                      <caption className="sr-only">
                        Retailer offers for {detail.model} {detail.variant}, {detail.condition}{' '}
                        condition
                      </caption>
                      <thead className="border-b border-line bg-paper/60">
                        <tr className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                          <th scope="col" className="px-4 py-3 font-medium md:px-5">
                            Shop
                          </th>
                          <th scope="col" className="px-4 py-3 font-medium md:px-5">
                            Price
                          </th>
                          <th scope="col" className="px-4 py-3 font-medium md:px-5">
                            Condition
                          </th>
                          <th scope="col" className="px-4 py-3 font-medium md:px-5">
                            Observed
                          </th>
                          <th scope="col" className="px-4 py-3 font-medium md:px-5">
                            Difference
                          </th>
                          <th scope="col" className="px-4 py-3 font-medium md:px-5">
                            Retailer
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {offerComparison.offers.map((offer, index) => (
                          <tr
                            key={`${offer.shop}-${offer.observed_at}-${index}`}
                            className={offer.isLowest ? 'bg-success/[0.055]' : undefined}
                          >
                            <th scope="row" className="px-4 py-4 align-top md:px-5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-semibold text-ink">{offer.shop}</span>
                                {offer.isLowest && (
                                  <span className="rounded-[3px] border border-success/30 bg-white px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.1em] text-success">
                                    Lowest
                                  </span>
                                )}
                              </div>
                            </th>
                            <td className="whitespace-nowrap px-4 py-4 align-top font-mono text-sm font-medium text-ink md:px-5">
                              {formatMad(offer.centimes)}
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 align-top text-sm text-ink/75 md:px-5">
                              {detail.condition === 'new' ? 'New' : 'Used'}
                            </td>
                            <td className="px-4 py-4 align-top text-sm text-ink/75 md:px-5">
                              <time dateTime={offer.observed_at}>
                                {formatObservationDate(offer.observed_at)}
                              </time>
                            </td>
                            <td
                              className={`whitespace-nowrap px-4 py-4 align-top font-mono text-xs md:px-5 ${
                                offer.isLowest ? 'text-success' : 'text-muted'
                              }`}
                            >
                              {offer.isLowest
                                ? 'Lowest price'
                                : `+${formatMad(offer.differenceCentimes)} vs lowest`}
                            </td>
                            <td className="px-4 py-4 align-top md:px-5">
                              {isApprovedOfferUrl(offer.url) ? (
                                <a
                                  href={offer.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-sm font-semibold text-ink underline decoration-ink/25 underline-offset-4 transition-colors hover:text-accent-hover"
                                >
                                  Visit shop
                                  <ArrowUpRight size={14} strokeWidth={2} aria-hidden="true" />
                                </a>
                              ) : (
                                <span className="text-xs leading-relaxed text-muted">
                                  {detail.mode === 'demo'
                                    ? 'Demo offer — no link'
                                    : 'No approved link'}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="border-t border-line px-4 py-3 text-xs leading-relaxed text-muted md:px-5">
                    Retailer links open only approved HTTPS URLs. Always confirm the current price
                    and availability on the retailer page before buying.
                  </p>
                </div>
              )}
            </section>

            <section aria-labelledby="price-history-heading" className="mt-12">
              <div>
                <p className="tech-label text-[10px] text-muted">
                  Price history · Recorded observations
                </p>
                <h2
                  id="price-history-heading"
                  className="mt-2 font-display text-[clamp(1.7rem,3vw,2.25rem)] font-semibold tracking-[-0.04em] text-ink"
                >
                  Price observations over time
                </h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink/65">
                  This history shows prices recorded when someone searched for this variant on
                  PrixMaroc. It is not continuous market tracking and not verified historical
                  market prices. Missing checks stay missing.
                </p>
              </div>

              {historyState.status === 'loading' && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mt-5 rounded-[4px] border border-line bg-white p-5 md:p-6"
                >
                  <p className="tech-label text-[10px] text-muted">Loading price history…</p>
                  <div aria-hidden="true" className="mt-4 space-y-3">
                    <div className="h-16 w-full animate-pulse rounded-[2px] bg-paper/70" />
                    <div className="h-56 w-full animate-pulse rounded-[2px] bg-paper/70" />
                  </div>
                </div>
              )}

              {historyState.status === 'error' && (
                <div
                  role="alert"
                  className="mt-5 rounded-[4px] border border-accent/40 bg-white p-6 md:p-8"
                >
                  <p className="tech-label text-[10px] text-accent-pressed">History request failed</p>
                  <h3 className="mt-3 font-display text-2xl font-semibold tracking-[-0.035em] text-ink">
                    Could not load price history.
                  </h3>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink/65">
                    {errorMessage(historyState.error)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setHistoryAttempt((attempt) => attempt + 1)}
                    className="btn btn-dark mt-5"
                  >
                    Try again
                  </button>
                </div>
              )}

              {historyState.status === 'success' && historySummary && (
                <>
                  {historySummary.min && historySummary.max && historySummary.latest && (
                    <dl className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                      <div className="rounded-[4px] border border-line bg-white p-4">
                        <dt className="tech-label flex items-center gap-2 text-[10px] text-muted">
                          <TrendingDown size={14} strokeWidth={1.75} aria-hidden="true" />
                          Lowest recorded
                        </dt>
                        <dd className="mt-2 font-mono text-xl font-medium tracking-[-0.04em] text-ink">
                          {formatMad(historySummary.min.centimes)}
                        </dd>
                        <dd className="mt-1.5 text-xs leading-relaxed text-muted">
                          {historySummary.min.shop} ·{' '}
                          {formatObservationDate(historySummary.min.observed_at)}
                        </dd>
                      </div>
                      <div className="rounded-[4px] border border-line bg-white p-4">
                        <dt className="tech-label flex items-center gap-2 text-[10px] text-muted">
                          <TrendingUp size={14} strokeWidth={1.75} aria-hidden="true" />
                          Highest recorded
                        </dt>
                        <dd className="mt-2 font-mono text-xl font-medium tracking-[-0.04em] text-ink">
                          {formatMad(historySummary.max.centimes)}
                        </dd>
                        <dd className="mt-1.5 text-xs leading-relaxed text-muted">
                          {historySummary.max.shop} ·{' '}
                          {formatObservationDate(historySummary.max.observed_at)}
                        </dd>
                      </div>
                      <div className="rounded-[4px] border border-line bg-white p-4">
                        <dt className="tech-label flex items-center gap-2 text-[10px] text-muted">
                          <CheckCircle2 size={14} strokeWidth={1.75} aria-hidden="true" />
                          Latest price
                        </dt>
                        <dd className="mt-2 font-mono text-xl font-medium tracking-[-0.04em] text-ink">
                          {formatMad(historySummary.latest.lowest.centimes)}
                        </dd>
                        <dd className="mt-1.5 text-xs leading-relaxed text-muted">
                          Lowest at last check ·{' '}
                          {historySummary.latest.tiedShops.join(', ')} ·{' '}
                          {formatObservationDate(historySummary.latest.observedAt)}
                        </dd>
                      </div>
                      <div className="rounded-[4px] border border-line bg-white p-4">
                        <dt className="tech-label flex items-center gap-2 text-[10px] text-muted">
                          <History size={14} strokeWidth={1.75} aria-hidden="true" />
                          Recorded checks
                        </dt>
                        <dd className="mt-2 font-mono text-xl font-medium tracking-[-0.04em] text-ink">
                          {historySummary.checkCount}
                        </dd>
                        <dd className="mt-1.5 text-xs leading-relaxed text-muted">
                          {historySummary.observationCount} readings across{' '}
                          {historySummary.shops.length}{' '}
                          {historySummary.shops.length === 1 ? 'retailer' : 'retailers'}
                        </dd>
                      </div>
                    </dl>
                  )}

                  <div className="mt-4">
                    <PriceHistoryChart observations={historyState.data} />
                  </div>
                </>
              )}
            </section>
          </>
        ) : null}
      </div>
    </section>
  )
}
