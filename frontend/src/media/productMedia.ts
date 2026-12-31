import laptopFallback from '../assets/devices/laptop.svg'
import phoneFallback from '../assets/devices/phone.svg'
import tvFallback from '../assets/devices/tv.svg'
import type { Category } from '../types/api'

/**
 * Central product media registry.
 *
 * Every raster asset is an ORIGINAL illustration authored for PrixMaroc by
 * scripts/build-product-media.mjs. No manufacturer photography, logos or
 * third-party artwork is used. See public/media/products/LICENSES.md.
 */
export type ProductMediaKind = Category

export interface ProductMediaView {
  id: string
  /** Short human label used by gallery thumbnails and controls. */
  label: string
  alt: string
  /** Intrinsic aspect used for width/height attributes (prevents layout shift). */
  width: number
  height: number
}

export interface ProductMediaAsset {
  id: string
  /** Model name as returned by the backend (matching.py identify()). */
  model: string
  kind: ProductMediaKind
  colorway: string
  views: readonly ProductMediaView[]
}

export interface ResolvedProductMedia {
  /** Null when the model has no dedicated artwork yet: show the category fallback. */
  asset: ProductMediaAsset | null
  category: Category
  fallback: {
    src: string
    width: number
    height: number
    alt: string
  }
}

export const PRODUCT_MEDIA_WIDTHS: Record<ProductMediaKind, readonly number[]> = {
  phone: [560, 1000, 1500],
  laptop: [630, 1100, 1850],
  TV: [630, 1100, 1850],
}

const FALLBACKS: Record<Category, { src: string; width: number; height: number; alt: string }> = {
  phone: {
    src: phoneFallback,
    width: 640,
    height: 1080,
    alt: 'Original illustration of a smartphone showing a price comparison screen',
  },
  laptop: {
    src: laptopFallback,
    width: 1100,
    height: 760,
    alt: 'Original illustration of an open laptop showing a comparison table',
  },
  TV: {
    src: tvFallback,
    width: 1100,
    height: 760,
    alt: 'Original illustration of a flat television on a stand',
  },
}

function phoneViews(model: string): ProductMediaView[] {
  return [
    {
      id: 'front',
      label: 'Front',
      alt: `Original illustration of a smartphone, ${model} front view`,
      width: 900,
      height: 1300,
    },
    {
      id: 'back',
      label: 'Back',
      alt: `Original illustration of a smartphone, ${model} back view with camera module`,
      width: 900,
      height: 1300,
    },
  ]
}

function laptopViews(model: string): ProductMediaView[] {
  return [
    {
      id: 'open',
      label: 'Open',
      alt: `Original illustration of a laptop, ${model} open view`,
      width: 1400,
      height: 1000,
    },
    {
      id: 'lid',
      label: 'Closed',
      alt: `Original illustration of a laptop, ${model} closed lid view`,
      width: 1400,
      height: 1000,
    },
  ]
}

function tvViews(model: string): ProductMediaView[] {
  return [
    {
      id: 'front',
      label: 'Front',
      alt: `Original illustration of a television, ${model} front view`,
      width: 1400,
      height: 900,
    },
  ]
}

export const PRODUCT_MEDIA: readonly ProductMediaAsset[] = [
  { id: 'iphone-17', model: 'iPhone 17', kind: 'phone', colorway: 'Mist blue', views: phoneViews('iPhone 17') },
  { id: 'iphone-16', model: 'iPhone 16', kind: 'phone', colorway: 'Teal', views: phoneViews('iPhone 16') },
  { id: 'iphone-17-pro', model: 'iPhone 17 Pro', kind: 'phone', colorway: 'Cosmic orange', views: phoneViews('iPhone 17 Pro') },
  { id: 'iphone-17-pro-max', model: 'iPhone 17 Pro Max', kind: 'phone', colorway: 'Deep blue', views: phoneViews('iPhone 17 Pro Max') },
  { id: 'galaxy-s25', model: 'Galaxy S25', kind: 'phone', colorway: 'Icy blue', views: phoneViews('Galaxy S25') },
  { id: 'thinkpad-t14', model: 'ThinkPad T14 Gen 3', kind: 'laptop', colorway: 'Carbon black', views: laptopViews('ThinkPad T14 Gen 3') },
  { id: 'samsung-55du7000', model: 'Samsung 55DU7000', kind: 'TV', colorway: 'Graphite', views: tvViews('Samsung 55DU7000') },
]

const MEDIA_BY_MODEL = new Map(
  PRODUCT_MEDIA.map((asset) => [asset.model.toLowerCase().replace(/\s+/g, ' ').trim(), asset]),
)

const MEDIA_BY_ID = new Map(PRODUCT_MEDIA.map((asset) => [asset.id, asset]))

function normalizeModel(model: string): string {
  return model.toLowerCase().replace(/\s+/g, ' ').trim()
}

function withBase(pathname: string): string {
  const base = import.meta.env.BASE_URL || '/'
  return `${base.replace(/\/$/, '')}/${pathname.replace(/^\//, '')}`
}

export function getProductMediaById(id: string): ProductMediaAsset | null {
  return MEDIA_BY_ID.get(id) ?? null
}

/**
 * Resolve the best available media for a backend model name. Models without
 * dedicated artwork intentionally fall back to the category illustration; the
 * UI never shows a different product's picture as a substitute.
 */
export function resolveProductMedia(category: Category, model: string): ResolvedProductMedia {
  const candidate = MEDIA_BY_MODEL.get(normalizeModel(model))
  const asset = candidate && candidate.kind === category ? candidate : null
  return { asset, category, fallback: FALLBACKS[category] }
}

export function getPrimaryView(asset: ProductMediaAsset, viewId?: string): ProductMediaView {
  return asset.views.find((view) => view.id === viewId) ?? asset.views[0]!
}

export function buildMediaUrl(
  assetId: string,
  viewId: string,
  width: number,
  format: 'avif' | 'webp',
): string {
  return withBase(`media/products/${assetId}/${viewId}-${width}.${format}`)
}

export function buildSrcSet(
  asset: ProductMediaAsset,
  viewId: string,
  format: 'avif' | 'webp',
): string {
  return PRODUCT_MEDIA_WIDTHS[asset.kind]
    .map((width) => `${buildMediaUrl(asset.id, viewId, width, format)} ${width}w`)
    .join(', ')
}
