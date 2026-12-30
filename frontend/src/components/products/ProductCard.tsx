import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CATEGORY_META } from '../../data/categories'
import type { DemoProduct } from '../../data/demoCatalog'
import { formatMad, formatOfferCount } from '../../utils/format'
import { buildSearchUrl } from '../../utils/search'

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
  const compareHref = buildSearchUrl({
    q: product.query,
    category: product.category,
    condition: product.condition,
  })

  return (
    <article className="group flex flex-col overflow-hidden rounded-[4px] border border-line bg-white transition-[border-color,transform] duration-300 ease-signal hover:-translate-y-0.5 hover:border-ink/40">
      <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden border-b border-line bg-paper/60 px-5 pb-5 pt-10">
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
          className="h-[152px] w-auto max-w-[82%] object-contain transition-transform duration-500 ease-signal group-hover:scale-[1.045] md:h-[164px]"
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
          className="mt-5 inline-flex min-h-11 items-center justify-between gap-3 rounded-[4px] border border-ink/20 px-3.5 text-sm font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper focus-visible:bg-ink focus-visible:text-paper"
          aria-label={`Compare prices for ${product.name} ${product.variant}, ${isNew ? 'new' : 'used'}`}
        >
          Compare prices
          <ArrowUpRight
            size={17}
            strokeWidth={1.9}
            aria-hidden="true"
            className="text-accent"
          />
        </Link>
      </div>
    </article>
  )
}
