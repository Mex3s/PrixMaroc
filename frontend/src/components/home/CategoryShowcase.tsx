import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CATEGORY_META } from '../../data/categories'
import { buildCategoryUrl } from '../../utils/search'
import { SectionIntro } from '../ui/SectionIntro'

const arrowDark =
  'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border border-ink/20 bg-white/25 text-ink transition-colors group-hover:border-ink group-hover:bg-white'
const arrowLight =
  'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border border-line-dark bg-ink text-paper transition-colors group-hover:border-paper/50 group-hover:bg-graphite'

const textLinkDark =
  'mt-5 inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-ink underline decoration-accent decoration-2 underline-offset-[6px] transition-colors hover:decoration-ink'
const textLinkLight =
  'inline-flex min-h-11 shrink-0 items-center gap-2 self-start text-sm font-semibold text-paper underline decoration-accent decoration-2 underline-offset-[6px] transition-colors hover:decoration-paper'

export function CategoryShowcase() {
  const phone = CATEGORY_META.phone
  const laptop = CATEGORY_META.laptop
  const tv = CATEGORY_META.TV

  const phoneHref = buildCategoryUrl('phone')
  const laptopHref = buildCategoryUrl('laptop')
  const tvHref = buildCategoryUrl('TV')

  return (
    <section id="categories" aria-labelledby="categories-heading" className="bg-paper text-ink">
      <div className="shell py-20 md:py-28 lg:py-32">
        <SectionIntro
          headingId="categories-heading"
          index="01"
          label="Browse by category"
          title={
            <>
              Three categories.
              <br />
              One clear price.
            </>
          }
          description="Start with the product type you need. Every category follows the same like-for-like rules: variants stay separate, offers sort low to high and tied lowest prices are marked."
        />

        <div className="mt-12 grid gap-4 md:mt-14 md:gap-5 lg:grid-cols-12">
          {/* Smartphones */}
          <article className="group relative flex min-h-[520px] flex-col overflow-hidden rounded-[4px] bg-stone p-6 text-ink md:p-8 lg:col-span-7 lg:min-h-[630px]">
            <div className="relative z-10 flex items-start justify-between gap-4">
              <p className="tech-label text-ink/70">01 / Mobile</p>
              <Link to={phoneHref} aria-label="Explore smartphones" className={arrowDark}>
                <ArrowUpRight size={18} strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>

            <h3 className="relative z-10 mt-6 font-display text-[clamp(2.75rem,6.2vw,5.6rem)] font-bold uppercase leading-[0.84] tracking-[-0.055em]">
              <span className="block">Smart</span>
              <span className="block">phones</span>
            </h3>

            <img
              src={phone.image}
              alt={phone.imageAlt}
              width="520"
              height="820"
              loading="lazy"
              decoding="async"
              className="pointer-events-none relative z-0 mx-auto mt-2 w-[48%] max-w-[175px] rotate-[10deg] drop-shadow-[0_26px_28px_rgba(16,16,16,0.22)] transition-transform duration-700 ease-signal group-hover:-translate-y-2 group-hover:rotate-[7deg] md:max-w-[210px] lg:absolute lg:-bottom-7 lg:right-0 lg:mt-0 lg:w-[46%] lg:max-w-[270px] xl:right-5"
            />

            <div className="relative z-10 mt-2 max-w-[19rem] lg:mt-auto lg:max-w-[16rem] lg:pt-36">
              <p className="text-sm leading-relaxed text-ink/70">
                Compare storage and condition separately. A new 256 GB offer never ranks against a
                used one.
              </p>
              <p className="mt-3 font-mono text-[10px] uppercase leading-relaxed tracking-[0.13em] text-ink/70">
                Demo: iPhone 17 · iPhone 17 Pro · Galaxy S25
              </p>
              <Link to={phoneHref} className={textLinkDark}>
                Explore smartphones
                <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          </article>

          {/* Laptops */}
          <article className="group flex min-h-[560px] flex-col overflow-hidden rounded-[4px] bg-ink-raised p-6 text-paper md:p-8 lg:col-span-5 lg:min-h-[630px]">
            <div className="flex items-start justify-between gap-4">
              <p className="tech-label text-paper/60">02 / Compute</p>
              <Link to={laptopHref} aria-label="Explore laptops" className={arrowLight}>
                <ArrowUpRight size={18} strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>

            <h3 className="mt-6 font-display text-[clamp(2.9rem,5.2vw,5.25rem)] font-bold uppercase leading-[0.86] tracking-[-0.055em]">
              Laptops
            </h3>

            <div className="relative my-5 flex flex-1 items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute inset-x-4 bottom-3 h-px bg-gradient-to-r from-transparent via-paper/12 to-transparent"
              />
              <img
                src={laptop.image}
                alt={laptop.imageAlt}
                width="900"
                height="620"
                loading="lazy"
                decoding="async"
                className="relative max-h-[200px] w-auto max-w-full object-contain transition-transform duration-700 ease-signal group-hover:scale-[1.03] lg:max-h-[228px]"
              />
            </div>

            <div className="flex flex-col gap-4 border-t border-line-dark pt-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="max-w-[17rem] text-sm leading-relaxed text-paper/65">
                  One configuration, matched like-for-like: processor, memory, storage and condition
                  stay separate.
                </p>
                <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.13em] text-paper/60">
                  Demo: ThinkPad T14 Gen 3 · Used
                </p>
              </div>
              <Link to={laptopHref} className={textLinkLight}>
                Explore
                <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          </article>

          {/* Televisions */}
          <article className="group grid overflow-hidden rounded-[4px] bg-white text-ink lg:col-span-12 lg:grid-cols-12">
            <div className="flex flex-col p-6 md:p-8 lg:col-span-5 lg:p-10">
              <div className="flex items-start justify-between gap-4">
                <p className="tech-label text-ink/65">03 / Home cinema</p>
                <Link to={tvHref} aria-label="Explore televisions" className={arrowDark}>
                  <ArrowUpRight size={18} strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </div>

              <h3 className="mt-9 font-display text-[clamp(2.75rem,5.2vw,5.25rem)] font-bold uppercase leading-[0.84] tracking-[-0.055em] lg:mt-12">
                <span className="block">Tele</span>
                <span className="block">visions</span>
              </h3>

              <p className="mt-6 max-w-sm text-sm leading-relaxed text-ink/65">
                Compare the same screen size and series. Size and condition stay separate in every
                ranking.
              </p>
              <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.13em] text-ink/65">
                Demo: Samsung 55DU7000 · 55 in
              </p>
              <Link to={tvHref} className={textLinkDark}>
                Explore televisions
                <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>

            <div className="relative flex min-h-[250px] items-center justify-center overflow-hidden bg-paper-deep p-5 sm:min-h-[320px] md:p-8 lg:col-span-7 lg:min-h-[440px] lg:p-10">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-6 right-2 select-none font-display text-[9rem] font-bold leading-none tracking-[-0.08em] text-ink/[0.055] md:text-[14rem] lg:text-[17rem]"
              >
                55
              </span>
              <span className="absolute left-5 top-5 font-mono text-[10px] uppercase tracking-[0.14em] text-ink/70 md:left-8 md:top-8">
                Screen / 55 in
              </span>
              <img
                src={tv.image}
                alt={tv.imageAlt}
                width="980"
                height="620"
                loading="lazy"
                decoding="async"
                className="relative w-full max-w-[560px] drop-shadow-[0_24px_28px_rgba(16,16,16,0.22)] transition-transform duration-700 ease-signal group-hover:scale-[1.025]"
              />
            </div>
          </article>
        </div>
      </div>
    </section>
  )
}
