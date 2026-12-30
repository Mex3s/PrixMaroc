import laptopImage from '../assets/devices/laptop.svg'
import phoneImage from '../assets/devices/phone.svg'
import tvImage from '../assets/devices/tv.svg'
import type { Category } from '../types/api'
import { buildCategoryUrl } from '../utils/search'

export interface CategoryMeta {
  label: string
  singular: string
  image: string
  imageAlt: string
  /** Intrinsic viewBox size of the SVG, used for width/height attributes. */
  width: number
  height: number
}

/**
 * Images are original SVG illustrations stored in src/assets/devices.
 * Replace the imported file to swap artwork without touching components.
 */
export const CATEGORY_META: Record<Category, CategoryMeta> = {
  phone: {
    label: 'Smartphones',
    singular: 'Smartphone',
    image: phoneImage,
    imageAlt: 'Original illustration of a smartphone showing a price comparison screen',
    width: 520,
    height: 820,
  },
  laptop: {
    label: 'Laptops',
    singular: 'Laptop',
    image: laptopImage,
    imageAlt: 'Original illustration of an open laptop showing a comparison table',
    width: 900,
    height: 620,
  },
  TV: {
    label: 'Televisions',
    singular: 'Television',
    image: tvImage,
    imageAlt: 'Original illustration of a flat television on a stand',
    width: 980,
    height: 620,
  },
}

export const NAV_CATEGORIES: ReadonlyArray<{ label: string; category: Category; href: string }> = [
  { label: 'Smartphones', category: 'phone', href: buildCategoryUrl('phone') },
  { label: 'Laptops', category: 'laptop', href: buildCategoryUrl('laptop') },
  { label: 'Televisions', category: 'TV', href: buildCategoryUrl('TV') },
]
