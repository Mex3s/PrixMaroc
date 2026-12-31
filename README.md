# PrixMaroc

Group 8 · Master IPS · Software Development

A local starter for comparing Moroccan electronics prices. Three invented shop catalogues exercise the same search, sorting and storage code. **No live retailer is connected.** A read time records when the local catalogue was searched. It does not prove the price is current.

## Run on Windows

Use Python 3.12. From this folder in VS Code PowerShell, set up once on a new machine.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m uvicorn app:app --reload
```

If dependencies are already installed, run `python -m uvicorn app:app --reload`. Open http://127.0.0.1:8000 and http://127.0.0.1:8000/docs. Stop with Ctrl+C.

1. Compare iPhone 17. New 256 GB starts at 9,990 MAD. Used 256 GB starts at 8,100 MAD. The 512 GB group has its own ranking. All values are invented.
2. Switch to Used. Re-run the comparison and open Price history. Repeated readings are search observations, even if the price stayed the same.
3. Try iPhone 17 Pro or Galaxy S25. Switch category for Samsung 55DU7000 and ThinkPad T14. The prototype recognizes a deliberately small set of configurations. Unknown items are skipped.
4. Run `python -m pytest -q` to exercise timeout, history and validation paths without the internet.

## React frontend

The React client lives in `frontend/` and provides the homepage, `/search` comparison results, `/product/:key` product details with retailer comparison and a Recharts price-history chart, and `/saved` for products and searches bookmarked in this browser. Saved items are stored only in the browser's `localStorage` on this device; they are never sent to FastAPI or SQLite, and saved prices are labelled snapshots rather than current verified prices. Run it alongside FastAPI:

```powershell
Set-Location frontend
npm install
npm run dev
```

Open http://localhost:5173. See [frontend/README.md](frontend/README.md) for routes, tests, design notes and limitations.

## How it works

The browser calls GET /api/search with q, category and condition. FastAPI reads up to three CSV files concurrently with independent five-second timeouts. matching.py converts prices to integer centimes and identifies comparable variants. The API sorts each group and saves the query and observations to SQLite. GET /api/history returns the latest 60 observations for a group. GET /api/product is read-only: it looks up the latest recorded offers for a `model|variant|condition` key and enriches approved-mode links from approved CSV catalogues without writing SQLite. Saved products and saved searches are a frontend-only feature stored in `localStorage`; bookmarking, repeating a saved search or opening `/saved` does not add SQLite writes or extra API calls. The small HTML, CSS and JavaScript preview in web/ lets us test the API directly.

### Shop data

Ask each retailer for written confirmation covering product names, prices, condition, original URLs, refresh frequency, retained history and classroom or public display. Keep permission records private. Avoid seller contact data. For two comparable offers, ask shops for the same model and storage. For the third, test an outage. The S2 live retrieval requirement still needs permitted live adapters or an agreed change of scope.

For testing **approved snapshots only**, put one UTF-8 CSV per shop in the ignored approved/ directory. Use the demo header and exact category (phone, TV, laptop) and condition (new, used) values. Supply an HTTPS product URL and a validated retail price in MAD. Manually verify each domain and URL before importing. Only use trusted files. Start a separate session with the commands below.

```powershell
$env:PRIX_MODE = "approved"
python -m uvicorn app:app
```

Use `$env:PRIX_MODE = "demo"` before starting again to return to fictional offers. The two modes use separate database files. Before any deployment add dated feed metadata, URL domain allowlists, consent checks, rate limits, data retention rules, authentication for administration, HTTPS and automated checks. Keep the prototype local.

## First team tasks

- Oussama · Review and explain app.py and matching.py. Seek access from three retailers and record scope, refresh limits, dates, and availability. Build one approved adapter end to end before copying the pattern.
- Abdessamad · Review the proposed backlog, reproduce the demo, label 40 examples independently and start the React UI against the search contract. Include false matches, spelling differences and changed storage.
- Both · Use one branch per story, e.g. feature/us-01-search. Open a pull request with test steps. The other student reviews and records acceptance on the board. Keep real feeds, private university documents and secrets outside Git.
- Read [the Scrum draft](Scrum-backlog.md) for the original six-sprint baseline, the compressed January plan and submission checks. The draft is separate from the instructor's required board and final PDF.

### Data request draft for local shops

Bonjour, nous sommes deux étudiants en Master IPS à la Faculté des Sciences de Rabat. Pour notre projet universitaire PrixMaroc, accepteriez-vous de partager un petit catalogue de téléphones au format CSV ou via une API autorisée ? Nous souhaitons comparer les modèles, capacités, états et prix en MAD, afficher un lien vers votre fiche produit et conserver un historique daté pour notre soutenance. Pourriez-vous préciser les usages permis, la fréquence de mise à jour et la durée de conservation autorisée ? Aucune donnée personnelle de vendeur ne sera collectée. Merci.

### AI disclosure

ChatGPT (Codex) drafted this starter, its fixtures, tests and planning notes. Team review is pending. Record which parts you keep and what you check yourself before submitting.
