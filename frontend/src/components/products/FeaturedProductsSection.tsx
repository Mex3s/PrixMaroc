import { FEATURED_DEMO_PRODUCTS } from '../../data/demoCatalog'
import { SectionIntro } from '../ui/SectionIntro'
import { ProductCard } from './ProductCard'

export function FeaturedProductsSection() {
  return (
    <section id="featured" aria-labelledby="featured-heading" className="border-t border-line bg-paper text-ink">
      <div className="shell pb-20 pt-8 md:pb-28 md:pt-12 lg:pb-32">
        <SectionIntro
          headingId="featured-heading"
          index="02"
          label="Featured demo variants"
          title={
            <>
              Start with a
              <br />
              known model.
            </>
          }
          description="Four comparable variants from the fictional catalogues. Prices and offer counts are a static snapshot of demo/*.csv — not live retailer data."
        />

        <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-line py-3.5 font-mono text-[10px] uppercase tracking-[0.13em] text-muted md:mt-10">
          <span className="inline-flex items-center gap-2 text-ink">
            <span aria-hidden="true" className="h-1.5 w-1.5 bg-accent" />
            Demo snapshot
          </span>
          <span aria-hidden="true" className="hidden h-3 w-px bg-line sm:block" />
          <span>4 of 7 supported demo variants</span>
          <span aria-hidden="true" className="hidden h-3 w-px bg-line sm:block" />
          <span>No API call on page load</span>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {FEATURED_DEMO_PRODUCTS.map((product, index) => (
            <ProductCard key={product.id} product={product} index={index} />
          ))}
        </div>

        <p className="mt-5 max-w-3xl text-xs leading-relaxed text-muted">
          All featured products, shops and prices are fictional demonstration data. The catalogue
          also contains other iPhone 17 and iPhone 17 Pro variants; matching keeps storage and
          condition separate.
        </p>
      </div>
    </section>
  )
}
