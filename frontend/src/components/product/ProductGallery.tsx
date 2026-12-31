import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import type { ResolvedProductMedia } from '../../media/productMedia'
import { ProductImage } from './ProductImage'

interface ProductGalleryProps {
  media: ResolvedProductMedia
  model: string
  variant: string
  condition: 'new' | 'used'
  singular: string
  /** Category-level fallback when the direct link has no category. */
  unavailableNote?: string
}

/**
 * Product detail media gallery.
 *
 * - Shows the dedicated product illustration when the model has registered
 *   artwork, otherwise the category fallback (never another product's image).
 * - Multi-view artwork gets thumbnails, arrow-key navigation and a full-size
 *   dialog with focus restore + Escape + scroll lock.
 */
export function ProductGallery({
  media,
  model,
  variant,
  condition,
  singular,
  unavailableNote,
}: ProductGalleryProps) {
  const views = media.asset?.views ?? []
  const assetId = media.asset?.id ?? null
  // Selection is keyed by asset id so switching to another product naturally
  // falls back to the first view without a setState-in-effect reset.
  const [selection, setSelection] = useState<{ assetId: string | null; index: number }>({
    assetId: null,
    index: 0,
  })
  const [openAssetId, setOpenAssetId] = useState<string | null>(null)
  const triggersRef = useRef<HTMLButtonElement | null>(null)
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const closeRef = useRef<HTMLButtonElement | null>(null)
  const reducedMotion = usePrefersReducedMotion()

  const viewIndex = selection.assetId === assetId ? selection.index : 0
  const lightboxOpen = openAssetId !== null && openAssetId === assetId

  useBodyScrollLock(lightboxOpen)

  const activeView = views[Math.min(viewIndex, Math.max(views.length - 1, 0))]
  const hasMultipleViews = views.length > 1
  const canEnlarge = Boolean(media.asset && activeView)

  const setViewIndex = useCallback(
    (next: number | ((index: number) => number)) => {
      if (views.length === 0) return
      setSelection((previous) => {
        const current = previous.assetId === assetId ? previous.index : 0
        const raw = typeof next === 'function' ? next(current) : next
        return { assetId, index: ((raw % views.length) + views.length) % views.length }
      })
    },
    [assetId, views.length],
  )

  const goTo = useCallback(
    (nextIndex: number) => {
      setViewIndex(nextIndex)
    },
    [setViewIndex],
  )

  function closeLightbox() {
    setOpenAssetId(null)
    triggersRef.current?.focus()
  }

  useEffect(() => {
    if (!lightboxOpen) {
      return
    }

    closeRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpenAssetId(null)
        triggersRef.current?.focus()
        return
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        setViewIndex((index) => index + 1)
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        setViewIndex((index) => index - 1)
      } else if (event.key === 'Tab') {
        // Only one or two focusable controls live in the dialog; keep focus inside.
        const focusable = Array.from(
          dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled])') ?? [],
        )
        if (focusable.length === 0) return
        const first = focusable[0]!
        const last = focusable[focusable.length - 1]!
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [lightboxOpen, setViewIndex])

  const viewLabel = activeView?.label ?? singular

  return (
    <div className="group relative">
      {/* Stage */}
      <div className="relative flex min-h-[20rem] flex-col overflow-hidden rounded-[4px] border border-line bg-white md:min-h-[27rem]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_38%,rgb(255_108_47_/_0.07),transparent_62%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-[radial-gradient(ellipse_at_50%_100%,rgb(16_16_16_/_0.05),transparent_70%)]"
        />
        <div className="relative z-10 flex items-center justify-between gap-3 px-5 pt-5">
          <span className="tech-label text-[10px] text-ink/65">
            {singular}
            {media.asset ? ` / ${media.asset.colorway}` : ''}
          </span>
          <span
            className={`rounded-[3px] px-2 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.1em] ${
              condition === 'new'
                ? 'border border-ink/15 bg-white text-ink'
                : 'bg-ink text-paper'
            }`}
          >
            {condition === 'new' ? 'New' : 'Used'}
          </span>
        </div>

        <div className="relative z-10 flex flex-1 items-center justify-center px-6 py-6 md:px-10">
          {canEnlarge && (
            <button
              type="button"
              className="absolute inset-0 z-10 cursor-zoom-in"
              aria-label={`Open ${model} ${viewLabel} view`}
              aria-haspopup="dialog"
              onClick={(event) => {
                triggersRef.current = event.currentTarget
                setOpenAssetId(assetId)
              }}
            />
          )}
          {media.asset && media.category ? (
            <ProductImage
              key={`${assetId}-${activeView?.id}`}
              media={media}
              viewId={activeView?.id}
              sizes="(min-width: 1024px) 460px, (min-width: 768px) 50vw, 90vw"
              priority
              className="gallery-frame max-h-[15.5rem] w-auto max-w-full object-contain drop-shadow-[0_26px_30px_rgb(16_16_16_/_0.16)] md:max-h-[21rem]"
              wrapperClassName="max-w-full"
            />
          ) : (
            <ProductImage
              media={media}
              sizes="(min-width: 1024px) 460px, (min-width: 768px) 50vw, 90vw"
              priority
              className="gallery-frame max-h-[14rem] w-auto max-w-full object-contain drop-shadow-[0_22px_26px_rgb(16_16_16_/_0.14)] md:max-h-[19rem]"
              wrapperClassName="max-w-full"
            />
          )}
        </div>

        {/* Caption row + controls */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-line/80 px-5 py-3">
          <p className="font-mono text-[10px] uppercase leading-relaxed tracking-[0.1em] text-muted">
            {media.asset ? (
              <>
                {model} · {viewLabel}
                {media.asset.views.length > 1 ? ` ${viewIndex + 1}/${views.length}` : ''}
              </>
            ) : (
              (unavailableNote ?? 'Category illustration')
            )}
          </p>

          <div className="flex items-center gap-1.5">
            {hasMultipleViews && (
              <>
                <button
                  type="button"
                  onClick={() => goTo(viewIndex - 1)}
                  aria-label={`Previous view of ${model}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-line bg-white text-ink transition-[border-color,background-color] duration-200 hover:border-ink hover:bg-paper"
                >
                  <ChevronLeft size={16} strokeWidth={2} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => goTo(viewIndex + 1)}
                  aria-label={`Next view of ${model}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-line bg-white text-ink transition-[border-color,background-color] duration-200 hover:border-ink hover:bg-paper"
                >
                  <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
                </button>
              </>
            )}
            {canEnlarge && (
              <button
                type="button"
                onClick={(event) => {
                  triggersRef.current = event.currentTarget
                  setOpenAssetId(assetId)
                }}
                aria-label={`Enlarge ${model} illustration`}
                aria-haspopup="dialog"
                className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-line bg-white px-2.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink transition-[border-color,background-color] duration-200 hover:border-ink hover:bg-paper"
              >
                <Expand size={14} strokeWidth={1.9} aria-hidden="true" />
                Zoom
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Thumbnails */}
      {hasMultipleViews && (
        <div
          className="mt-3 flex items-center gap-2.5"
          role="group"
          aria-label={`${model} illustration views`}
        >
          {views.map((view, index) => {
            const selected = index === viewIndex
            return (
              <button
                key={view.id}
                type="button"
                onClick={() => setViewIndex(index)}
                aria-label={`Show ${view.label.toLowerCase()} view of ${model}`}
                aria-pressed={selected}
                className={`group/thumb relative flex h-[4.5rem] w-[4.5rem] items-center justify-center overflow-hidden rounded-[4px] border bg-white p-1.5 transition-[border-color,box-shadow,transform] duration-200 ease-signal hover:-translate-y-0.5 ${
                  selected
                    ? 'border-ink shadow-[0_0_0_1px_var(--color-ink)]'
                    : 'border-line hover:border-ink/50'
                }`}
              >
                <ProductImage
                  media={media}
                  viewId={view.id}
                  sizes="72px"
                  decorative
                  className="max-h-full w-auto max-w-full object-contain"
                />
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 bottom-0 h-[3px] transition-opacity duration-200 ${
                    selected ? 'bg-accent opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            )
          })}
          <p className="ml-1 hidden font-mono text-[10px] uppercase leading-relaxed tracking-[0.1em] text-muted sm:block">
            {variant}
            <br />
            Original illustration
          </p>
        </div>
      )}

      {/* Lightbox */}
      {lightboxOpen && media.asset && activeView && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-6">
          <div
            aria-hidden="true"
            onClick={closeLightbox}
            className="modal-backdrop absolute inset-0 bg-ink/80 backdrop-blur-[3px]"
          />
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={`${model} ${variant} illustration, ${activeView.label.toLowerCase()} view`}
            className="modal-panel relative flex max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-[6px] border border-line-dark bg-ink text-paper shadow-[0_40px_80px_rgb(0_0_0_/_0.5)]"
          >
            <div className="flex items-center justify-between gap-4 border-b border-line-dark px-4 py-3 sm:px-5">
              <div className="min-w-0">
                <p className="tech-label text-[10px] text-paper/60">
                  {model} · {activeView.label} view
                </p>
                <p className="mt-1 truncate font-display text-lg font-semibold tracking-[-0.025em]">
                  {model} <span className="text-paper/55">/ {variant}</span>
                </p>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={closeLightbox}
                aria-label="Close enlarged illustration"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border border-line-dark text-paper transition-colors hover:border-paper/50 hover:bg-graphite"
              >
                <X size={18} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>

            <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_42%,rgb(255_108_47_/_0.16),transparent_64%)] px-6 py-6 sm:px-14 sm:py-10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[78%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-paper/[0.07]"
              />
              <ProductImage
                key={`lightbox-${assetId}-${activeView.id}`}
                media={media}
                viewId={activeView.id}
                sizes="(min-width: 768px) 620px, 88vw"
                priority
                className={`relative max-h-[58vh] w-auto max-w-full object-contain drop-shadow-[0_36px_44px_rgb(0_0_0_/_0.55)] ${
                  reducedMotion ? '' : 'gallery-lightbox-image'
                }`}
                wrapperClassName="max-w-full"
              />
              {hasMultipleViews && (
                <>
                  <button
                    type="button"
                    onClick={() => goTo(viewIndex - 1)}
                    aria-label="Previous illustration view"
                    className="absolute left-2 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-paper/20 bg-ink/70 text-paper transition-colors hover:border-paper/60 sm:left-4"
                  >
                    <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => goTo(viewIndex + 1)}
                    aria-label="Next illustration view"
                    className="absolute right-2 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-paper/20 bg-ink/70 text-paper transition-colors hover:border-paper/60 sm:right-4"
                  >
                    <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            <p className="border-t border-line-dark px-4 py-3 font-mono text-[10px] uppercase tracking-[0.12em] text-paper/55 sm:px-5">
              PrixMaroc illustration
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
