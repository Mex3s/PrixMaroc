import { useState } from 'react'
import {
  buildMediaUrl,
  buildSrcSet,
  getPrimaryView,
  PRODUCT_MEDIA_WIDTHS,
  type ResolvedProductMedia,
} from '../../media/productMedia'

interface ProductImageProps {
  media: ResolvedProductMedia
  /** Which registered view to display (front/back/open/lid). Defaults to first. */
  viewId?: string
  /** Responsive sizes hint, e.g. "(min-width: 1280px) 280px, 50vw". */
  sizes: string
  /** True only for the above-the-fold hero image. */
  priority?: boolean
  /** Set for thumbnails whose accessible name comes from the parent button. */
  decorative?: boolean
  /** Overrides the registry alt text (must still describe the illustration). */
  alt?: string
  /** Classes for the <img> element (sizing, object-contain, transforms). */
  className?: string
  /** Classes for the positioning wrapper. */
  wrapperClassName?: string
}

/**
 * Central product image renderer:
 * - responsive AVIF + WebP srcset with reserved intrinsic dimensions;
 * - skeleton while decoding, graceful category fallback on error;
 * - never stretches: callers size one axis and use object-contain;
 * - status is keyed by asset/view so swapping shows the right skeleton with
 *   no setState-in-effect reset.
 */
export function ProductImage({
  media,
  viewId,
  sizes,
  priority = false,
  decorative = false,
  alt,
  className = '',
  wrapperClassName = '',
}: ProductImageProps) {
  const asset = media.asset
  const activeViewId = asset ? getPrimaryView(asset, viewId).id : null
  const imageKey = asset ? `${asset.id}:${activeViewId}` : null
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  const [webpKey, setWebpKey] = useState<string | null>(null)
  const [errorKey, setErrorKey] = useState<string | null>(null)

  if (!asset || !activeViewId || !imageKey || errorKey === imageKey) {
    return (
      <span className={`inline-flex items-center justify-center ${wrapperClassName}`}>
        <img
          src={media.fallback.src}
          alt={decorative ? '' : media.fallback.alt}
          width={media.fallback.width}
          height={media.fallback.height}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : 'auto'}
          draggable={false}
          className={className}
          data-media-fallback={asset ? 'error' : 'category'}
        />
      </span>
    )
  }

  const status: 'loading' | 'loaded' = loadedKey === imageKey ? 'loaded' : 'loading'
  const view = getPrimaryView(asset, activeViewId)
  const widths = PRODUCT_MEDIA_WIDTHS[asset.kind]
  const fallbackSrc = buildMediaUrl(asset.id, view.id, widths[1] ?? widths[0]!, 'webp')
  const resolvedAlt = decorative ? '' : (alt ?? view.alt)

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${wrapperClassName}`}
      data-media-id={asset.id}
      data-media-view={view.id}
    >
      {status === 'loading' && (
        <span aria-hidden="true" className="media-skeleton absolute inset-0 rounded-[4px]" />
      )}
      <picture>
        {webpKey !== imageKey && (
          <source type="image/avif" srcSet={buildSrcSet(asset, view.id, 'avif')} sizes={sizes} />
        )}
        <source type="image/webp" srcSet={buildSrcSet(asset, view.id, 'webp')} sizes={sizes} />
        <img
          key={imageKey}
          src={fallbackSrc}
          alt={resolvedAlt}
          width={view.width}
          height={view.height}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : 'auto'}
          draggable={false}
          onLoad={() => setLoadedKey(imageKey)}
          onError={(event) => {
            if (webpKey !== imageKey && event.currentTarget.currentSrc.endsWith('.avif')) {
              setWebpKey(imageKey)
            } else {
              setErrorKey(imageKey)
            }
          }}
          className={`${className} transition-opacity duration-300 ease-signal ${
            status === 'loaded' ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </picture>
    </span>
  )
}
