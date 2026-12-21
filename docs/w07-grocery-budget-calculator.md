# W07 grocery budget calculator: team record

Status: **local checkpoint, preview only** (`release: { status: preview }`). Not pushed, not released.

| | |
|---|---|
| Branch | `w07/grocery-budget-calculator` |
| Base | `w05-parallel-base-3` = `2b5255687a411594bb80378e9cb32aa16754c450` |
| Head | the commit that adds this record (tip of the branch); last code commit `1cfda77` |
| Spec | `docs/w06-p04-batch2-approved.md` §C1, acceptance G01–G14, X01 |
| Core | `calculateGroceryBudget` via `batch2()` (`src/js/adapters/batch2.js`) through `runCore`, `CORE_VERSIONS.batch2` |
| Tool id | `grocery-budget` (`/tools/grocery-budget-calculator/`) |
| Guide id | `how-to-set-a-grocery-budget` (`/guides/how-to-set-a-grocery-budget/`) |

## Changed paths

All inside the team's owned paths; no shared file changed (ownership check clean).

- `src/tools/grocery-budget-calculator/index.njk`: page, approved SEO verbatim, form, result regions, education (method, three worked examples, seven FAQs).
- `src/tools/grocery-budget-calculator/tool.js`: controller wiring, client checks, core call, reconciliation guard, render, exports, print hook.
- `src/tools/grocery-budget-calculator/text.js`: shared wording (approved estimate note verbatim, period labels, dates, daily and usage sentences).
- `src/tools/grocery-budget-calculator/messages.js`: field-specific error copy for every core and client code.
- `src/tools/grocery-budget-calculator/csv.js`: typed CSV rows, exactly the approved columns.
- `src/tools/grocery-budget-calculator/print-model.js`: `buildPrint(model, choices)` from `p.*` and `pb.*`.
- `src/tools/grocery-budget-calculator/guide.njk`: supporting SEO guide.
- `tests/e2e/tools/grocery-budget-calculator.scenarios.cjs`: every acceptance row as data, plus `EVIDENCE`.
- `tests/e2e/tools/grocery-budget-calculator.spec.cjs`: the e2e spec.
- `docs/w07-grocery-budget-calculator.md`: this record.

## Behaviour summary

- Leads with budget, period and unallocated. Mode (amounts or percentages), spending so far and period dates are disclosed progressively; household size and the planning note sit under "More options".
- Blank "Spent so far" plans only (no left/over, no daily figure). An entered `0` is spending and produces a daily figure when dates are known.
- Custom periods ("Dates I choose") require start and end; the date fields move up under the period select. Weekly and fortnightly derive the end date from the start (shown as a preview), monthly requires a whole calendar month. "Spent up to" defaults to today in the visitor's time zone (`ui/today.js`).
- Period change and allocation-mode change on populated data ask through the shared confirm dialog. Cancel keeps everything, including a current result (G06). Confirm clears money values and dates and keeps names, percentages, household size and note. Currency change uses the shared money-field confirm.
- Utilisation: native `<meter>` (aria-hidden) capped at 100% visually; the text always gives the full value (for example 114.29%), the amounts, and the deficit. No benchmark or "typical household" copy.
- Weekly/monthly equivalents use the approved labels ("Weekly budget" / "Estimated weekly equivalent", "Monthly budget" / "Estimated monthly equivalent"), the original period amount is always shown beside an estimate, and the approved note is verbatim: "We use 52 weeks per year to estimate an average month. Your spending in a particular month may differ."
- Reconciliation guard (before render): category count matches input, categories sum to `allocated`, `allocated + unallocated = budget`, `actual + balance = budget`. Any mismatch shows the generic failure and no partial result.
- Planning note: never in CSV or copy text; printed only when "Your planning note" is ticked.

## Fixture coverage

Every row runs through the real page (`fixtures through the page` loop, plus targeted tests). Scenario ids are in `grocery-budget-calculator.scenarios.cjs`.

| Row | Covered by |
|---|---|
| G01 | `g01` (weekly, 30 + 25, size 4: allocated 55, unallocated 45, monthly estimate 433.33, per person 25.00); `g01b` (budget-only 120 monthly → weekly 27.69) |
| G02 | `g02` (0.03 at 50/25 → 0.01 each), `g02b` (0.01 tie to the category), `g02c` (JPY tie stays with first created); spec "G02 and F6: renaming categories keeps identities" |
| G03 | named errors: over-allocated amounts, over-allocated percentages, invalid precision 10.001, blank and duplicate names / missing amount / budget; `g03zero` (zero allocation valid) |
| G04 | `g04` (balance 30, 3 days, 10.00, 57.14%); `g04over` (114.29%, deficit 10, daily 0.00); CSV signed deficit test |
| G05 | `g05future` (as-of before the week counts 7), `g05expired` (as-of 8 Jan: no daily), `g05leap` (leap-February monthly); spec "a blank actual plans only; an entered zero is spending"; named error "dates without an actual" |
| G06 | spec G06 group: stale blocks print/CSV/copy; period cancel/confirm; mode cancel/confirm; 114.29% full bar + full text, no benchmark copy |
| G07 | `g07` (29 Feb 2028 alone, 81.75 for 1 day), `g07plan` (no actual → no daily) |
| G08 | `g08` (3 days, 2 left, balance 8.99, daily 4.50, weekly 23.33, monthly 101.11) |
| G09 | `g09` (22 Dec 2027–25 Jan 2028: 35 days, 25 left at 10.00); `g09y2000`, `g09y2028` (29 days), `g09y2027`, `g09y2100` (28 days) |
| G10 | `g10` (percentages reconcile, 0.01 deficit, daily 0.00 on 1 Mar), `g10before` (3 days left before start), `g10after` (zero days, no daily) |
| G11 | named errors: missing custom dates, reversed, before 2000, after 2100, spending without an as-of date, partly typed date (not WebKit, which cannot hold a partial date) |
| G12 | `g12week` (→ 2 Mar 2028), `g12fortnight` (→ 9 Mar 2028); named errors: week ending after 2100, partial calendar month, week of the wrong length |
| G13 | `g13jpy` (JP¥1/day), `g13kwd` (KWD 0.001/day), `g13max`; spec "repeated maximum KWD inputs give identical results"; CSV KWD precision |
| G14 | `g14custom` (estimated monthly 303.33), `g14monthly` (keeps 280); both 240 left, 10.00/day |
| X01 | keyboard test; axe empty/error/result at 320 and 1280 px; reflow at 320 px with 12 categories; no-JS (F13); F7 literal HTML-like labels + formula-guarded CSV; F8 no requests/storage; print view and option tests; guide axe; release gating by the shared framework (preview) |
| R1 | form behaviour "categories start empty; default names editable, selected on focus, never repeat" |
| R2 | form behaviour "fields side by side keep their controls in line when one shows an error" |
| R3 | named-error group and F15: messages name the category ("Shorten Produce’s name…") and sit on the field to fix; no partial result |
| R4 | leftover units explained: rounding sentence in the method and print endnote (largest remainders, ties to the first listed, unallocated last); daily rounding sentence beside the exact balance; `g02`, `g02b`, `g10` assert the resulting amounts |
| F4 | strict money parsing per currency |
| F15 | limits: amount limit, 61-char label, 241-char note (no silent truncation), Add disabled with the limit message at 12 categories |

## Commands and results

All in the worktree, Windows 11, Node per `package.json`. `npm test` and the own-spec counts are at `383f28b`. The full suite ran once, as briefed, at `68e447b`; the only later change (`383f28b`) is in this tool's `print-model.js` and its spec, covered by the own spec in all three engines, `npm test` and the evidence re-run.

| Command | Workers | Result |
|---|---|---|
| `npm test` | default | **330 pass, 0 fail** (includes rehearsal and budget tests) |
| own spec, chromium | 2 | **84 passed, 0 skipped, 0 failed** |
| own spec, firefox | 2 | **75 passed, 9 skipped, 0 failed** (8 Chromium-only PDF print tests, 1 clipboard test) |
| own spec, webkit | 2 | **74 passed, 10 skipped, 0 failed** (8 print, 1 clipboard, 1 partly-typed date) |
| own spec, all three together | 2 | 233 passed, 19 skipped, 0 failed (2.3 min) |
| full `npm run test:e2e` under the heavy-run lock, at `68e447b` | 4 | **630 tests: 584 passed, 46 skipped, 0 failed** (2.4 min) |
| `git diff --check w05-parallel-base-3 HEAD` | – | clean (exit 0) |
| `node scripts/check-ownership.cjs w05-parallel-base-3 HEAD --owner claude --tool grocery-budget-calculator` | – | OK: all changed files are claude's grocery-budget-calculator paths |
| `EQUALIZE_EVIDENCE_PORT=4442 node scripts/review-evidence.cjs grocery-budget-calculator` under the lock, at `1cfda77` | – | exit 0, 44 files; every print within its ceiling |

## Budgets (rehearsal build, gzip, minified)

| Measure | Bytes | Limit |
|---|---|---|
| Page JS excluding cores (47-module graph) | **27,039 B (26.4 KB)** | 40 KB |
| Page JS including cores | **47,720 B (46.6 KB)** | 70 KB |
| Tool's own modules only | 11,208 B | – |
| Page HTML | 10,362 B | 35 KB |

`fw.budgetIssues` reports no issues for the build.

## Evidence

Location: `.local/review/grocery-budget-calculator/` in the worktree (git-ignored).

44 files (`index.md` describes each):

- Screens at 1280 and 375 px: empty, tools hub, guide, results (budget only, weekly, family month by percentage with spending, over budget, payday to payday), errors (categories: R3; dates: G11 reversed).
- Print PDFs, A4 and Letter, colour and ink, with PNGs:

| Print | A4 colour | A4 ink | Letter colour | Letter ink |
|---|---|---|---|---|
| weekly (`g01`) | 1 | 1 | 1 | 1 |
| family month + planning note | 1 | 1 | 1 | 1 |
| over budget (`g04over`) | 1 | 1 | 1 | 1 |
| long: 12 categories + note + spending log | 2 | 2 | 2 | 2 |

Finding from the first evidence run (at `68e447b`): the family + note print was **2 Letter pages**. The evidence script loads Inter (Google Fonts) as a visitor would, while the e2e helpers block fonts, so the spec's ceiling test passed on fallback fonts with only 0.8 mm to spare. Fixed in `383f28b`: past four categories the allocation table drops the initials badges (compact rows), and the daily sentence prints only when it adds something the per-day row doesn't (period ended or not started, nothing left). Measured print-root height for that case on Letter (250.4 mm usable): **237.3 mm with Inter, 233.3 mm with fallback fonts** (was 253.6 / 249.6).

Print ceilings (proposed; no approved W04 grocery PNG exists): **1 page** for typical use, including a family month with the planning note; **2 pages maximum** for 12 categories with the note and the spending log. Tested A4 and Letter, colour and ink:

| Print case | A4 / Letter pages (ceiling) |
|---|---|
| `g01` weekly, two categories | ≤ 1 |
| `g01b` budget only | ≤ 1 |
| family month + note | ≤ 1 |
| `g04over` over budget | ≤ 1 |
| long (12 categories, custom dates, over budget) | ≤ 2 |
| long + note + spending log | ≤ 2 |

## Proposed guide copy (for founder approval)

- URL: `/guides/how-to-set-a-grocery-budget/`
- Title (57 chars): **How to Set a Grocery Budget: Weekly or Monthly | Equalize**
- H1: **How to set a grocery budget for a week, a month or payday to payday**
- Description (146 chars): **How to plan a grocery budget for a week, a fortnight, a month or payday to payday, split it into categories and see what's left to spend each day.**
- Primary intent: "how to set a grocery budget"
- Structure: key points (5), choosing a period, choosing an amount (no benchmarks), categories with a worked example, weeks/months and estimates with a worked example and inline tool card, tracking what's left with a worked example, sharing with a household, 5 FAQs. No statistics, no sources needed (no external claims).

## Description extension proposal

None needed. The approved tool description is 110 characters, inside the 110–165 range.

## Change requests

### CR-pending-grocery-budget-calculator-1: app-bridge copy for the grocery budget (urgency: before release)

- Reproducer: `src/_data/bridge.js` has no grocery entry and says Batch 2 copy needs founder approval. The validator requires `tool.bridge` to be a registered key, so the page uses the interim key `expense-split`, whose heading ("All settled. Want to skip the spreadsheet next time?") does not fit a grocery budget.
- Expected: a grocery-specific message after a result, pointing to shared shopping and expenses (spec §C1 SEO: "CTA points to shared shopping and expenses").
- Proposed interface: add `'grocery-budget': entry(heading, explanation, 'calculator')` to `src/_data/bridge.js`, then change `bridge:` in `index.njk` to `grocery-budget` (one-line tool change).
- Proposed copy: heading "Your grocery budget is ready. Want to share the shopping too?"; explanation "Keep a shared shopping list and log grocery spending as it happens, so everyone can see what's left." Needs founder approval and product confirmation against the live app.
- Fixtures affected: none (bridge copy is not asserted by the spec).

### CR-pending-grocery-budget-calculator-2: shared utilisation meter component (urgency: low)

- Reproducer: the design system has no screen bar or meter component, and per-tool screen CSS is not allowed. The tool uses a native `<meter>` inside the shared `callout`, which renders with each browser's default styling and size.
- Expected: a token-styled utilisation bar consistent with the print `pb.bar` block (bill tracker and mental-load may need the same).
- Proposed interface: a `meter` macro or class in the shared components (`.meter`, `.meter--over`), decorative (`aria-hidden`) with the value carried by adjacent text, capped at 100%.
- Fixtures affected: G04, G06 (the spec checks the capped value and the full text; both would remain valid).

### Note (no CR): identity sequence for categories

`ui/identity.js` allows only the kinds `task`, `member` and `room`. Categories use `identity.allocator('task')`, which gives correct stable creation-order identities; only the internal kind name is a mismatch. A `category` kind could be added to the shared module later if wanted.

## Deferred links (future related ids)

- Tool `related`: `printable-shopping-list`, `household-bills` (household bills calculator), `first-apartment` (first apartment checklist), per spec §C1 SEO. Left empty until those ids are registered; `related` only accepts registered ids.
- Guide `related`: future shopping-list and household-bills guides.

## Manual gaps

- Screen readers (NVDA, VoiceOver) not run; automated axe and keyboard tests only.
- Firefox and Safari print dialogs not checked by hand; print page counts are measured with Chromium `page.pdf`.
- Clipboard copy is tested in Chromium only.

## Known limitations

- Interim bridge copy (CR-1) must be replaced before release.
- Native `<meter>` default styling (CR-2).
- Print ceilings are proposed, as there is no approved W04 grocery print target.
- The e2e print ceilings run on fallback fonts (Google Fonts are blocked for hermetic runs); Inter text is slightly taller. The family case keeps about 13 mm of Letter headroom with Inter. A framework-level option to run print ceilings with the real font would close this gap for every tool (suggestion for the integrator, not a CR from this team).
- WebKit cannot hold a partly typed date, so that error case is skipped there (other engines cover it).
- Daily averages depend on the visitor's own "Spent up to" date; it defaults to today in their time zone and can be changed.
