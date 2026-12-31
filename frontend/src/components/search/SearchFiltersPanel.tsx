import { RotateCcw } from 'lucide-react'
import { CATEGORY_META } from '../../data/categories'
import { CATEGORIES, type Category, type Condition } from '../../types/api'

interface SearchFiltersPanelProps {
  idPrefix: string
  category: Category
  condition: Condition
  minValue: string
  maxValue: string
  shops: readonly string[]
  selectedShops: readonly string[]
  invalidPriceRange: boolean
  activeFilterCount: number
  onCategoryChange: (category: Category) => void
  onConditionChange: (condition: Condition) => void
  onMinChange: (value: string) => void
  onMaxChange: (value: string) => void
  onToggleShop: (shop: string, checked: boolean) => void
  onReset: () => void
}

const selectClass =
  'h-11 w-full cursor-pointer rounded-[4px] border border-line bg-white px-3 text-sm font-medium text-ink outline-none transition-colors hover:border-ink/50 focus-visible:border-ink'
const inputClass =
  'h-11 w-full rounded-[4px] border border-line bg-white px-3 font-mono text-sm text-ink outline-none transition-colors placeholder:font-sans placeholder:text-muted/70 hover:border-ink/50 focus-visible:border-ink'

export function SearchFiltersPanel({
  idPrefix,
  category,
  condition,
  minValue,
  maxValue,
  shops,
  selectedShops,
  invalidPriceRange,
  activeFilterCount,
  onCategoryChange,
  onConditionChange,
  onMinChange,
  onMaxChange,
  onToggleShop,
  onReset,
}: SearchFiltersPanelProps) {
  const categoryId = `${idPrefix}-category`
  const conditionId = `${idPrefix}-condition`
  const minId = `${idPrefix}-min-price`
  const maxId = `${idPrefix}-max-price`

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor={categoryId} className="tech-label block text-[10px] text-muted">
          Category
        </label>
        <select
          id={categoryId}
          value={category}
          onChange={(event) => onCategoryChange(event.target.value as Category)}
          className={`${selectClass} mt-2`}
        >
          {CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {CATEGORY_META[item].label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={conditionId} className="tech-label block text-[10px] text-muted">
          Condition
        </label>
        <select
          id={conditionId}
          value={condition}
          onChange={(event) => onConditionChange(event.target.value as Condition)}
          className={`${selectClass} mt-2`}
        >
          <option value="all">All conditions</option>
          <option value="new">New</option>
          <option value="used">Used</option>
        </select>
      </div>

      <fieldset>
        <legend className="tech-label text-[10px] text-muted">Price range (MAD)</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div>
            <label htmlFor={minId} className="sr-only">
              Minimum price in MAD
            </label>
            <input
              id={minId}
              type="number"
              inputMode="decimal"
              min="0"
              step="100"
              value={minValue}
              onChange={(event) => onMinChange(event.target.value)}
              placeholder="Min"
              aria-invalid={invalidPriceRange ? true : undefined}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor={maxId} className="sr-only">
              Maximum price in MAD
            </label>
            <input
              id={maxId}
              type="number"
              inputMode="decimal"
              min="0"
              step="100"
              value={maxValue}
              onChange={(event) => onMaxChange(event.target.value)}
              placeholder="Max"
              aria-invalid={invalidPriceRange ? true : undefined}
              className={inputClass}
            />
          </div>
        </div>
        {invalidPriceRange && (
          <p role="alert" className="mt-2 text-xs leading-relaxed text-accent-pressed">
            Minimum price is above maximum price.
          </p>
        )}
      </fieldset>

      <fieldset>
        <legend className="tech-label text-[10px] text-muted">Shops</legend>
        {shops.length === 0 ? (
          <p className="mt-2 text-xs leading-relaxed text-muted">
            Shops appear once results load.
          </p>
        ) : (
          <div className="mt-2 space-y-2.5">
            {shops.map((shop) => {
              const checkboxId = `${idPrefix}-shop-${shop.replace(/[^a-zA-Z0-9_-]/g, '-')}`
              const checked = selectedShops.includes(shop)
              return (
                <label
                  key={shop}
                  htmlFor={checkboxId}
                  className="flex cursor-pointer items-center gap-2.5 text-sm text-ink"
                >
                  <input
                    id={checkboxId}
                    type="checkbox"
                    checked={checked}
                    onChange={(event) => onToggleShop(shop, event.target.checked)}
                    className="h-4 w-4 accent-ink"
                  />
                  <span>{shop}</span>
                </label>
              )
            })}
          </div>
        )}
      </fieldset>

      <button
        type="button"
        onClick={onReset}
        disabled={activeFilterCount === 0}
        className="btn btn-outline min-h-10 w-full px-3.5 text-xs disabled:border-line disabled:text-muted disabled:opacity-60"
      >
        <RotateCcw size={14} strokeWidth={2} aria-hidden="true" />
        Reset all filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
      </button>
    </div>
  )
}
