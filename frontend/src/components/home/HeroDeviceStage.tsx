import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import {
  FEATURED_DEMO_PRODUCTS,
  IPHONE_17_256_NEW,
  type DemoProduct,
} from '../../data/demoCatalog'
import { resolveProductMedia } from '../../media/productMedia'
import type { Category } from '../../types/api'
import { formatMad, formatOfferCount } from '../../utils/format'
import { ProductImage } from '../product/ProductImage'

const HeroShowcase3D = lazy(() => import('./HeroShowcase3D'))

const SHOWCASE_PRODUCTS: readonly DemoProduct[] = [
  IPHONE_17_256_NEW,
  ...FEATURED_DEMO_PRODUCTS.filter((product) => product.id !== IPHONE_17_256_NEW.id),
]

const TAB_LABELS: Record<string, string> = {
  'iphone-17-256-new': 'iPhone 17',
  'galaxy-s25-128-new': 'Galaxy S25',
  'thinkpad-t14-gen-3-used': 'ThinkPad',
  'samsung-55du7000-new': '55" TV',
}

const CATEGORY_SINGULAR: Record<Category, string> = {
  phone: 'Smartphone',
  laptop: 'Laptop',
  TV: 'Television',
}

interface NetworkInformationLike {
  saveData?: boolean
  effectiveType?: string
}

interface NavigatorWithHints extends Navigator {
  connection?: NetworkInformationLike
  deviceMemory?: number
}

function webGLIsAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas')
    const context =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    if (!context) {
      return false
    }
    context.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

/**
 * Only opt into the WebGL showcase on capable desktop-class devices with a
 * fine pointer, reduced-motion off, no data saver and enough memory/cores.
 * Everything else keeps the instant static illustration.
 */
function canRender3DShowcase(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false
  }
  if (typeof window.matchMedia !== 'function' || typeof WebGLRenderingContext === 'undefined') {
    return false
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return false
  }
  if (!window.matchMedia('(min-width: 1024px) and (pointer: fine)').matches) {
    return false
  }

  const nav = navigator as NavigatorWithHints
  if (nav.connection?.saveData) {
    return false
  }
  if (nav.connection?.effectiveType && ['slow-2g', '2g'].includes(nav.connection.effectiveType)) {
    return false
  }
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 4) {
    return false
  }
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency < 4) {
    return false
  }

  return webGLIsAvailable()
}

class ShowcaseErrorBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onError()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

function ZelligeStar({ className = '' }: { className?: string }) {
  const points: string[] = []
  for (let index = 0; index < 16; index += 1) {
    const radius = index % 2 === 0 ? 50 : 27
    const angle = (Math.PI / 8) * index - Math.PI / 2
    points.push(`${(50 + Math.cos(angle) * radius).toFixed(2)},${(50 + Math.sin(angle) * radius).toFixed(2)}`)
  }
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className} fill="none">
      <polygon points={points.join(' ')} stroke="currentColor" strokeWidth="0.6" />
      <polygon
        points={points
          .map((pair) => {
            const [x, y] = pair.split(',').map(Number)
            return `${(50 + (x! - 50) * 0.55).toFixed(2)},${(50 + (y! - 50) * 0.55).toFixed(2)}`
          })
          .join(' ')}
        stroke="currentColor"
        strokeWidth="0.5"
      />
    </svg>
  )
}

/**
 * Hero product stage.
 *
 * Values come from the demo CSV snapshot, not from a network request, so
 * viewing the homepage never writes price history. The static illustration is
 * rendered immediately; on capable desktops a lazily imported R3F scene fades
 * in over it and follows the cursor with damping.
 */
export function HeroDeviceStage() {
  const [selectedId, setSelectedId] = useState(IPHONE_17_256_NEW.id)
  const [threeState, setThreeState] = useState<'off' | 'loading' | 'live'>('off')
  const [inView, setInView] = useState(true)
  const [tabVisible, setTabVisible] = useState(true)
  const stageRef = useRef<HTMLDivElement>(null)
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const pointerRef = useRef({ x: 0, y: 0 })

  const selectedIndex = Math.max(
    0,
    SHOWCASE_PRODUCTS.findIndex((product) => product.id === selectedId),
  )
  const product = SHOWCASE_PRODUCTS[selectedIndex] ?? IPHONE_17_256_NEW
  const media = useMemo(
    () => resolveProductMedia(product.category, product.name),
    [product.category, product.name],
  )

  /* ---- Decide whether this device should attempt the 3D layer ---- */
  useEffect(() => {
    let cancelled = false
    const enable = () => {
      if (cancelled || !canRender3DShowcase()) {
        return
      }
      setThreeState((previous) => (previous === 'off' ? 'loading' : previous))
    }

    // Defer the capability probe until after first paint so the static hero
    // stays the LCP element and interactive immediately.
    const frame = window.requestAnimationFrame(enable)
    // Re-check when the user toggles reduced motion or resizes below desktop.
    const motionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce), (max-width: 1023px), (pointer: coarse)')
        : null
    const handleMotionChange = () => {
      if (motionQuery?.matches) {
        setThreeState('off')
      } else {
        enable()
      }
    }
    motionQuery?.addEventListener?.('change', handleMotionChange)

    return () => {
      cancelled = true
      window.cancelAnimationFrame(frame)
      motionQuery?.removeEventListener?.('change', handleMotionChange)
    }
  }, [])

  /* ---- Pause the render loop offscreen or in a hidden tab ---- */
  useEffect(() => {
    const node = stageRef.current
    if (!node || typeof IntersectionObserver !== 'function') {
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        setInView(Boolean(entry?.isIntersecting))
      },
      { rootMargin: '120px 0px', threshold: 0.05 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const handleVisibility = () => setTabVisible(document.visibilityState !== 'hidden')
    handleVisibility()
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  const handleReady = useCallback(() => setThreeState('live'), [])
  const handleFailure = useCallback(() => setThreeState('off'), [])

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (threeState !== 'live') {
      return
    }
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) {
      return
    }
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    const y = ((event.clientY - rect.top) / rect.height) * 2 - 1
    pointerRef.current.x = Math.max(-1, Math.min(1, x))
    pointerRef.current.y = Math.max(-1, Math.min(1, y))
  }

  function handlePointerLeave() {
    pointerRef.current.x = 0
    pointerRef.current.y = 0
  }

  function selectProduct(index: number) {
    const next = SHOWCASE_PRODUCTS[(index + SHOWCASE_PRODUCTS.length) % SHOWCASE_PRODUCTS.length]
    if (next) {
      setSelectedId(next.id)
    }
  }

  function handleTabKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % SHOWCASE_PRODUCTS.length
    else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + SHOWCASE_PRODUCTS.length) % SHOWCASE_PRODUCTS.length
    } else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = SHOWCASE_PRODUCTS.length - 1

    if (nextIndex === null) {
      return
    }
    event.preventDefault()
    selectProduct(nextIndex)
    tabRefs.current[nextIndex]?.focus()
  }

  const isLive = threeState === 'live'
  const show3DLayer = threeState === 'loading' || threeState === 'live'

  return (
    <div className="mx-auto w-full max-w-[340px] sm:max-w-[400px] lg:max-w-[440px]">
      {/* Product selector — static demo variants only, no API calls. */}
      <div className="mb-2.5 flex items-center justify-between gap-3 px-0.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-paper/55">
          Demo showcase
        </p>
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-paper/45">
          {String(selectedIndex + 1).padStart(2, '0')} / {String(SHOWCASE_PRODUCTS.length).padStart(2, '0')}
        </p>
      </div>
      <div
        role="tablist"
        aria-label="Demo product showcase"
        className="mb-3 grid grid-cols-2 min-[400px]:grid-cols-4 gap-1 rounded-[5px] border border-line-dark bg-ink p-1"
      >
        {SHOWCASE_PRODUCTS.map((item, index) => {
          const selected = item.id === product.id
          return (
            <button
              key={item.id}
              ref={(element) => {
                tabRefs.current[index] = element
              }}
              type="button"
              role="tab"
              id={`hero-showcase-tab-${item.id}`}
              aria-selected={selected}
              aria-controls="hero-showcase-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => setSelectedId(item.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={`inline-flex min-h-9 items-center justify-center rounded-[3px] px-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] transition-[background-color,color,transform] duration-200 ease-signal active:scale-[0.97] ${
                selected
                  ? 'bg-paper text-ink'
                  : 'text-paper/60 hover:bg-ink-raised hover:text-paper'
              }`}
            >
              {TAB_LABELS[item.id] ?? item.name}
            </button>
          )
        })}
      </div>

      <div
        ref={stageRef}
        id="hero-showcase-panel"
        role="tabpanel"
        aria-labelledby={`hero-showcase-tab-${product.id}`}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="group/stage relative min-h-[410px] aspect-[5/5.4] overflow-hidden rounded-[6px] border border-line-dark bg-ink-raised shadow-[0_30px_60px_rgb(0_0_0_/_0.35)]"
        data-showcase-mode={isLive ? '3d' : 'static'}
      >
        {/* Stage atmosphere */}
        <div aria-hidden="true" className="hero-stage-grid pointer-events-none absolute inset-0" />
        <div aria-hidden="true" className="hero-noise pointer-events-none absolute inset-0 opacity-40" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[43%] h-[62%] w-[86%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgb(255_108_47_/_0.24),rgb(255_108_47_/_0.05)_48%,transparent_70%)] blur-[2px] transition-opacity duration-700 group-hover/stage:opacity-100"
        />
        {/* Dune horizon */}
        <svg
          aria-hidden="true"
          viewBox="0 0 440 240"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] w-full"
        >
          <path
            d="M0 150 C 80 108, 150 140, 224 156 C 300 172, 366 128, 440 104 L440 240 L0 240 Z"
            fill="rgb(255 108 47 / 0.07)"
          />
          <path
            d="M0 186 C 92 152, 162 188, 240 198 C 318 208, 380 176, 440 160 L440 240 L0 240 Z"
            fill="rgb(235 233 225 / 0.045)"
          />
          <path
            d="M0 150 C 80 108, 150 140, 224 156 C 300 172, 366 128, 440 104"
            fill="none"
            stroke="rgb(255 138 77 / 0.35)"
            strokeWidth="1"
          />
        </svg>

        {/* Concentric orbit rings (wrapper centers; inner elements rotate) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[43%] aspect-square w-[88%] -translate-x-1/2 -translate-y-1/2"
        >
          <div className="hero-orbit absolute inset-0 rounded-full border border-dashed border-paper/[0.11]" />
          <div className="absolute inset-[11%] rounded-full border border-paper/[0.07]" />
          <div className="hero-orbit-reverse absolute inset-[24%] rounded-full border border-dotted border-accent/25" />
          <ZelligeStar className="absolute inset-[34%] text-paper/[0.1]" />
        </div>

        {/* Top chrome */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 pt-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-paper/60">
            Fig. {String(selectedIndex + 1).padStart(2, '0')}{' '}
            <span className="mx-1 text-paper/35">/</span> {CATEGORY_SINGULAR[product.category]}
          </p>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-paper/60">
            {isLive ? 'Interactive 3D' : 'Demo / MAD'}
          </p>
        </div>

        {/* Editorial top sheen */}
        <div
          aria-hidden="true"
          className="hero-sheen pointer-events-none absolute inset-0 z-10 mix-blend-screen opacity-70"
        />

        {/* Product visual: static illustration (instant) + optional 3D */}
        <div className="pointer-events-none absolute inset-x-0 bottom-[39%] top-[12%] lg:bottom-[29%] lg:top-[9%] z-10 flex items-center justify-center">
          <div
            className={`relative flex h-full w-full items-center justify-center transition-[opacity,transform] duration-500 ease-signal ${
              isLive ? 'scale-[1.04] opacity-0' : 'opacity-100'
            }`}
          >
              <div
                key={product.id}
                className="showcase-enter flex h-full w-full items-center justify-center"
              >
                {product.category === 'phone' ? (
                  <ProductImage
                    media={media}
                    sizes="(min-width: 1024px) 280px, 220px"
                    priority
                    className="phone-float h-full w-auto max-w-full object-contain drop-shadow-[0_34px_34px_rgb(0_0_0_/_0.55)]"
                    wrapperClassName="h-full max-w-full justify-center [&>picture]:h-full"
                  />
                ) : (
                  <ProductImage
                    media={media}
                    sizes="(min-width: 1024px) 400px, 300px"
                    priority
                    className="w-[94%] max-w-full object-contain drop-shadow-[0_34px_34px_rgb(0_0_0_/_0.55)]"
                    wrapperClassName="w-full max-w-full justify-center"
                  />
                )}
              </div>
          </div>

          {show3DLayer && (
            <div
              aria-hidden="true"
              data-testid="hero-showcase-3d"
              className={`absolute inset-0 z-20 drop-shadow-[0_16px_12px_rgb(0_0_0_/_0.55)] transition-opacity duration-700 ease-signal ${
                isLive ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <ShowcaseErrorBoundary onError={handleFailure}>
                <Suspense fallback={null}>
                  <HeroShowcase3D
                    category={product.category}
                    pointerRef={pointerRef}
                    active={inView && tabVisible && isLive}
                    onReady={handleReady}
                    onFailure={handleFailure}
                  />
                </Suspense>
              </ShowcaseErrorBoundary>
            </div>
          )}
        </div>

        {/* Spec chip */}
        <div className="pointer-events-none absolute right-5 top-11 z-20">
            <span
              key={`${product.id}-chip`}
              className="inline-flex items-center gap-1.5 rounded-[3px] border border-line-dark bg-ink/80 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-paper/70 backdrop-blur-sm"
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  product.condition === 'new' ? 'bg-success-bright' : 'bg-accent'
                }`}
              />
              {product.condition === 'new' ? 'New' : 'Used'} · {product.variant}
            </span>
        </div>

        {/* Offer panel */}
        <div className="absolute inset-x-4 bottom-4 z-30 rounded-[4px] border border-line-dark bg-ink/95 p-3 sm:p-4 backdrop-blur-sm sm:inset-x-5 sm:bottom-5">
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-paper/60">
              Lowest demo offer
            </p>
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-paper/65">
              <span aria-hidden="true" className="h-1.5 w-1.5 animate-none rounded-full bg-success-bright" />
              {formatOfferCount(product.offerCount)}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-1.5">
            <div className="min-w-0">
                <p
                  key={product.id}
                  className="showcase-enter font-display text-lg font-semibold leading-tight tracking-[-0.025em] text-paper sm:text-xl"
                >
                  {product.name} <span className="text-paper/60">/ {product.variant}</span>
                </p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-paper/60">
                {product.condition === 'new' ? 'New' : 'Used'} · Fictional catalogue data
              </p>
            </div>
              <p
                key={`${product.id}-price`}
                className="shrink-0 font-mono text-[1.35rem] font-medium leading-none tracking-[-0.04em] text-accent sm:text-2xl"
              >
                {formatMad(product.startingPriceCentimes)}
              </p>
          </div>
        </div>
      </div>

    </div>
  )
}
