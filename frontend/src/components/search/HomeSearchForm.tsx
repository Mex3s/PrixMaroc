import { ArrowRight, ChevronDown } from 'lucide-react'
import { useId, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { CATEGORY_META, NAV_CATEGORIES } from '../../data/categories'
import type { Category } from '../../types/api'
import { buildSearchUrl, validateSearchQuery } from '../../utils/search'

interface ExampleSearch {
  label: string
  query: string
  category: Category
}

const EXAMPLE_SEARCHES: readonly ExampleSearch[] = [
  { label: 'iPhone 17', query: 'iPhone 17', category: 'phone' },
  { label: 'Galaxy S25', query: 'Galaxy S25', category: 'phone' },
  { label: 'ThinkPad T14', query: 'ThinkPad T14', category: 'laptop' },
  { label: '55DU7000', query: 'Samsung 55DU7000', category: 'TV' },
]

export function HomeSearchForm() {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const errorId = useId()

  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Category>('phone')
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const validationMessage = validateSearchQuery(query)
    if (validationMessage) {
      setError(validationMessage)
      inputRef.current?.focus()
      return
    }

    setError(null)
    navigate(buildSearchUrl({ q: query, category, condition: 'all' }))
  }

  function applyExample(example: ExampleSearch) {
    setQuery(example.query)
    setCategory(example.category)
    setError(null)
    inputRef.current?.focus()
  }

  return (
    <div>
      <form
        id="search"
        role="search"
        aria-label="Search the demo catalogue"
        noValidate
        onSubmit={handleSubmit}
      >
        <div
          className={`grid overflow-hidden rounded-[6px] border bg-white transition-colors sm:grid-cols-[minmax(0,1fr)_10rem_auto] ${
            error ? 'border-accent' : 'border-white/10'
          }`}
        >
          <div className="search-field relative flex min-w-0 flex-col justify-center px-4 py-2.5 sm:px-5">
            <label htmlFor="home-search" className="tech-label text-[10px] text-muted">
              Product or model
            </label>
            <input
              ref={inputRef}
              id="home-search"
              name="q"
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                if (error) {
                  setError(null)
                }
              }}
              placeholder="iPhone 17, Galaxy S25, ThinkPad T14…"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              maxLength={90}
              enterKeyHint="search"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : 'home-search-hint'}
              className="h-7 w-full min-w-0 bg-transparent p-0 text-base font-medium text-ink outline-none placeholder:font-normal placeholder:text-muted focus-visible:outline-none"
            />
          </div>

          <div className="search-field relative flex min-w-0 flex-col justify-center border-t border-line px-4 py-2.5 sm:border-l sm:border-t-0">
            <label htmlFor="home-category" className="tech-label text-[10px] text-muted">
              Category
            </label>
            <select
              id="home-category"
              name="category"
              value={category}
              onChange={(event) => setCategory(event.target.value as Category)}
              className="h-7 w-full cursor-pointer appearance-none bg-transparent pr-7 text-base font-medium text-ink outline-none focus-visible:outline-none"
            >
              {NAV_CATEGORIES.map((item) => (
                <option key={item.category} value={item.category}>
                  {CATEGORY_META[item.category].label}
                </option>
              ))}
            </select>
            <ChevronDown
              size={16}
              strokeWidth={1.75}
              aria-hidden="true"
              className="pointer-events-none absolute right-4 top-1/2 mt-1.5 -translate-y-1/2 text-ink/60"
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary h-full min-h-[3.5rem] rounded-none px-6 focus-visible:[outline-offset:-4px] sm:min-h-0"
          >
            Compare prices
            <ArrowRight size={17} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      </form>

      <div className="mt-3 min-h-5 font-mono text-[11px] leading-5">
        {error ? (
          <p id={errorId} role="alert" className="flex items-start gap-2 text-accent-hover">
            <span aria-hidden="true" className="mt-[7px] h-1 w-1 shrink-0 bg-accent-hover" />
            {error}
          </p>
        ) : (
          <p id="home-search-hint" className="text-paper/60">
            Use a model name or number. Exact variants are compared like-for-like.
          </p>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="tech-label mr-1 text-[10px] text-paper/60">Try</span>
        {EXAMPLE_SEARCHES.map((example) => {
          const isSelected =
            category === example.category && query.trim().toLowerCase() === example.query.toLowerCase()

          return (
            <button
              key={example.label}
              type="button"
              onClick={() => applyExample(example)}
              aria-label={`Use example search: ${example.label}`}
              className={`inline-flex min-h-9 items-center rounded-[4px] border px-2.5 py-1.5 font-mono text-[11px] leading-none transition-colors ${
                isSelected
                  ? 'border-accent bg-accent/10 text-paper'
                  : 'border-line-dark text-paper/65 hover:border-paper/40 hover:text-paper'
              }`}
            >
              {example.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
