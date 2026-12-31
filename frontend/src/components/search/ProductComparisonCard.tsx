import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CATEGORY_META } from '../../data/categories'
import { useSavedItems } from '../../hooks/useSavedItems'
import { resolveProductMedia } from '../../media/productMedia'
import {
  addSavedProduct,
  removeSavedProduct,
} from '../../services/savedStorage'
import type { Category } from '../../types/api'
import { formatMad, formatOfferCount } from '../../utils/format'
import { buildProductUrl, isApprovedOfferUrl } from '../../utils/product'
import { makeSavedProductId } from '../../utils/saved'
import type { ComparedGroup } from '../../utils/searchFilters'
import { ProductImage } from '../product/ProductImage'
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
  const media = resolveProductMedia(category, group.model)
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
    <article className="group/card relative overflow-hidden rounded-[4px] border border-line bg-white transition-[border-color,box-shadow,transform] duration-300 ease-signal hover:-translate-y-0.5 hover:border-ink/35 hover:shadow-[0_18px_38px_rgb(16_16_16_/_0.08)]">
      <div className="relative flex h-60 items-center justify-center overflow-hidden border-b border-line bg-paper/60 px-3 pt-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_62%,rgb(255_108_47_/_0.1),transparent_60%)] opacity-0 transition-opacity duration-500 ease-signal group-hover/card:opacity-100"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-5 bottom-2 h-px bg-gradient-to-r from-transparent via-ink/10 to-transparent"
        />
        <span className="tech-label absolute left-4 top-4 z-10 text-[10px] text-ink/65">
          {String(index + 1).padStart(2, '0')} / {meta.singular}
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
          sizes="(min-width: 1280px) 420px, (min-width: 640px) 48vw, 88vw"
          className="relative h-full w-full object-contain drop-shadow-[0_14px_16px_rgb(16_16_16_/_0.12)] transition-transform duration-500 ease-signal group-hover/card:scale-[1.03]"
          wrapperClassName="h-full w-full [&>picture]:size-full"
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
