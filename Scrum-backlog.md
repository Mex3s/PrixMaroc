# PrixMaroc · Group 8 · Scrum working backlog

Planning draft for the team. All estimates, assignments and sprint selections are proposals. No completed stories, approved data sources or measured results are claimed. This file is groundwork for Deliverable 3. The instructor requires a separate PDF and a working read-only project board.

## 1. Product and team

Moroccan buyers need to compare the same phone, television or laptop across three selected retailers.  
PrixMaroc groups equivalent variants, shows prices in MAD and identifies the lowest comparable offer.  
Buyers can inspect the date and original listing before leaving PrixMaroc to buy from the retailer.  
The aim is to reduce a three-shop comparison from the estimated 15–20 minutes to under two minutes.

**Proposed roles.** Abdessamad Agdid is Product Owner and Developer for interface and tests because his S2 responsibilities include defining acceptance criteria and checking usability. Oussama Hrioued is Scrum Master and Developer for API and integration because his S2 planning role puts him in a position to coordinate dependencies and remove technical blockers. Each reviews the other's changes.

**Academic baseline.** S2 budgets 12 weeks or 60 working days, including two reserve days. For S3, organize that effort as six two-week sprints. The initial forecast is 2 contributors × 7 points each = 14 story points (SP) per sprint, using the instructor's fallback range of 6–8 per developer. This is an estimate. Reforecast from accepted work after each review. Task hours are separate estimates and have no fixed conversion to points.

**Scope decision.** S2 covers F1–F8. Separating new, used and unknown condition is a proposed enhancement for the phone demo. Keep unknown items outside condition-specific rankings. Treat used listings as a distinct source-permission question. No checkout, stock guarantee, universal market coverage or native app is included.

## 2. Initial product backlog

Each row contains two acceptance checks. A fixture is a deliberately invented test record. A dated import is a snapshot supplied with permission. Label these modes separately from live retrieval throughout the interface and history. Never let a fixture win a real price ranking.

| ID / scope | User story | Acceptance checks | SP | Priority | Sprint |
|---|---|---|---:|---|---|
| US-01 F1 | As a buyer, I want to search by category and name so that I can find the right product. | 1. Phone, TV and laptop are selectable and sent with the query. 2. Blank input gives a visible error and triggers no collector. | 3 | Must | 1 |
| US-02 F1 | As a buyer, I want to see the source of each offer so that I can judge its reliability. | 1. Three labelled test catalogues return a known phone with a source ID and timestamp. 2. Fixture results carry a visible demo label and never appear in live mode. | 5 | Must | 1 |
| US-03 F2 | As a buyer, I want consistent prices so that I can compare amounts in dirhams. | 1. Both '9 990,00 DH' and '9990 MAD' become 9990.00 MAD. 2. Missing, nonpositive and non-MAD amounts are excluded from ranking. | 3 | Must | 1 |
| US-04 F3 | As a buyer, I want to spot the lowest price so that I can choose quickly. | 1. Offers within one predefined variant sort numerically from low to high. 2. All offers tied for the minimum are marked as lowest. | 2 | Must | 1 |
| US-05 F1 | As a buyer, I want an explicit empty state so that I can revise my query. | 1. A successful search with zero matches shows a no-match message. 2. An all-source failure shows a retry action instead. | 1 | Must | 1 |
| US-06 F1 | As a buyer, I want working shops to respond independently so that one slow shop cannot block comparison. | 1. Three test collectors start before the first finishes. 2. When one exceeds a configured five-second timeout, its status is visible and two successful results remain. | 3 | Must | 2 |
| US-07 F2 | As a buyer, I want matching phones grouped correctly so that I avoid comparing incompatible offers. | 1. iPhone 17, 17 Pro, 256 GB and 512 GB are separated by model and capacity. 2. Case, charger and screen protector examples produce no phone offers. | 5 | Must | 2 |
| US-08 Extension | As a buyer, I want a condition filter so that used items do not distort new prices. | 1. New and used filters each return only the matching condition. 2. The all view separates condition groups and gives unknown items no cheapest badge. | 3 | Should | 2 |
| US-09 F1 | As a buyer, I want searches saved so that my comparisons survive a restart. | 1. SQLite retains the query, variant, condition, source, mode, price and time across restart. 2. A second observation preserves the earlier value. | 3 | Must | 2 |
| US-10 F1 | As a buyer, I want to compare selected Moroccan shops so that I can use actual offers. | 1. Three approved shop adapters each provide a dated listing for a shared test model with documented permission and retrieval mode. 2. A demonstration search returns at least two genuine shop results when the third fails. | 8 | Must | 3 |
| US-11 F3 | As a buyer, I want to open the original product so that I can verify the price. | 1. A real offer opens its exact approved retailer HTTPS product page. 2. Unsafe or absent URLs and fixture purchase links are disabled. | 3 | Must | 3 |
| US-12 F2 | As a buyer, I want TV and laptop variants separated so that I compare equivalent devices. | 1. Same-series TVs of different sizes form separate groups. 2. Laptop variants with different RAM or storage stay apart and laptop bags are excluded. | 3 | Must | 3 |
| US-13 F4 | As a buyer, I want dated price history so that I can see changes over time. | 1. Selecting a saved group displays the dated table and Chart.js series for the same condition. 2. A group without observations displays an empty state. | 5 | Should | 4 |
| US-14 F5 | As an administrator, I want protected access so that customers cannot change collectors. | 1. A valid administrator can open the control panel with a hashed password check. 2. Unauthenticated and ordinary users are denied and attempts logged. | 3 | Should | 4 |
| US-15 F5 | As an administrator, I want collector controls so that I can isolate a faulty shop. | 1. Disabling a source prevents its next call and enabling it restores calls. 2. Latest status and error time are visible without revealing secrets. | 3 | Should | 4 |
| US-16 F4 | As a buyer, I want to revisit a search so that I can inspect an earlier comparison. | 1. My saved queries appear newest first. 2. Selecting a query restores its category and observation date without exposing another session's history. | 3 | Should | 4 |
| US-17 Quality | As a buyer, I want reliable results so that I can trust the comparison. | 1. On 40 labelled listings, matching precision and accessory exclusion each reach 85% or more. 2. At least 90% of checked valid results have working retailer links. | 5 | Must | 5 |
| US-18 Quality | As a maintainer, I want automated checks so that I can detect regressions. | 1. A failing API test causes the CI job to fail. 2. A report shows at least 70% statement coverage for the API and normalization modules. | 3 | Must | 5 |
| US-19 F6 | As a buyer, I want better matching so that fewer unrelated products appear. | 1. Rules and classifier precision are compared on the same held-out examples. 2. If the model is unavailable or underperforms the rules, matching uses rules. | 5 | Could | 5 |
| US-20 Release | As a buyer, I want a dependable deployed service so that I can compare prices on my phone. | 1. HTTPS deployment passes a mobile search and rate-limit smoke test. 2. At least 19 of 20 predefined in-catalogue searches return a source and median latency is under eight seconds with three configured shops. | 5 | Must | 6 |
| US-21 Release | As a client, I want reproducible evidence so that I can assess the project. | 1. A reviewer can run the documented search and timeout scenarios from a clean setup. 2. The report identifies dataset modes, dates and measured results for every S2 KPI. | 3 | Must | 6 |
| US-22 F7 | As a buyer, I want a CSV download so that I can analyze saved prices. | 1. One selected search exports only its observations with source, date and MAD price. 2. The UTF-8 file reopens with the same row count and accented text intact. | 2 | Could | 6 |
| US-23 F8 | As a buyer, I want in-app checkout so that I can pay without leaving the app. | 1. A future implementation would require explicit order confirmation. 2. A cancelled transaction would create no charge. Both checks are excluded from this release. | 13 | Won't | Outside release |

## 3. Academic sprint plan

The relative weeks translate the S2 scope to Scrum. They do not assert that earlier calendar weeks contained development. The assignments below are forecasts subject to readiness. Seek shop permissions from the first week. If unavailable, keep US-10 blocked and report the gap.

| Sprint | Period | Goal | Selected US | SP |
|---|---|---|---|---:|
| 1 | Weeks 1–2 | Search three sample catalogues and compare one known phone variant. | 01, 02, 03, 04, 05 | 14 |
| 2 | Weeks 3–4 | Preserve correct phone results through mismatches, outages and restarts. | 06, 07, 08, 09 | 14 |
| 3 | Weeks 5–6 | Connect approved shops and expand variant rules to TVs and laptops. | 10, 11, 12 | 14 |
| 4 | Weeks 7–8 | Inspect trends and manage unhealthy sources. | 13, 14, 15, 16 | 14 |
| 5 | Weeks 9–10 | Validate matching and coverage, then test optional ML if capacity permits. | 17, 18, 19 | 13 |
| 6 | Weeks 11–12 | Deploy and rehearse with measured evidence, adding CSV only if ready. | 20, 21, 22 | 10 |

The forecast totals 79 SP, including 7 optional points. Leave the final two working days for contingency. Set up basic CI in week 3 and formalize the checks in Sprint 5. Drop optional work first if availability falls.

### 3.2 Sprint 1 tasks

| Story | Task | Assignee | Hours | Status |
|---|---|---|---:|---|
| 01 | Set up repository, FastAPI search contract and validation tests. | Oussama | 4 | Planned |
| 01 | Build React category selector, query form and input error tests. | Abdessamad | 4 | Planned |
| 02 | Define the listing schema, three local adapters and separate demo mode. | Oussama | 5 | Planned |
| 02 | Prepare three labelled catalogues, verify source badges and open the permission tracker. | Abdessamad | 4 | Planned |
| 03 | Parse MAD values as decimal amounts and reject invalid rows. | Oussama | 3 | Planned |
| 03 | Test spaces, decimal commas, missing values and unsupported currencies. | Abdessamad | 2 | Planned |
| 04 | Sort one predefined group and return all tied minimum IDs. | Oussama | 2 | Planned |
| 04 | Render MAD amounts and minimum labels, then verify ties on mobile. | Abdessamad | 3 | Planned |
| 05 | Distinguish empty success from source failure in the API and tests. | Oussama | 1 | Planned |
| 05 | Render and test no-match and retry states. | Abdessamad | 2 | Planned |

Estimate for Sprint 1 is 30 person-hours, 15 per student.

### 3.3 Sprint 2 tasks

| Story | Task | Assignee | Hours | Status |
|---|---|---|---:|---|
| 06 | Run collectors concurrently with individual timeouts and start basic lint/test CI. | Oussama | 4 | Planned |
| 06 | Simulate a slow source, verify overlapping calls and show source status. | Abdessamad | 3 | Planned |
| 07 | Parse model and capacity, reject accessories and isolate uncertain matches. | Oussama | 5 | Planned |
| 07 | Label 40 examples including lookalikes and check the expected groups. | Abdessamad | 5 | Planned |
| 08 | Standardize new, used and unknown conditions and constrain ranking. | Oussama | 3 | Planned |
| 08 | Implement the condition selector and test mixed and unknown cases. | Abdessamad | 3 | Planned |
| 09 | Add parameterized SQLite writes and retrieval by search ID. | Oussama | 4 | Planned |
| 09 | Test restart and repeated observations, verify dates and demo labels. | Abdessamad | 3 | Planned |

Estimate for Sprint 2 is 30 person-hours, 16 for Oussama and 14 for Abdessamad.

### Separate early release plan for the tentative 14 January 2027 defense

These are the two actual calendar windows available to prepare the early demonstration. They overlap the academic plan and add no extra capacity. Confirm the defense date and whether the instructor expects the whole S2 scope by then.

| Window | Priorities | Exit check |
|---|---|---|
| 17–30 December 2026 | Build the Sprint 1 phone flow. In parallel, ask three shops for permission to display prices and product links. Gather evidence on the board and prepare the S3 PDF. | Run a labelled three-source fixture search. Confirm the instructor can read the board. Review the PDF before the two-week deadline. |
| 31 December 2026 – 13 January 2027 | Prioritize comparable phone models, timeouts, condition and dated storage. Pull approved feeds and product links forward from Sprint 3 as soon as possible. Re-estimate and remove lower-priority work if necessary. | By 10 January freeze changes. On 11–13 January rehearse a two-source comparison, one outage and a restart. Keep a clearly labelled offline fallback. |

**Demo script.** Search for iPhone 17, select 256 GB and new, inspect the lowest comparable offer, switch to used and check that prices change independently. Confirm a case and a Pro model cannot win. Disable one test source, repeat the search and inspect the saved timestamp. Only open shop links for genuine offers.

**Release decision.** With fewer than two permitted sources, present a prototype and disclose the missing real-source acceptance criterion. With two, demonstrate the comparison and identify the third integration as outstanding. With three, test the full source requirement. Separate sample performance from live measurements. If the early date becomes final, request explicit scope agreement for anything deferred, including TV and laptop coverage. Do not count a partial story as accepted.

## 4. Sprint 1 events to document

- Planning — record participants, duration, the one-sentence goal, reasons for selecting US-01 to US-05 and source access risks.
- Daily Scrum — capture each member's yesterday, today and blockers on the same day.
- Review — document what passed the Definition of Done, unfinished work and reasons, client feedback and the sum of accepted points only. Clearly label any simulation.
- Retrospective — include one concrete action each for Start, Stop and Continue. Assign each action to a team member.

## 5. Proposed readiness and completion checks

**Ready** requires all five checks.

1. The story names a role, action, benefit and S2 feature or approved extension.
2. Two testable checks specify sample inputs and expected outcomes.
3. Both developers agree on the Fibonacci estimate and the Product Owner records its priority.
4. Required source permission, test data and API contracts are linked or marked inapplicable with a reason.
5. Both team members confirm the dependencies, assignee and demonstration scenario on the board.

**Done** requires all six checks.

1. The other student approves the code review.
2. All related unit and integration tests pass with saved output.
3. Both acceptance checks pass and the Product Owner records the decision.
4. Tests verify input handling and source-mode separation where relevant, with no unresolved critical defect.
5. Setup or usage notes and a reproducible test case are linked to the task.
6. The change runs in the shared test environment and the board links the evidence.

## 6. Monitoring and submission checklist

- Draw the ideal Sprint 1 burndown with a starting value of 14 SP. At the close of working days 1–10, the theoretical remaining points are 12.6, 11.2, 9.8, 8.4, 7, 5.6, 4.2, 2.8, 1.4 and 0. Keep actual velocity separate.
- Add a verified read-only instructor link showing the product backlog, planned sprints, sprint tasks and current statuses. Test the link from a separate viewer account.
- Risk 1 — coursework can reduce available hours. Review capacity before selection and return unstarted optional stories to the backlog.
- Risk 2 — dual roles can lead to self-approval. Require the other student to review each change and attach test evidence before acceptance.
- Optional bonus — add a Sprint 1 board with To Do, In Progress, Review and Done, plus a 10–15 line comparison with S2's sequential schedule.
- Confirm the two-week deadline from the instructor's message. If issued on 17 December, the target is 31 December 2026. Submit by email as PDF only using the instructor's pattern Livrable 3 [NumEquipe].pdf with the confirmed team number. Place the AI declaration last.

## 7. AI usage note for the team to complete

ChatGPT (Codex) reviewed the S2 specification and S3 instructions and drafted this working document, including proposed roles, stories, estimates, sprint plans and checklists for Parts 1–7. The team has yet to validate this draft. Before submission, name all tools actually used, identify the sections retained, and record the checks and changes the team actually performed. Both students must be able to explain the submitted work.
