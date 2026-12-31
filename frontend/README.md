# PrixMaroc frontend — Phases 1–3

The React client for PrixMaroc. This phase delivers the design system, routing, navigation and the homepage ready for design review. **The homepage never calls `/api/search`**: that endpoint saves a search row and price observations in SQLite, so it must only run when a user actually searches (Phase 4).

## Included in this phase

- Vite + React + TypeScript (strict) application in `frontend/`.
- Tailwind CSS v4 with local design tokens, three self-hosted font families and shared component styles.
- Shared layout: skip link, sticky header, desktop navigation, full-height mobile navigation, footer.
- Homepage: dark hero, functional search form, three editorial category entries, four featured demo variants, “How it works” and footer.
- URL contract for future search: `/search?q=...&category=...&condition=...`.
- Clearly labelled review gates for `/search` (Phase 4) and `/saved` (Phase 6), plus a 404 page.
- Typed native-`fetch` API client for the existing FastAPI endpoints, with runtime response-shape validation, ready for Phase 4 and later history work.
- Focused Vitest + Testing Library tests, ESLint, strict typecheck and production build.

No backend files and no files under `web/` were changed.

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
| `/search?q=...&category=...&condition=...` | Phase 4 review gate. Shows the received URL values, explains that no request or observation was recorded, and links back to the homepage. |
| `/search?category=...` | Phase 4 review gate for category navigation. The backend requires a non-empty `q`, so category-only browsing is deferred to the results phase. |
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
│  │  ├─ products/                Featured products section and product card
│  │  ├─ search/                  Homepage search form
│  │  └─ ui/                      Logo, SectionIntro
│  ├─ data/
│  │  ├─ categories.ts            Category labels, navigation links, illustration metadata
│  │  └─ demoCatalog.ts           Typed static snapshot of the featured demo CSV rows
│  ├─ hooks/                      useBodyScrollLock, usePageTitle
│  ├─ pages/                      HomePage and the review-gate/404 pages
│  ├─ services/api.ts             Typed GET /api/search and GET /api/history client
│  ├─ styles/index.css            Tailwind import, design tokens, base and component styles
│  ├─ test/setup.ts               Testing Library cleanup/setup
│  ├─ types/api.ts                API response and query contracts
│  ├─ utils/                      MAD formatting, search validation and URL builders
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
4. **Search flow (Phase 3)** — `HomeSearchForm` validates the input against the same basic contract as FastAPI, then calls `navigate(buildSearchUrl(...))`. The `/search` page reads the parameters from the URL and displays the review gate. No network request is made.
5. **Future API flow** — `services/api.ts` already wraps `GET /api/search` and `GET /api/history` with URL encoding, runtime contract validation, FastAPI `detail` extraction, network-error wrapping and `AbortSignal` support (including aborts while reading a response body). Phase 4 will call `searchProducts()` from the real search page and render loading, error, source-status, empty and grouped-offer states.
6. **State** — Only local component state is used (`HomeSearchForm`, `Navbar`). There is no Redux, Zustand or server-state cache in this phase.
7. **Styling** — Design tokens live in `src/styles/index.css` under `@theme static` and are consumed by Tailwind utilities (`bg-ink`, `text-paper`, `font-display`, etc.) or CSS variables. The palette follows the brief: ink, paper, white, orange accent, graphite, muted grey, line, success green.
8. **Fonts and illustrations** — Space Grotesk, Inter and IBM Plex Mono are bundled from local `@fontsource` packages; no Google Fonts or remote asset requests are made. Device artwork is original SVG under `src/assets/devices/`.
9. **Homepage demo data** — `src/data/demoCatalog.ts` is a hand-mirrored, clearly labelled snapshot of the fictional CSV catalogues in `../demo/`. Keeping it static prevents page views from writing search history. `src/data/demoCatalog.test.ts` reads the real CSV files, mirrors the relevant rules in `matching.py`, and fails if prices or offer counts drift.
10. **Accessibility** — Semantic landmarks and headings, a functional skip link, labelled form fields, inline error announcement, visible focus styles, keyboard-operable mobile navigation with focus movement and `Escape` restoration, body scroll lock, reduced-motion support and contrast-checked colours are included.

## Tests

`npm test` runs 8 test files / 40 tests covering:

- `formatMad` and `formatOfferCount` integer-centime formatting.
- Search validation and URL helpers.
- Static snapshot prices/offer counts against `demo/*.csv`.
- API client parameter encoding, runtime response validation, FastAPI error details, network failures and abort handling.
- Homepage search validation, error recovery, example chips and navigation.
- Navbar links, mobile panel state, scroll lock, focus and `Escape`.
- Homepage sections, featured links and no-API-call guarantee.
- Layout and routes: homepage, search review gates, invalid query, saved-search placeholder and 404.

With FastAPI on port `8000` and the Vite dev server on port `5173`, the optional live integration test exercises the real API client through the proxy:

```powershell
$env:RUN_LIVE_API_TESTS = "1"
$env:VITE_API_BASE_URL = "http://127.0.0.1:5173"
npm test -- src/services/api.integration.test.ts
```

Phase 3 browser verification was also run against the Vite development server using installed Chrome at 375, 768, 1280, 1440 and 1920 px (plus 320 and 1024 px overflow checks). It confirmed no horizontal overflow, search controls visible above the fold at the five specified widths, lazy illustration loading, working form/navigation/mobile-menu/focus behaviour and reduced-motion fallbacks. An automated axe scan against the running pages reported no WCAG 2.0/2.1/2.2 A/AA violations on the tested views. Browser verification is ad hoc and is not checked into the repository.

## Limitations and deliberate boundaries

- `/search` does **not** show results yet. It is a review gate, not a fake results page.
- `/saved` does not save anything yet. Saved searches belong to Phase 6.
- There is no product-detail page, price-history chart, comparison state or live retailer data in this phase. Recharts is installed for later history work but is not imported yet.
- The featured prices and shops are fictional demo data. The footer and cards label this explicitly.
- Category navigation points at `/search?category=...`; the backend currently requires `q`, so category-only results require a Phase 4 decision.
- The backend still serves the original `web/` prototype at `http://127.0.0.1:8000`. Serving the built React app from FastAPI or a deployment host is not configured in this phase.
- No global state library, animation library, component framework or remote font/icon service was added.

## Next backend/frontend work (after design review)

1. **Phase 4 search results:** call `searchProducts`, render `groups` and `offers`, mark every tied lowest price, display per-source `status`, handle loading/error/empty states, and link to URLs only when `url` is non-null.
2. **Product detail and recorded observations:** reuse `getPriceHistory(group.key)` and keep the wording clear that history is search-time observations, not continuous market tracking.
3. **Saved searches (Phase 6):** persist a small typed query list in `localStorage`, then decide whether backend persistence is needed.
4. **Category browsing:** decide whether category-only browsing sends an empty `q`, uses a dedicated endpoint, or lists supported demo models.
5. **Before any real deployment:** retailer permissions/feeds, URL allowlists, retention rules, rate limiting, HTTPS, CORS/hosting, and stricter content-security headers.
