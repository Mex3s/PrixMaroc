import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { CATEGORY_META } from '../data/categories'
import { usePageTitle } from '../hooks/usePageTitle'
import { isCategory, isCondition, validateSearchQuery } from '../utils/search'

const labelClass = 'font-mono text-[10px] uppercase tracking-[0.14em] text-muted'
const valueClass = 'mt-1.5 font-display text-xl font-semibold tracking-[-0.025em] text-ink'

/**
 * Review gate for Phase 3. The homepage form passes a real URL contract, but
 * the results UI and the /api/search request are deliberately deferred to
 * Phase 4. Nothing on this page contacts the backend.
 */
export default function SearchPendingPage() {
  usePageTitle('Search · PrixMaroc')
  const [searchParams] = useSearchParams()

  const query = (searchParams.get('q') ?? '').trim()
  const rawCategory = searchParams.get('category')
  const category = isCategory(rawCategory) ? rawCategory : null
  const rawCondition = searchParams.get('condition')
  const condition = isCondition(rawCondition) ? rawCondition : 'all'
  const validationError = query ? validateSearchQuery(query) : null
  const hasRequest = Boolean(query || category)

  const conditionLabel = condition === 'all' ? 'All conditions' : condition === 'new' ? 'New' : 'Used'
  const categoryLabel = category
    ? CATEGORY_META[category].label
    : rawCategory
      ? `Unsupported (${rawCategory})`
      : 'Not selected'

  return (
    <section className="bg-paper text-ink">
      <div className="shell py-16 md:py-24">
        <div className="max-w-3xl">
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="h-1.5 w-1.5 bg-accent" />
            <span className="tech-label text-muted">
              {validationError
                ? 'Search route · Input check'
                : hasRequest
                  ? 'Search route · Phase 4 review gate'
                  : 'Search route · No query yet'}
            </span>
          </div>

          {validationError ? (
            <>
              <h1 className="mt-6 font-display text-[clamp(2.4rem,5.8vw,4.8rem)] font-semibold uppercase leading-[0.92] tracking-[-0.05em]">
                That search needs
                <br />
                another look.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-ink/65">
                {validationError} No request was sent to the backend, so no price observations were
                recorded.
              </p>
            </>
          ) : hasRequest ? (
            <>
              <h1 className="mt-6 font-display text-[clamp(2.4rem,5.8vw,4.8rem)] font-semibold uppercase leading-[0.92] tracking-[-0.05em]">
                Search is wired.
                <br />
                Results come next.
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-relaxed text-ink/65">
                The homepage form validated this request and passed it through the URL. The result
                grid, filters and product cards belong to Phase 4, so nothing was sent to{' '}
                <code className="rounded-[3px] bg-white px-1.5 py-0.5 font-mono text-[13px] text-ink">
                  /api/search
                </code>{' '}
                and no price observations were recorded.
              </p>
            </>
          ) : (
            <>
              <h1 className="mt-6 font-display text-[clamp(2.4rem,5.8vw,4.8rem)] font-semibold uppercase leading-[0.92] tracking-[-0.05em]">
                Start with
                <br />
                a model.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-ink/65">
                This route receives the homepage search. Return to the homepage, enter a product
                name or model, and choose a category. No request was sent to the backend.
              </p>
            </>
          )}

          {hasRequest && !validationError && (
            <dl className="mt-10 grid gap-px overflow-hidden rounded-[4px] border border-line bg-line sm:grid-cols-3">
              <div className="bg-white p-5">
                <dt className={labelClass}>Query</dt>
                <dd className={valueClass}>{query ? `“${query}”` : 'Category browse'}</dd>
              </div>
              <div className="bg-white p-5">
                <dt className={labelClass}>Category</dt>
                <dd className={valueClass}>{categoryLabel}</dd>
              </div>
              <div className="bg-white p-5">
                <dt className={labelClass}>Condition</dt>
                <dd className={valueClass}>{conditionLabel}</dd>
              </div>
            </dl>
          )}

          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/" className="btn btn-dark">
              <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
              Back to homepage
            </Link>
            <Link to="/#search" className="btn btn-outline">
              {validationError || !hasRequest ? 'Go to search' : 'Search another product'}
              <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>

          <p className="mt-8 max-w-2xl border-t border-line pt-5 text-xs leading-relaxed text-muted">
            Phase 3 scope: design system, navigation and homepage. This review gate is replaced by
            the real results page in Phase 4; it is not a search result and shows no product data.
          </p>
        </div>
      </div>
    </section>
  )
}
