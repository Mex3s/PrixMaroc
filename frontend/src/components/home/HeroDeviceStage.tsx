import phoneImage from '../../assets/devices/phone.svg'
import { IPHONE_17_256_NEW } from '../../data/demoCatalog'
import { formatMad, formatOfferCount } from '../../utils/format'

/**
 * Hero product stage. Values come from the demo CSV snapshot, not from a
 * network request, so viewing the homepage never writes price history.
 */
export function HeroDeviceStage() {
  const product = IPHONE_17_256_NEW

  return (
    <div className="group relative mx-auto w-full max-w-[340px] sm:max-w-[400px] lg:max-w-[440px]">
      <div className="relative aspect-[5/5.4] overflow-hidden rounded-[6px] border border-line-dark bg-ink-raised">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-2.5 bg-[repeating-linear-gradient(90deg,var(--color-line-dark)_0,var(--color-line-dark)_1px,transparent_1px,transparent_14px)] opacity-80"
        />
        <p className="absolute left-5 top-6 font-mono text-[10px] uppercase tracking-[0.16em] text-paper/60">
          Fig. 01 <span className="mx-1.5 text-paper/60">/</span> Smartphone
        </p>
        <p className="absolute right-5 top-6 font-mono text-[10px] uppercase tracking-[0.16em] text-paper/60">
          Demo / MAD
        </p>

        <div
          aria-hidden="true"
          className="absolute left-1/2 top-[48%] aspect-square w-[82%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-paper/[0.06]"
        />
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-[48%] aspect-square w-[60%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-paper/10"
        />

        <img
          src={phoneImage}
          alt="Illustration of a modern smartphone showing a price comparison screen"
          width="520"
          height="820"
          className="absolute left-1/2 top-[52%] w-[53%] max-w-[248px] -translate-x-1/2 -translate-y-1/2 -rotate-[8deg] drop-shadow-[0_28px_36px_rgba(0,0,0,0.5)] transition-transform duration-700 ease-signal group-hover:-translate-y-[51%] group-hover:-rotate-[5deg]"
        />

        <div className="absolute inset-x-4 bottom-4 rounded-[4px] border border-line-dark bg-ink/95 p-4 sm:inset-x-5 sm:bottom-5">
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-paper/60">
              Lowest demo offer
            </p>
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-paper/65">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-success-bright" />
              {formatOfferCount(product.offerCount)}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-1.5">
            <div>
              <p className="font-display text-lg font-semibold leading-tight tracking-[-0.025em] text-paper sm:text-xl">
                {product.name} <span className="text-paper/60">/ {product.variant}</span>
              </p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-paper/60">
                New · Fictional catalogue data
              </p>
            </div>
            <p className="shrink-0 font-mono text-[1.35rem] font-medium leading-none tracking-[-0.04em] text-accent sm:text-2xl">
              {formatMad(product.startingPriceCentimes)}
            </p>
          </div>
        </div>
      </div>

      <p className="mt-3 flex items-center justify-between gap-3 font-mono text-[10px] uppercase tracking-[0.13em] text-paper/60">
        <span>Static CSV snapshot</span>
        <span>No API request on page view</span>
      </p>
    </div>
  )
}
