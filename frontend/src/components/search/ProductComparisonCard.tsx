import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CATEGORY_META } from '../../data/categories'
import { useSavedItems } from '../../hooks/useSavedItems'
import {
  addSavedProduct,
  removeSavedProduct,
} from '../../services/savedStorage'
import type { Category } from '../../types/api'
import { formatMad, formatOfferCount } from '../../utils/format'
import { buildProductUrl, isApprovedOfferUrl } from '../../utils/product'
import { makeSavedProductId } from '../../utils/saved'
import type { ComparedGroup } from '../../utils/searchFilters'
import { BookmarkButton } from '../saved/BookmarkButton'

interface ProductComparisonCardProps {
  group: ComparedGroup
  category: Category
  index: number
  returnTo: string
  /** Timestamp of the search response that supplied these prices. */
  checkedAt: string
}

export function ProductComparisonCard({
  group,
  category,
  index,
  returnTo,
  checkedAt,
}: ProductComparisonCardProps) {
  const meta = CATEGORY_META[category]
  const isNew = group.condition === 'new'
  const savedItems = useSavedItems()
  const savedProductId = makeSavedProductId(category, group.key)
  const isSaved = savedItems.data.products.some(
    (product) => product.id === savedProductId,
  )

  function saveProduct() {
    return addSavedProduct({
      category,
      key: group.key,
      model: group.model,
      variant: group.variant,
      condition: group.condition,
      lastPriceCentimes: group.startingPriceCentimes,
      lastPriceObservedAt: checkedAt,
    })
  }

  function removeProduct() {
    return removeSavedProduct(savedProductId)
  }

  return (
    <article className="relative overflow-hidden rounded-[4px] border border-line bg-white transition-[border-color] duration-300 ease-signal hover:border-ink/35">
      <div className="relative flex h-44 items-center justify-center overflow-hidden border-b border-line bg-paper/60 px-5 pb-4 pt-11">
        <span className="tech-label absolute left-4 top-4 text-[10px] text-ink/65">
          {String(index + 1).padStart(2, '0')} / {meta.singular}
        </span>
        <span
          className={`absolute right-4 top-3.5 rounded-[3px] px-2 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.1em] ${
            isNew ? 'border border-ink/15 bg-white text-ink' : 'bg-ink text-paper'
          }`}
        >
          {isNew ? 'New' : 'Used'}
        </span>

        <img
          src={meta.image}
          alt={meta.imageAlt}
          width={meta.width}
          height={meta.height}
          loading="lazy"
          decoding="async"
          className="h-[124px] w-auto max-w-[72%] object-contain md:h-[136px]"
        />

        <div className="absolute bottom-3 right-3 z-10">
          <BookmarkButton
            saved={isSaved}
            itemLabel={`${group.model} ${group.variant} (${group.condition})`}
            onSave={saveProduct}
            onRemove={removeProduct}
          />
        </div>
      </div>

      <div className="p-5 md:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-display text-[1.45rem] font-semibold leading-tight tracking-[-0.035em] text-ink">
              <Link
                to={buildProductUrl(group.key, category)}
                state={{ from: returnTo }}
                aria-label={`View product details for ${group.model} ${group.variant} ${group.condition}`}
                className="after:absolute after:inset-0 after:z-[1] after:content-[''] hover:underline hover:decoration-ink/30 hover:underline-offset-4"
              >
                {group.model}
              </Link>
            </h2>
            <p className="mt-1.5 font-mono text-[12px] leading-relaxed text-muted">{group.variant}</p>
          </div>
          <p className="inline-flex shrink-0 items-center gap-2 pt-0.5 font-mono text-[11px] leading-none text-ink/65">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-success" />
            {formatOfferCount(group.offers.length)}
          </p>
        </div>

        <div className="mt-5 flex items-end justify-between gap-4 border-t border-line pt-4">
          <div>
            <p className="tech-label text-[10px] text-muted">Starting from</p>
            <p className="mt-1.5 font-mono text-[1.4rem] font-medium leading-none tracking-[-0.04em] text-ink">
              {formatMad(group.startingPriceCentimes)}
            </p>
          </div>
          <p className="pb-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
            {meta.label}
          </p>
        </div>

        <div className="mt-5 border-t border-line pt-4">
          <p className="tech-label text-[10px] text-muted">Shop comparison</p>
          <ul className="mt-2 divide-y divide-line">
            {group.offers.map((offer, offerIndex) => (
              <li
                key={`${group.key}-${offer.shop}-${offerIndex}`}
                className={`grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-4 ${
                  offer.isLowest ? 'bg-success/[0.055] px-2.5' : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-ink">{offer.shop}</span>
                    {offer.isLowest && (
                      <span className="rounded-[3px] border border-success/30 bg-white px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.1em] text-success">
                        Lowest
                      </span>
                    )}
                  </div>
                  <p className="mt-1 break-words text-xs leading-relaxed text-muted">
                    {offer.title}
                  </p>
                  {isApprovedOfferUrl(offer.url) && (
                    <a
                      href={offer.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative z-10 mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-ink underline decoration-ink/25 underline-offset-2 transition-colors hover:text-accent-hover"
                    >
                      View offer
                      <ArrowUpRight size={13} strokeWidth={2} aria-hidden="true" />
                    </a>
                  )}
                </div>

                <div className="flex items-baseline justify-between gap-3 sm:flex-col sm:items-end sm:justify-center sm:gap-1">
                  <span className="font-mono text-[13px] font-medium leading-none text-ink">
                    {formatMad(offer.centimes)}
                  </span>
                  <span
                    className={`font-mono text-[10px] leading-none ${
                      offer.isLowest ? 'text-success' : 'text-muted'
                    }`}
                  >
                    {offer.isLowest
                      ? 'Lowest price'
                      : `+${formatMad(offer.differenceCentimes)} vs lowest`}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">
          <span className="tech-label text-[10px] text-ink/70">Open product details</span>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
            Compare history
            <ArrowUpRight size={13} strokeWidth={2} aria-hidden="true" />
          </span>
        </div>
      </div>
    </article>
  )
}
