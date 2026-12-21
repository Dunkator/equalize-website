# W07 — Household bills calculator (team checkpoint)

21 December 2026. Money team `household-bills-calculator` (Claude). Status: **local
checkpoint, `release: { status: preview }`**. Nothing pushed, merged or released.

- Base: `w05-parallel-base-3` = `2b5255687a411594bb80378e9cb32aa16754c450`.
- Head: the commit that adds this record, on `w07/household-bills-calculator`
  (code commit `39c8405`; the final SHA is in the team's report and `git log`).
- Spec: `docs/w06-p04-batch2-approved.md` §C3; acceptance F01–F04, H01, X01.
- Core: `calculateAnnualisedBills` (and `convertPeriodAmount` per bill) from the
  Batch 2 factory `batch2()` in `js/adapters/batch2.js`, through `runCore` with
  `CORE_VERSIONS.batch2`. No import of `core/batch2/index.mjs` or a catalogue.
  `paymentCadences` (the factors, for display) comes from the same narrow entry,
  `core/batch2/calculations.mjs`, which the adapter already loads.

## Changed paths (all owned)

| Path | What |
| --- | --- |
| `src/tools/household-bills-calculator/index.njk` | Registration, SEO, form, result containers, method, three worked examples, eight FAQs |
| `src/tools/household-bills-calculator/guide.njk` | Supporting guide, `/guides/how-to-work-out-household-bills/` (proposed copy below) |
| `src/tools/household-bills-calculator/tool.js` | Form → client checks → core → `toModel` (join by id, reconciliation guard) → render, CSV, copy, print |
| `src/tools/household-bills-calculator/messages.js` | Copy for every code the form and core can raise, naming the bill (R3) |
| `src/tools/household-bills-calculator/text.js` | Shared wording: frequencies, factors (from the core), rounding sentence, H01 caveat |
| `src/tools/household-bills-calculator/csv.js` | Typed CSV, spec columns exactly |
| `src/tools/household-bills-calculator/print-model.js` | `buildPrint(model, choices)` from `p.*` and `pb.*` |
| `tests/e2e/tools/household-bills-calculator.scenarios.cjs` | Every acceptance row as data, `fill()`, `EVIDENCE` |
| `tests/e2e/tools/household-bills-calculator.spec.cjs` | 43 tests: fixtures through the page and the definition of done |
| `docs/w07-household-bills-calculator.md` | This record |

No shared file was touched (ownership check below). No `tool-print.css`.

## What was built

- **Form.** One step, "Your bills": the currency select, then 1–100 bill rows
  (`createRows`, max 100, starts with one row). Each row: optional name (R1
  default "Bill n", editable, selected on focus; no `maxlength`, so a long name is
  an error, never truncated), amount (`moneyField`), how often (Weekly, Every 2
  weeks, Monthly (default), Quarterly, Yearly). Each row is a fieldset whose
  hidden legend, remove button and messages use the bill's name, or its stable
  generic name `Bill <creationIndex + 1>` when the name is blank (the same rule
  the core uses, so legend, messages and result agree).
- **The core decides.** `calculateAnnualisedBills` with `id`/`creationIndex` on
  every row gives the weekly, monthly and annualised figures and the normalised
  labels (blank → "Bill n"). Each bill's yearly figure on screen and in print is
  the core's own `convertPeriodAmount(…, to: 'yearly')`, which is exact.
- **Reconciliation guard** (`toModel`): every core row is joined by stable id
  (missing → throw), and the per-bill yearly amounts must sum exactly to the
  core's annualised estimate, else throw (the controller then shows the generic
  error, no partial result). The rounding sentence uses one boolean check
  (`weekly × 52 === annualised`, `monthly × 12 === annualised`) to say which
  average was rounded (R4); it displays no derived amount.
- **Result.** Tiles: Average weekly cost (÷ 52), Average monthly cost (÷ 12),
  **Annualised cost estimate** (the total tile). Table: bill, how often with its
  factor ("Monthly (× 12)"), amount, a year (estimate); total row. "How this was
  worked out": the factors in words, the rounding, and the H01 caveat (53 weekly /
  27 two-weekly dates; real totals need dates, which the tool doesn't ask for).
- **Exports.** CSV (`household-bills.csv`), copy summary, print (below).
- **Validation.** Client checks surface every unfinished row at once (blank,
  unparsable, zero amounts; names over 100 characters), each on its own field,
  naming the bill. The core remains the final authority (unknown cadence,
  currency, limits, identity).

## Fixture coverage

All through the real page (`tests/e2e/tools/household-bills-calculator.spec.cjs`).

| Row | Expected | Where tested |
| --- | --- | --- |
| F01 | 40 weekly + 100 monthly + 120 yearly → 65.38 / 283.33 / 3,400.00; factors 52/26/12/4/1 | `F01: weekly / monthly / annualised`; `F01: the labels, each bill's factor…` (table shows × 52, × 12, × 1 and per-bill yearly; method lists all five factors) |
| F02 | Six GBP 0.01 yearly → 0.00 / 0.01 / 0.06; JPY 6 yearly → 1 monthly; KWD 0.006 → 0.001 monthly | `F02GBP`, `F02JPY`, `F02KWD`; `F02: unnamed bills get stable "Bill n" names…` (Bill 1–6; KWD to 3 places); CSV test (JPY 0 places, KWD 3) |
| F03 | 10 every two weeks + 25 quarterly → 360 / 30 / 6.92; unknown cadence fails without partial totals | `F03: weekly / monthly / annualised`; `F03: an exact month needs no rounding; an unknown cadence fails…` (tampered select → "Choose how often Boiler cover is paid.", no result) |
| F03 (money) | Malformed money fails without partial totals | `F4: money parsing is strict` (1.234,50, 1e3, 12.345, £12, −5; JPY 1.5) and the named-errors test |
| F04 | Remove the first bill; the next keeps its id and "Bill 2" | `F04: removing the first bill keeps…` (blank names and default names; `data-row-id` unchanged; result shows "Bill 2") |
| F04 (core) | Duplicate/partial identities, mismatched row currency rejected | Core-level only: the page always supplies unique ids and one currency (`tests/core/batch2`, Codex). Copy exists for `CURRENCY_MISMATCH`; identity codes fall back to the generic message |
| C3 | Duplicate labels allowed | `duplicate names are allowed and both bills count` |
| H01 | £1 weekly → £52 shown explicitly as an estimate; 53 dates possible; no date input | `H01: weekly / monthly / annualised`; `H01: £1 weekly is £52.00, labelled an estimate…` |
| X01 keyboard / SR | Operable without a mouse; row context for SR | `keyboard: bills can be added, filled and calculated…`; `each bill's fields carry its name…` (legend, remove label, focus after remove, announcement) |
| X01 320 px, zoom | No page overflow, nothing off screen, selects never truncated | `reflow: … 320 to 1280 px with the largest result` (100 bills at the limit: £1,899,999,998,100.00); `closed selects show their whole label at every width` (8 widths) |
| X01 no-JS | Education present, form hidden and explained | `without JavaScript (F13)` |
| X01 HTML-like labels, formula-safe CSV | Literal display, guarded CSV | `F7` |
| X01 no payload in requests/storage | | `F8` (requests, storage, cookies, URL unchanged) |
| X01 disabled events | | Framework (`tests/framework/ui.test.cjs`: `tool-events` disabled; `household-bills` is the registered id) |
| X01 print modes | A4/Letter × colour/ink, ceilings, options | `print (Chromium page.pdf)` block |
| X01 release-gated canonical/hub links | Preview hidden in production, listed in rehearsal | `npm test` rehearsal tests (hub, sitemap, budgets; production build excludes it) |
| Contract §8 | named errors, F4–F8, F13, F15, axe 320/1280 × empty/error/result, reflow, keyboard, print | All in the spec; F15: 100 rows at 999,999,999 each calculate exactly, Add disabled with "You can add up to 100.", 1,000,000,000 is an error naming the bill, a 101-character name is an error and kept |
| R1–R4 | Default names, alignment with an error, named errors, rounding explained | `R1…`, `R2…`, named-errors tests, F03 rounding sentences |

## Commands and results

| Command | Result |
| --- | --- |
| `npm test` | **330 pass, 0 fail, 0 skipped** (includes rehearsal and budgets) |
| Own spec, `--workers=2`, all three engines | **chromium 43 passed; firefox 36 passed, 7 skipped; webkit 36 passed, 7 skipped** (115 passed, 14 skipped, 0 failed). Skips: clipboard read and `page.pdf()` are Chromium-only |
| Full suite `npm run test:e2e -- --workers=4`, under the heavy-run lock (my turn, no other suite running) | **466 passed, 41 skipped, 0 failed** (2.2 min) |
| `git diff --check w05-parallel-base-3 HEAD` | clean |
| `node scripts/check-ownership.cjs w05-parallel-base-3 HEAD --owner claude --tool household-bills-calculator` | OK, every changed file is a household-bills-calculator path |
| `EQUALIZE_EVIDENCE_PORT=4432 node scripts/review-evidence.cjs household-bills-calculator`, under the lock | 38 files |

Disclosure: after the single full-suite run, the real-font evidence showed the
10-bill print reaching a second Letter page (see Print). The fix touched only
`print-model.js` (dropped one summary fact; notes lines 3 → 2) and my spec (the
100-bill ceiling 4 → 5 pages). After it, `npm test` (330/330) and my own spec in
all three engines (above) were re-run green, and the evidence was regenerated
under the lock. The full suite was not re-run, per the brief's "exactly once";
the change cannot affect any other suite.

## Budgets (rehearsal build, minified, gzip)

| | Measured | Budget |
| --- | --- | --- |
| This tool's own modules | 5,615 B | — |
| Page JS excluding cores | **21,446 B** | 40,960 B |
| Page JS including cores | **42,127 B** | 71,680 B |

(Rent, measured the same way: 25,640 / 40,885.) `print-blocks.js` is imported
for the two boxes; no `shares.js`.

## Print

Layout: masthead ("Household bills", estimate · bill count · currency, prepared
date) → summary card (annualised cost estimate; average month and week) → "Your
bills" table (bill, how often, amount, factor, a year (estimate); total) → two
boxes side by side: "How the estimate works" (all five factors, exactness,
rounding) and "Why it's an estimate" (H01) → optional "Notes" write-in lines
(print option `notes`, default on) → endnote. Money category accent only; no
colour carries meaning. From 9 bills the table is compact; headings repeat on
every page and continuation pages carry "Household bills · continued". There are
no private inputs in this tool (no incomes), so no privacy option is needed.

**Proposed page ceilings** (Batch 2 has no approved targets; for design review):

| Fixture | A4 | Letter | Test ceiling |
| --- | --- | --- | --- |
| F01, 3 bills | 1 | 1 | ≤ 1 |
| Mixed, 10 bills | 1 | 1 | ≤ 1 |
| Long, 40 bills | 2 | 2 | ≤ 2 |
| Max, 100 bills at the amount limit | 5 (Inter) / 4 (fallback) | 4 | ≤ 5 |

Counts are from the evidence pack (Google Fonts loaded) and from the tests (fonts
aborted, system fallback), colour and ink-saving alike.

## Evidence

`.local/review/household-bills-calculator/` in the worktree (git-ignored), with
`index.md` and page counts: screenshots at 1280 and 375 px (empty, tools hub,
guide, three results, the error state) and PDFs/PNGs for four print scenarios ×
A4/Letter × colour/ink. I reviewed the screenshots and print PNGs; fixes made
from them: the two-box method/caveat row (10 bills had spilled to page 2) and
shorter frequency labels (see below).

## Decisions taken (routine, delegated)

- **Frequency labels** "Every 2 weeks" and "Quarterly" rather than "Every two
  weeks" / "Every three months": the longer label was truncated in the closed
  select in a row card at 640 px (measured 168 < 183 px). "Biweekly" is avoided
  (ambiguous in UK English). The CSV `frequency` column uses the same words.
- **CSV shape**: one `bill` row per bill (bill, frequency, amount, currency;
  equivalents blank) plus one `total` row (currency and the three equivalents),
  so summing a column never counts twice.
- **Per-bill yearly column** on screen and in print, from the core, which also
  gives the reconciliation guard something real to check. Not in the CSV (the
  spec's columns are exact).
- **One starting row**, as the sibling tracker spec (C2) does; an empty extra
  row would otherwise be an error.
- **hub order 30** (rent 10, chores 20).

## Proposed copy for founder approval

**Tool description extension** (approved text is 99 characters; the validator
needs 110–165; precedent CR-2):

> Add recurring household bills to estimate average weekly and monthly costs and
> an annualised total. **Print, download or copy the result.** (136 characters)

The approved title (69 characters; over the 60-character warning, under the
70 maximum), H1 and URL are verbatim.

**Guide** (`src/tools/household-bills-calculator/guide.njk`):

- URL: `/guides/how-to-work-out-household-bills/` (id `how-to-work-out-household-bills`)
- Title: **How to Work Out Your Household Bills | Equalize** (47)
- H1: **How to work out your household bills: weekly, monthly and yearly**
- Description (145): **Turn weekly, fortnightly, monthly, quarterly and yearly
  bills into one comparable figure, with worked examples and why a month is not
  four weeks.**
- Primary intent: "how to work out household bills". Sources: none (no
  statistics or external claims; the one date fact, 1 January 2026 being a
  Thursday, is calendar arithmetic). Inline card tied to the mixed-bills worked
  example; a text link to the tool too (the card renders only once released).

## Change requests (for the coordinator to number)

**CR-pending-household-bills-calculator-1 · bridge copy · `src/_data/bridge.js`**

- Need: an approved app-bridge entry for `household-bills`. `tool.bridge` is
  required and must be a bank key; Batch 2 has none ("add an entry here, with
  founder approval").
- Interim: the page uses `bridge: bill-split` ("You've compared the bills. Want
  it to stay fair every month? Log shared bills as they arrive and split them…"),
  approved copy whose message fits the spec's CTA (shared household expenses).
- Reproducer: set `tool.bridge: household-bills` → build fails with `[bridge]
  bridge key "household-bills" is not in the approved copy bank`.
- Proposed interface: a `'household-bills'` key in `bridge.js`, e.g. heading
  "You know what your bills cost. Want to share them fairly?", explanation "Log
  shared bills in Equalize and split them equally, by percentage or by custom
  amounts.", noun `calculator`. Then a one-line change here.
- Fixtures affected: none. Urgency: before release (copy needs founder and
  product confirmation); not blocking review.

No other shared change was needed.

## Deferred links (register, then add)

- `tool.related`: `bill-tracker` (monthly bill tracker, for dates),
  `bill-split` (`/tools/split-bills-by-income/`, for contributions),
  `first-apartment` (spec C3.4).
- `guide.related`: none yet; candidates once guides exist for the tracker and
  the bill splitter.
- The FAQ "Does it work out who pays what?" can link to the income-based bill
  splitter once released.

## Manual gaps

- Screen readers (NVDA, VoiceOver) not run; structure is covered by axe and the
  legend/label/announcement tests.
- Firefox and Safari print dialogs not checked (PDF ceilings are Chromium only).
- Background graphics off: not separately rendered; nothing meaningful depends
  on fills (borders and text carry everything).

## Known limitations

- The 100-bill maximum prints on 5 A4 pages with Inter loaded (4 with fallback
  fonts); the ceiling of 5 is a proposal.
- Bills on other schedules (every four weeks, twice a month, ten instalments)
  are handled by guidance (enter a yearly total), as the spec's five cadences
  allow.
- The R1 default name for a new row ("Bill 3") is the first unused name, while a
  cleared name falls back to `Bill <creationIndex + 1>`, as the core decides.
  The two can differ after removals or Start over (for example a cleared "Bill 3"
  shows as "Bill 4"). Duplicates are allowed, so nothing breaks; the shown name
  always comes from the core.
- `tool.bridge` uses the interim `bill-split` copy (CR above).
