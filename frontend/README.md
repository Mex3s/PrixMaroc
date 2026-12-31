# PrixMaroc frontend — search, comparison, product history and saved items

The React client for PrixMaroc. It delivers the design system, routing, navigation, the homepage, a live `/search` comparison page, a `/product/:key` detail page with a retailer comparison table and Recharts price-history chart backed by FastAPI, and a device-local `/saved` page for bookmarked products and searches. **The homepage never calls `/api/search`**: that endpoint saves a search row and price observations in SQLite, so it only runs when a user actually submits a search. Saved items live only in this browser's `localStorage` and are never sent to the backend.

## Included in this phase

- Vite + React + TypeScript (strict) application in `frontend/`.
- Tailwind CSS v4 with local design tokens, three self-hosted font families and shared component styles.
- Shared layout: skip link, sticky header, desktop navigation, full-height mobile navigation, footer.
- Homepage: dark hero, functional search form, three editorial category entries, four featured demo variants, “How it works” and footer.
- URL contract for search: `/search?q=...&category=...&condition=...`, plus URL-preserved filters for price range, shops and sort order.
- Search results page with loading, empty, error and retry states, product illustrations, grouped offer comparison, cheapest-offer highlighting, price differences and a responsive mobile filter drawer. Result cards link to the dedicated product route.
- Product detail route `/product/:key?category=...` with direct URLs, refresh support, preserved search/filter back navigation, product illustration, model/variant/condition, lowest price and highest-lowest spread.
- Retailer comparison table: shop, price, condition, observation date, difference from the lowest price, all tied lowest offers highlighted, approved HTTPS retailer links only and clear demo-offer labels.
- Price history section using `GET /api/history` and Recharts: one line per retailer, UTC-labelled observation dates, MAD tooltips, historical minimum/maximum and latest check, explicit empty and single-observation states, and no fabricated or interpolated points.
- Saved products: bookmark controls on search result cards and product detail pages, identified by category plus `model|variant|condition`, deduplicated, with a last-observed price snapshot that is clearly labelled as not a current verified price.
- Saved searches: “Save search” captures the active query, category, condition, price range, selected shops and sort order as a canonical `/search` URL that can be repeated later.
- `/saved` page with keyboard-operable Products and Searches tabs, live item counts, saved product cards, saved search cards with saved dates, clear-all confirmation dialog, professional empty states and clear messaging that items are stored on this device only.
- Reusable typed `localStorage` service (`services/savedStorage.ts`) with runtime validation of stored payloads, recovery from corrupted or partial data, unavailable-storage and quota handling, duplicate prevention, and cross-tab synchronization through `storage` events.
- A 404 page, plus the existing `/saved` navigation entry now showing a combined saved-item count.
- Typed native-`fetch` API client for `/api/search`, `/api/history` and the read-only `/api/product` endpoint, with runtime response-shape validation, shared in-flight request deduplication and a short-lived search response cache.
- Focused Vitest + Testing Library tests, ESLint, strict typecheck and production build.

Backend changes were limited to the Phase 4 read-only `GET /api/product` endpoint in `app.py` with tests in `test_app.py`, so direct product URLs and refreshes can load product metadata and latest offers without calling `/api/search` or writing SQLite. Phase 5 did not modify backend behaviour; no files under `web/` were changed.

## Requirements

- Node.js 24.x (tested with 24.16.0) and npm 11.x.
- The existing Python environment for the FastAPI backend. Examples below use the Conda environment `prixmaroc`; the `.venv` alternative from the root `README.md` also works.
- PowerShell (commands below are written for PowerShell).

## Run locally (PowerShell)

### 1. Start the existing backend — Terminal 1

```powershell
Set-Location C:\path\to\PrixMaroc
conda activate prixmaroc
python -m uvicorn app:app --reload
```

Alternative with a local virtual environment:

```powershell
Set-Location C:\path\to\PrixMaroc
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app:app --reload
```

The backend runs at `http://127.0.0.1:8000`. Stop it with `Ctrl+C`.

### 2. Start the React frontend — Terminal 2

```powershell
Set-Location C:\path\to\PrixMaroc\frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies requests beginning with `/api` to `http://localhost:8000` in both development and preview modes, so the browser can use same-origin relative URLs without CORS changes.

### Build and preview the production bundle

```powershell
Set-Location C:\path\to\PrixMaroc\frontend
npm run build
npm run preview
```

Open `http://localhost:4173`. The preview server uses the same `/api` proxy configuration. `npm run build` writes to `frontend/dist/`.

The API client reads `VITE_API_BASE_URL` (default: empty, meaning same-origin `/api`). Keep it unset when using the Vite proxy. Only set it if a later phase serves the frontend and backend from different origins with CORS configured.

## Quality commands

Run from `frontend/`:

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Strict TypeScript project check (`tsc -b`). |
| `npm run lint` | ESLint flat config with TypeScript, React Hooks and React Refresh rules. |
| `npm test` | Run the Vitest suite once. |
| `npm run test:watch` | Run Vitest in watch mode. |
| `npm run build` | Type-check and build the production bundle with Vite. |
| `npm run preview` | Serve the production build on port 4173. |

Run the backend suite from the repository root:

```powershell
conda run -n prixmaroc python -m pytest -q
```

## Routes in this phase

| Route | Current behaviour |
| --- | --- |
| `/` | Complete homepage. The search form validates locally and navigates to `/search` with query parameters. No API request is made. |
| `/search?q=...&category=...&condition=...` | Live results from `GET /api/search`, ordered lowest price by default, with local category/condition/price/shop filters, sorting, cheapest-offer highlights and URL state. Cards open the product detail route. |
| `/search?category=...` | Prompt to start with a model because the backend requires a non-empty `q`. No request is sent. |
| `/product/:key?category=...` | Product details from read-only `GET /api/product` plus recorded price history from `GET /api/history`. Supports direct links/refresh, retailer comparison, the Recharts history chart and a Save product control. Back returns to the previous search URL when present, otherwise `/search`. |
| `/saved` | Device-local saved items from `localStorage`, in Products and Searches tabs (`?tab=searches`), with counts, snapshot warnings, saved dates, Repeat search / View product details links, remove controls, clear-all confirmation and empty states. Makes no API requests. |
| Any other path | 404 page with a link home. |

## Folder map

```text
frontend/
├─ public/
│  └─ favicon.svg                 Original PrixMaroc mark
├─ src/
│  ├─ assets/devices/             Original SVG device illustrations
│  ├─ components/
│  │  ├─ home/                    Hero, hero device stage, categories, how-it-works
│  │  ├─ layout/                  Navbar, SiteLayout, Footer
│  │  ├─ product/                 Recharts price-history chart and tooltip
│  │  ├─ products/                Featured products section and product card
│  │  ├─ saved/                   Shared accessible BookmarkButton
│  │  ├─ search/                  Homepage search form, filter panel and comparison card
│  │  └─ ui/                      Logo, SectionIntro
│  ├─ data/
│  │  ├─ categories.ts            Category labels, navigation links, illustration metadata
│  │  └─ demoCatalog.ts           Typed static snapshot of the featured demo CSV rows
│  ├─ hooks/                      useBodyScrollLock, usePageTitle, usePrefersReducedMotion, useSavedItems
│  ├─ pages/                      HomePage, SearchResultsPage, ProductDetailPage, SavedPage and NotFoundPage
│  ├─ services/
│  │  ├─ api.ts                   Typed GET /api/search, /api/history and read-only /api/product client
│  │  ├─ inFlight.ts              Shared in-flight request deduplication helper
│  │  └─ savedStorage.ts          Validated localStorage saved-products/searches service with cross-tab sync
│  ├─ styles/index.css            Tailwind import, design tokens, base and component styles
│  ├─ test/setup.ts               Testing Library cleanup/setup plus search-cache and saved-storage resets
│  ├─ types/
│  │  ├─ api.ts                   API response and query contracts
│  │  └─ saved.ts                 Saved product/search models and mutation results
│  ├─ utils/                      MAD formatting, search validation/filters, product, price-history, saved-item helpers and search cache
│  ├─ App.tsx                     Router and route table
│  └─ main.tsx                    Font imports, stylesheet, React root
├─ index.html
├─ vite.config.ts                 React/Tailwind plugins, /api proxy, Vitest config
└─ package.json
```

## Architecture and data flow

1. **Entry point** — `src/main.tsx` imports the local Fontsource CSS files and `src/styles/index.css`, then mounts `<App />` inside `StrictMode`.
2. **Routing** — `src/App.tsx` uses `BrowserRouter`. All routes render inside `SiteLayout`, which supplies the skip link, `Navbar`, `<main id="main-content">` and `Footer`. `SiteLayout` scrolls to the top when the pathname changes.
3. **Page composition** — `HomePage` renders `HeroSection`, `CategoryShowcase`, `FeaturedProductsSection` and `HowItWorks`. Presentational sections receive data from small typed modules rather than fetching directly.
4. **Search flow** — `HomeSearchForm` validates the input against the same basic contract as FastAPI, then calls `navigate(buildSearchUrl(...))`. `SearchResultsPage` reads `q`, `category`, `condition`, `min`, `max`, `shop` and `sort` from the URL, calls `GET /api/search` once per active query and filters/sorts offers locally without extra API requests or SQLite writes. A two-minute in-memory response cache and shared in-flight map prevent duplicate StrictMode requests and avoid re-running `/api/search` when returning from a product page.
5. **Product detail flow** — Search cards link to `/product/:key?category=...` with router state carrying the previous search URL. `ProductDetailPage` parses the `model|variant|condition` key, calls read-only `GET /api/product` and `GET /api/history` in parallel (never `/api/search`), and renders loading skeletons, retryable errors, the comparison table, and the chart. Direct URLs and refreshes work without router state; the back link falls back to `/search`.
6. **API flow** — `services/api.ts` wraps `GET /api/search`, `GET /api/history` and `GET /api/product` with URL encoding, runtime contract validation, FastAPI `detail` extraction, network-error wrapping and `AbortSignal` support (including aborts while reading a response body). Both pages share in-flight equal requests to avoid duplicate StrictMode/effect calls.
7. **Chart flow** — `utils/priceHistory.ts` groups real observations by UTC check timestamp, sorts them chronologically and leaves missing shop checks as `null` gaps. `PriceHistoryChart` uses Recharts `LineChart` with one line per retailer, `connectNulls={false}`, MAD tooltips, and disables line animation when the user prefers reduced motion.
8. **Saved-items flow** — `types/saved.ts` defines the typed saved product/search contracts. `utils/saved.ts` validates and builds saved entries: product identity is `category` plus `model|variant|condition`, and a saved search's `id` is its canonical `/search?...` URL with normalized shops and every active filter. `services/savedStorage.ts` reads/writes one versioned `prixmaroc:saved:v1` `localStorage` key, rejects invalid entries, reports corrupt/unavailable/quota conditions, skips duplicate writes, and notifies React through `useSyncExternalStore`; `window` `storage` events refresh the snapshot for cross-tab sync. `BookmarkButton` is shared by result cards, product pages and saved-item cards. Saving or clearing items never calls the API or writes SQLite.
9. **State** — Component state, URL search parameters and a small `localStorage`-backed saved-items store; there is no Redux, Zustand or global server-state cache. The search response cache is deliberately small and in-memory only.
10. **Styling** — Design tokens live in `src/styles/index.css` under `@theme static` and are consumed by Tailwind utilities (`bg-ink`, `text-paper`, `font-display`, etc.) or CSS variables. The palette follows the brief: ink, paper, white, orange accent, graphite, muted grey, line, success green.
11. **Fonts and illustrations** — Space Grotesk, Inter and IBM Plex Mono are bundled from local `@fontsource` packages; no Google Fonts or remote asset requests are made. Device artwork is original SVG under `src/assets/devices/`. Product detail pages reuse the matching category illustration when `category` is present and show a neutral fallback otherwise.
12. **Homepage demo data** — `src/data/demoCatalog.ts` is a hand-mirrored, clearly labelled snapshot of the fictional CSV catalogues in `../demo/`. Keeping it static prevents page views from writing search history. `src/data/demoCatalog.test.ts` reads the real CSV files, mirrors the relevant rules in `matching.py`, and fails if prices or offer counts drift.
13. **Accessibility** — Semantic landmarks and headings, a functional skip link, labelled form fields, inline error announcement, visible focus styles, keyboard-operable mobile navigation with focus movement and `Escape` restoration, body scroll lock, reduced-motion support and contrast-checked colours are included. The chart exposes an accessible image role/name, and the comparison table uses caption/header scopes with a horizontal scroll container on narrow screens. Bookmark buttons use `aria-pressed`, descriptive labels and polite live-region feedback for save/remove/error results; saved tabs support arrow/Home/End keys, and the clear-all `alertdialog` traps focus, locks scroll and closes on `Escape`. The bookmark pop animation is disabled under `prefers-reduced-motion`.

## Tests

`npm test` runs 17 test files / 128 tests (plus 2 skipped live-integration tests in an 18th file unless explicitly enabled) covering:

- `formatMad` and `formatOfferCount` integer-centime formatting.
- Search validation and URL helpers.
- Filter parsing, shop/price/condition filtering, sorting, tied lowest offers and price differences.
- Static snapshot prices/offer counts against `demo/*.csv`.
- API client parameter encoding, runtime response validation, FastAPI error details, network failures and abort handling for search, history and product details.
- Product key parsing/encoding, safe return paths, approved HTTPS URL validation and tied-lowest offer comparison.
- Price-history grouping, UTC labels, chronological ordering, missing-shop gaps, minimum/maximum, latest check and single/empty observations.
- Recharts chart rendering states and MAD tooltip content.
- Saved-item model validation, product identity including category, canonical saved-search URLs with every filter, saved-date formatting and failure messages.
- Saved storage service: add/remove for products and searches, duplicate prevention without writes, canonical filter restoration, malformed/partial payload recovery, unavailable storage, quota failures, clear-all and `storage`-event cross-tab synchronization.
- Saved page: Products/Searches tabs with counts and keyboard navigation, saved product snapshot warning and details link, saved search summaries and Repeat search link, removal feedback, clear-all confirmation/cancel/`Escape`, corrupted and unavailable storage messages, cross-tab updates and no API requests.
- Search results loading, empty, error/retry, StrictMode request deduplication, URL filter state, card navigation and cache reuse on back navigation, mobile drawer behaviour, result bookmarking with price snapshots, saving the active search with all filters, and quota failure feedback without extra API calls.
- Product page loading/error/retry states, demo labels, approved links, 404 handling, empty/single history states, direct URLs, preserved back link, StrictMode request deduplication, bookmarking with latest recorded snapshot, saved state on existing bookmarks and disabled saving when `category` is missing.
- Homepage search validation, error recovery, example chips and navigation.
- Navbar links, saved-item count badge, mobile panel state, scroll lock, focus and `Escape`.
- Homepage sections, featured links and no-API-call guarantee.
- Layout and routes: homepage, search results, product detail direct URL/navigation/back, invalid query, real `/saved` page with empty states and persistence, end-to-end save → product page → `/saved` → reload flow, and 404.

With FastAPI on port `8000` and the Vite dev server on port `5173`, the optional live integration test exercises the real API client through the proxy, including `GET /api/search`, `GET /api/history` and `GET /api/product`:

```powershell
$env:RUN_LIVE_API_TESTS = "1"
$env:VITE_API_BASE_URL = "http://localhost:5173"
npm test -- src/services/api.integration.test.ts
```

Phase 5 browser verification was run against the running Vite development server and FastAPI with installed Chrome via Playwright at desktop 1440×1000, tablet 768×1024 and mobile 390×844, plus reduced-motion emulation. It passed 87 checks covering save/remove on result cards and product pages, snapshot metadata, persistence after refresh, saved-search filter restoration, `/saved` tabs/counts/cards/empty states, clear-all confirmation and `Escape`, cross-tab synchronization in both directions, no extra API calls from saving or `/saved`, malformed/partial storage recovery, blocked storage and quota failures, mobile tap targets and overflow, reduced-motion animation disabling, and existing product table/chart smoke checks with zero console/page errors. Phase 4 browser verification covered 27 checks for navigation, caching, refresh, chart gaps/tooltips, mobile table scrolling and chart fit; Phase 3 covered 320–1920 px widths and an axe WCAG A/AA scan. Browser verification is ad hoc and is not checked into the repository.

## Limitations and deliberate boundaries

- Saved items live only in this browser's `localStorage` on this device. They are not tied to an account, are not synced to other browsers/devices and disappear if site data is cleared. Cross-tab sync uses the browser's `storage` event. Corrupt payloads are partially recovered and reported; quota/unavailable failures are reported to the user rather than silently dropping data, and there is no automatic eviction of older saved items.
- Saved product prices are snapshots recorded when the item was bookmarked. They are never refreshed in the background and are never presented as a current verified price; the saved page labels them as “Last recorded snapshot” with the observation time and a warning.
- A saved product needs its category as part of its identity. Direct product URLs without `?category=...` show a disabled Save button and ask the user to open the product from search results.
- Price history shows search-time observations only. It is not continuous market tracking, verified historical market data or evidence that a current price is available. The page says so explicitly.
- Product visuals use the existing category illustrations because the API has no per-product image field; direct product URLs without a valid `category` parameter show a neutral fallback.
- In demo mode all retailer links are disabled and clearly labelled as fictional. In approved mode a link appears only when the latest observation matches an approved catalogue row for that shop, variant, condition and exact price and the URL is valid HTTPS.
- The featured prices and shops are fictional demo data. The footer and cards label this explicitly.
- Category navigation points at `/search?category=...`; the backend currently requires `q`, so category-only browsing is still deferred.
- The backend still serves the original `web/` prototype at `http://127.0.0.1:8000`. Serving the built React app from FastAPI or a deployment host is not configured in this phase.
- No global state library, animation library, component framework or remote font/icon service was added. Recharts is the only new runtime dependency; the production build currently emits Vite's chunk-size warning because the chart route is bundled eagerly.

## Next backend/frontend work (after design review)

1. **Optional accounts/sync:** if saved items later need to follow users across devices, add authentication and a user-scoped backend store; the typed storage service and snapshot model are deliberately isolated so this can replace or layer on `localStorage` later.
2. **Category browsing:** decide whether category-only browsing sends an empty `q`, uses a dedicated endpoint, or lists supported demo models.
3. **Performance:** consider route-level code splitting for the product/chart page if the bundle warning becomes a deployment concern.
4. **Before any real deployment:** retailer permissions/feeds, URL allowlists, retention rules, rate limiting, HTTPS, CORS/hosting, and stricter content-security headers.
