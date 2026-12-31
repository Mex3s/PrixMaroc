import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CATEGORY_META } from '../../data/categories'
import type { DemoProduct } from '../../data/demoCatalog'
import { resolveProductMedia } from '../../media/productMedia'
import { formatMad, formatOfferCount } from '../../utils/format'
import { buildSearchUrl } from '../../utils/search'
import { ProductImage } from '../product/ProductImage'

interface ProductCardProps {
  product: DemoProduct
  index: number
}

/**
 * Homepage featured-variant card. It is intentionally not reused for search
 * results, which will use the API's ProductGroup shape.
 */
export function ProductCard({ product, index }: ProductCardProps) {
  const meta = CATEGORY_META[product.category]
  const isNew = product.condition === 'new'
  const media = resolveProductMedia(product.category, product.name)
  const compareHref = buildSearchUrl({
    q: product.query,
    category: product.category,
    condition: product.condition,
  })

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[4px] border border-line bg-white transition-[border-color,transform,box-shadow] duration-300 ease-signal hover:-translate-y-1 hover:border-ink/40 hover:shadow-[0_18px_36px_rgb(16_16_16_/_0.08)]">
      <div className="relative flex h-60 items-center justify-center overflow-hidden border-b border-line bg-paper/60 px-3 pt-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_62%,rgb(255_108_47_/_0.09),transparent_60%)] opacity-0 transition-opacity duration-500 ease-signal group-hover:opacity-100"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-5 bottom-3 h-px bg-gradient-to-r from-transparent via-ink/10 to-transparent"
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
          sizes="(min-width: 1280px) 300px, (min-width: 640px) 45vw, 88vw"
          className="relative h-full w-full object-contain drop-shadow-[0_16px_16px_rgb(16_16_16_/_0.14)] transition-transform duration-500 ease-signal group-hover:-translate-y-1 group-hover:scale-[1.035]"
          wrapperClassName="h-full w-full [&>picture]:size-full"
        />
      </div>

      <div className="flex flex-1 flex-col p-5 md:p-6">
        <div>
          <h3 className="font-display text-[1.45rem] font-semibold leading-tight tracking-[-0.035em] text-ink">
            {product.name}
          </h3>
          <p className="mt-1.5 font-mono text-[12px] leading-relaxed text-muted">{product.variant}</p>
        </div>

        <div className="mt-6 flex items-end justify-between gap-4 border-t border-line pt-5">
          <div>
            <p className="tech-label text-[10px] text-muted">Starting from</p>
            <p className="mt-1.5 font-mono text-[1.3rem] font-medium leading-none tracking-[-0.04em] text-ink">
              {formatMad(product.startingPriceCentimes)}
            </p>
          </div>
          <p className="inline-flex shrink-0 items-center gap-2 pb-0.5 font-mono text-[11px] leading-none text-ink/65">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-success" />
            {formatOfferCount(product.offerCount)}
          </p>
        </div>

        <Link
          to={compareHref}
          className="mt-5 inline-flex min-h-11 items-center justify-between gap-3 rounded-[4px] border border-ink/20 px-3.5 text-sm font-semibold text-ink transition-[background-color,border-color,color] duration-200 ease-signal hover:border-ink hover:bg-ink hover:text-paper focus-visible:bg-ink focus-visible:text-paper"
          aria-label={`Compare prices for ${product.name} ${product.variant}, ${isNew ? 'new' : 'used'}`}
        >
          Compare prices
          <ArrowUpRight
            size={17}
            strokeWidth={1.9}
            aria-hidden="true"
            className="text-accent transition-transform duration-300 ease-signal group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </Link>
      </div>
    </article>
  )
}
