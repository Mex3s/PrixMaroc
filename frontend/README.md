# PrixMaroc frontend — search, comparison and product history

The React client for PrixMaroc. It delivers the design system, routing, navigation, the homepage, a live `/search` comparison page and a `/product/:key` detail page with a retailer comparison table and Recharts price-history chart backed by FastAPI. **The homepage never calls `/api/search`**: that endpoint saves a search row and price observations in SQLite, so it only runs when a user actually submits a search.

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
- A clearly labelled `/saved` review gate and a 404 page.
- Typed native-`fetch` API client for `/api/search`, `/api/history` and the read-only `/api/product` endpoint, with runtime response-shape validation, shared in-flight request deduplication and a short-lived search response cache.
- Focused Vitest + Testing Library tests, ESLint, strict typecheck and production build.

The only backend change is the minimal read-only `GET /api/product` endpoint added in `app.py` with tests in `test_app.py`, so direct product URLs and refreshes can load product metadata and latest offers without calling `/api/search` or writing SQLite. No files under `web/` were changed.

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
| `/product/:key?category=...` | Product details from read-only `GET /api/product` plus recorded price history from `GET /api/history`. Supports direct links/refresh, retailer comparison and the Recharts history chart. Back returns to the previous search URL when present, otherwise `/search`. |
| `/saved` | Phase 6 review gate explaining the planned `localStorage` saved-search flow. No fake saved data is shown. |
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
│  │  ├─ search/                  Homepage search form, filter panel and comparison card
│  │  └─ ui/                      Logo, SectionIntro
│  ├─ data/
│  │  ├─ categories.ts            Category labels, navigation links, illustration metadata
│  │  └─ demoCatalog.ts           Typed static snapshot of the featured demo CSV rows
│  ├─ hooks/                      useBodyScrollLock, usePageTitle, usePrefersReducedMotion
│  ├─ pages/                      HomePage, SearchResultsPage, ProductDetailPage and the saved/404 pages
│  ├─ services/
│  │  ├─ api.ts                   Typed GET /api/search, /api/history and read-only /api/product client
│  │  └─ inFlight.ts              Shared in-flight request deduplication helper
│  ├─ styles/index.css            Tailwind import, design tokens, base and component styles
│  ├─ test/setup.ts               Testing Library cleanup/setup and search-cache reset
│  ├─ types/api.ts                API response and query contracts
│  ├─ utils/                      MAD formatting, search validation/filters, product and price-history helpers, search cache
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
8. **State** — Component state plus URL search parameters; there is no Redux, Zustand or global server-state cache. The search response cache is deliberately small and in-memory only.
9. **Styling** — Design tokens live in `src/styles/index.css` under `@theme static` and are consumed by Tailwind utilities (`bg-ink`, `text-paper`, `font-display`, etc.) or CSS variables. The palette follows the brief: ink, paper, white, orange accent, graphite, muted grey, line, success green.
10. **Fonts and illustrations** — Space Grotesk, Inter and IBM Plex Mono are bundled from local `@fontsource` packages; no Google Fonts or remote asset requests are made. Device artwork is original SVG under `src/assets/devices/`. Product detail pages reuse the matching category illustration when `category` is present and show a neutral fallback otherwise.
11. **Homepage demo data** — `src/data/demoCatalog.ts` is a hand-mirrored, clearly labelled snapshot of the fictional CSV catalogues in `../demo/`. Keeping it static prevents page views from writing search history. `src/data/demoCatalog.test.ts` reads the real CSV files, mirrors the relevant rules in `matching.py`, and fails if prices or offer counts drift.
12. **Accessibility** — Semantic landmarks and headings, a functional skip link, labelled form fields, inline error announcement, visible focus styles, keyboard-operable mobile navigation with focus movement and `Escape` restoration, body scroll lock, reduced-motion support and contrast-checked colours are included. The chart exposes an accessible image role/name, and the comparison table uses caption/header scopes with a horizontal scroll container on narrow screens.

## Tests

`npm test` runs 14 test files / 101 tests (plus 2 skipped live-integration tests unless explicitly enabled) covering:

- `formatMad` and `formatOfferCount` integer-centime formatting.
- Search validation and URL helpers.
- Filter parsing, shop/price/condition filtering, sorting, tied lowest offers and price differences.
- Static snapshot prices/offer counts against `demo/*.csv`.
- API client parameter encoding, runtime response validation, FastAPI error details, network failures and abort handling for search, history and product details.
- Product key parsing/encoding, safe return paths, approved HTTPS URL validation and tied-lowest offer comparison.
- Price-history grouping, UTC labels, chronological ordering, missing-shop gaps, minimum/maximum, latest check and single/empty observations.
- Recharts chart rendering states and MAD tooltip content.
- Search results loading, empty, error/retry, StrictMode request deduplication, URL filter state, card navigation and cache reuse on back navigation, and mobile drawer behaviour.
- Product page loading/error/retry states, demo labels, approved links, 404 handling, empty/single history states, direct URLs, preserved back link and StrictMode request deduplication.
- Homepage search validation, error recovery, example chips and navigation.
- Navbar links, mobile panel state, scroll lock, focus and `Escape`.
- Homepage sections, featured links and no-API-call guarantee.
- Layout and routes: homepage, search results, product detail direct URL/navigation/back, invalid query, saved-search placeholder and 404.

With FastAPI on port `8000` and the Vite dev server on port `5173`, the optional live integration test exercises the real API client through the proxy, including `GET /api/search`, `GET /api/history` and `GET /api/product`:

```powershell
$env:RUN_LIVE_API_TESTS = "1"
$env:VITE_API_BASE_URL = "http://localhost:5173"
npm test -- src/services/api.integration.test.ts
```

Phase 4 browser verification was run against the running Vite development server with installed Chrome via Playwright: desktop 1440×1000, tablet 768×1024 and mobile 390×844, plus reduced-motion emulation. It checked 27 behaviours including card → product navigation, preserved back link, cached return without another `/api/search`, direct URL refresh, mixed-history chart lines/gaps/tooltips, empty mobile overflow, internal table scrolling, chart fit and zero console/page errors. Phase 3 browser verification also covered 320–1920 px widths and an axe WCAG A/AA scan. Browser verification is ad hoc and is not checked into the repository.

## Limitations and deliberate boundaries

- `/saved` does not save anything yet. Saved searches belong to Phase 6.
- Price history shows search-time observations only. It is not continuous market tracking, verified historical market data or evidence that a current price is available. The page says so explicitly.
- Product visuals use the existing category illustrations because the API has no per-product image field; direct product URLs without a valid `category` parameter show a neutral fallback.
- In demo mode all retailer links are disabled and clearly labelled as fictional. In approved mode a link appears only when the latest observation matches an approved catalogue row for that shop, variant, condition and exact price and the URL is valid HTTPS.
- The featured prices and shops are fictional demo data. The footer and cards label this explicitly.
- Category navigation points at `/search?category=...`; the backend currently requires `q`, so category-only browsing is still deferred.
- The backend still serves the original `web/` prototype at `http://127.0.0.1:8000`. Serving the built React app from FastAPI or a deployment host is not configured in this phase.
- No global state library, animation library, component framework or remote font/icon service was added. Recharts is the only new runtime dependency; the production build currently emits Vite's chunk-size warning because the chart route is bundled eagerly.

## Next backend/frontend work (after design review)

1. **Saved searches (Phase 6):** persist a small typed query list in `localStorage`, then decide whether backend persistence is needed.
2. **Category browsing:** decide whether category-only browsing sends an empty `q`, uses a dedicated endpoint, or lists supported demo models.
3. **Performance:** consider route-level code splitting for the product/chart page if the bundle warning becomes a deployment concern.
4. **Before any real deployment:** retailer permissions/feeds, URL allowlists, retention rules, rate limiting, HTTPS, CORS/hosting, and stricter content-security headers.
