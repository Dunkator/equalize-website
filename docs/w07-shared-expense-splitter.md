# W07 — Shared expense splitter (`shared-expense-splitter`): checkpoint record

21 December 2026. Money-tool team `shared-expense-splitter` (Claude side),
working for the integrator. Local checkpoint only: `release: { status: preview }`,
nothing pushed, merged, released or deployed.

| | |
| --- | --- |
| Spec | `docs/w06-p01-batch1-approved.md` §C3, acceptance P01 **S1–S8** (not the shopping S01–S03) |
| Core | `settleExpenses` (money core) through `runCore`, `CORE_VERSIONS.financial` |
| Tool id / URL | `expense-split` · `/tools/shared-expense-splitter/` |
| Guide id / URL | `how-to-split-shared-expenses` · `/guides/how-to-split-shared-expenses/` (proposed) |
| Branch / worktree | `w07/shared-expense-splitter` · `.local/shared-expense-splitter` |
| Base | `w05-parallel-base-3` = `2b5255687a411594bb80378e9cb32aa16754c450` |
| Head | see `git log -1` on the branch (this record is in the checkpoint commit) |
| Ports | e2e 4420 (dev 4421), evidence 4422 |

## 1. Changed paths

All inside the team's own paths (scoped ownership check clean, §4):

- `src/tools/shared-expense-splitter/index.njk` — front matter, form, result containers, education (method, four worked examples, eight FAQs).
- `src/tools/shared-expense-splitter/guide.njk` — the supporting SEO guide.
- `src/tools/shared-expense-splitter/tool.js` — form, client checks, core call, `toModel` with the reconciliation guard, render, exports.
- `src/tools/shared-expense-splitter/messages.js` — copy for every core and client code this form can produce (R3).
- `src/tools/shared-expense-splitter/text.js` — display wording shared by screen, print, CSV and copy.
- `src/tools/shared-expense-splitter/csv.js` — the two typed CSV files.
- `src/tools/shared-expense-splitter/print-model.js` — `buildPrint(model, choices)`.
- `src/tools/shared-expense-splitter/tool-print.css` — the payments panel and balance cards (shared print tokens only).
- `tests/e2e/tools/shared-expense-splitter.scenarios.cjs` — every acceptance row as data, plus `EVIDENCE`.
- `tests/e2e/tools/shared-expense-splitter.spec.cjs` — the definition-of-done spec.
- `docs/w07-shared-expense-splitter.md` — this record.

## 2. What was built

**Journey (C3.2):** people → expenses (what for, amount, paid by, split between) → "Work out who owes whom" → payments, balances, ledger → print, two CSVs, copy.

- **Inputs (C3.3).** Two generic people ("Person 1", "Person 2", R1), 2–20. No expenses initially; "Add an expense" adds a row with the editable default "Expense n" (R1), up to 200. One currency select for the session (confirmed clear-on-change from the framework). Each expense: label (optional; blank falls back to the core's "Expense n"), amount (`moneyField`, parsed only by the core), payer (select; starts as "Choose who paid", so a payer is never assumed), and a "Split between" disclosure with a checkbox per person, everyone ticked by default; the summary says "everyone", the names, or "nobody yet".
- **Payer outside the participants (S2)** is allowed and explained in the step hint, method and FAQs.
- **Joint payments (C3.3):** one expense per paid portion; hint, worked example and FAQ explain it, and the `joint` fixture tests per-portion rounding.
- **People added later** join only the expenses still shared by everyone; a chosen subset is never widened.
- **Removing a referenced person (S7)** asks first through the shared confirm dialog, naming the expenses they paid for and how many they share, and any expense they were the only sharer of. On confirmation the payer choice becomes blank ("Choose who paid") and they leave the participant lists; the page then asks for the missing choices. Nothing is reassigned silently. Removing someone nobody depends on asks nothing.
- **Result (C3.5).** A heading ("1 payment settles everything", "3 payments settle everything" or "Already balanced"); the transfer list as sentences ("Sam pays Alex **£45.00**", or "Already balanced: nobody needs to pay anyone."); person tiles ("To receive / To pay / Nothing to settle", amount, paid and fair share); a total tile; a balances table (Paid, Fair share, Balance in words: "Receives £45.00", "Pays £45.00", "Settled"); the ledger (expense, paid by, split between, each share, amount) in a disclosure; and "How this was worked out", including R4 (which expenses had leftover units and who took them, read from the core's allocations).
- **The page never computes an amount.** `toModel` joins the core's value to names by stable id. The **reconciliation guard** throws (generic error, no partial result) unless every expense's allocations sum to it, paid and shares each sum to the total, every balance is paid − share, balances sum to zero, and applying the transfers in order leaves every balance at exactly zero with positive amounts only.
- **Privacy.** No storage, requests or URL state (F8 test). No bank, contact or payment details are collected. "A record only" wording on print and copy.

## 3. Fixture coverage

All through the real page (`tests/e2e/tools/shared-expense-splitter.spec.cjs`), data in `…scenarios.cjs`.

| Row | Fixture | Where tested |
| --- | --- | --- |
| S1 | A pays 90 for ABC; C pays 30 for AB → shares 45/45/30, balances +45/−45/0, B→A 45 | `fixtures › S1`; `S1: shares, totals and the ledger reconcile`; CSV exact content; S8 |
| S2 | A pays 30 for BC → +30/−15/−15; B→A 15 then C→A 15 | `fixtures › S2`; `S2: the payer can be outside…` (ledger row); copy text |
| S3 | A pays 10 for ABC → 3.34/3.33/3.33; B, C each → A 3.33 | `fixtures › S3`; `S3 and R4` (per-expense shares, leftover named); F6; S8 |
| S4 | A pays 20 for AB; B pays 20 for AB → balanced | `fixtures › S4`; balanced CSV (header only); copy; print ceiling |
| S5 | A pays 10 for A → paid/share 10, no transfers | `fixtures › S5`; `S4 and S5: "Already balanced"…` |
| S6 | Empty participants / missing payer / negative expense → block, retain row | `S6 and named errors` (7 cases incl. zero, missing amount, duplicate names, no expenses); `several problems surface together` |
| S7 | Remove referenced member → resolve references, no silent reassignment | `S7` (3 tests: payer and sharer, sole sharer, unreferenced) |
| S8 | Applying transfers clears every balance exactly; positive, deterministic | `S8` for s1, s3, trip and the 46-expense ledger: both CSVs parsed as integer minor units, transfers applied, all zero; recalculation gives byte-identical files |
| F1–F3 | Rounding and precision | S3 (GBP), `jpy` (JP¥334/333/333), `kwd` (KWD 0.334/0.333/0.333); CSV precision test |
| F4 | Strict parsing | `F4` (1,234.50 accepted; 1.234,50, 1e3, 12.345 rejected, named) |
| F5 | Stale state and disabled exports | `F5` (amount edit, participant change, payer change; all four export buttons) |
| F6 | Identity through renames | `F6` (payer choice, shares and transfers follow the rename) |
| F7 | Hostile text and CSV guarding | `F7` (literal display; both CSVs formula-guarded) |
| F8 | Privacy recorder | `F8` (no requests, storage or URL change through calculate and both downloads) |
| F11 | Long print | print ceilings (below), appendix test |
| F13 | No JavaScript | `without JavaScript (F13)` |
| F15 | Limits | `F15` (amount over 999,999,999 named; 200 expenses; 20 people) |
| R1–R4 | Review items | R1 default names; R2 alignment with errors; R3 every message names the expense or person; R4 leftover sentence |
| — | Joint payment as two portions | `fixtures › JOINT` (Jo pays Alex £19.99) |
| — | W04 approved example (8 expenses, 4 people) | `fixtures › TRIP` reproduces the approved printable's figures exactly (£190.23, £68.83, £58.06) |

Accessibility: axe in empty, error and result states (ledger open) at 320 and 1280 px; reflow at 320 and 1280 px with a 27-character name and the ledger and a participant list open; a keyboard-only settlement with focus checks; guide page axe-clean.

Exports: both CSVs (exact bytes, filenames, JPY/KWD precision, header-only payments file when balanced); copy text (Chromium; clipboard read is Chromium-only in Playwright).

Print: page ceilings A4/Letter × colour/ink; print view content; options; stale result prints the notice only.

## 4. Verification

All run in the worktree on 21 December 2026 against the code in commit `511c88c` (this record's commit changes only this file).

| Command | Workers | Result |
| --- | --- | --- |
| `npm test` (unit, core, rehearsal, budget and content checks) | — | **330 passed, 0 failed, 0 skipped** |
| `EQUALIZE_E2E_PORT=4420 npx playwright test tests/e2e/tools/shared-expense-splitter.spec.cjs --workers=2` (Chromium, Firefox, WebKit) | 2 | **153 passed, 18 skipped, 0 failed** (2.2 min). The 18 skips are the Chromium-only print and copy tests (6 × 3, skipped in Firefox and WebKit by design: Playwright prints PDFs and reads the clipboard in Chromium only) |
| Full suite `npm run test:e2e -- --workers=4`, once, under the machine-wide heavy-run lock | 4 | **504 passed, 45 skipped, 0 failed** (2.2 min), exit 0 |
| `EQUALIZE_EVIDENCE_PORT=4422 node scripts/review-evidence.cjs shared-expense-splitter`, under the same lock, after the suite | — | exit 0, 40 files |
| `node scripts/check-ownership.cjs w05-parallel-base-3 HEAD --owner claude --tool shared-expense-splitter` | — | OK: every changed file is in this team's paths |
| `git diff --check w05-parallel-base-3 HEAD` | — | clean |

The lock (`.local/locks/heavy-run`) was taken only after the previous holder released it, and released by a shell trap; the locks folder was empty afterwards.

Earlier runs that failed, and the fixes (no test was skipped, loosened or deleted):

- Adding an expense threw `identity: INVALID_CHOICE`, because the household core's `allocateIdentity` accepts only task/member/room. Fixed by allocating expense ids with kind `task` (documented in `tool.js`; CR-pending-shared-expense-splitter-2).
- KWD transfer text: the test's whitespace normalisation turned the no-break space into a plain one. The test now normalises only ordinary whitespace, so the no-break space is still checked.
- F7 counted the bridge logo as an image in the result. The selector is now scoped to the result containers.
- The trip printout ran to 2 pages on Letter. Fixed with a compact ledger above 5 expenses and tighter payment rows; with the shares option, "Each share" replaces "Split between". Now 1 page.
- In the fallback print font, the ↙ glyph rendered as a ✓. The glyphs were removed; the words carry the meaning.
- The WebKit F15 run timed out adding 200 expenses with 20 people (34 s). New rows are now synced on their own, and the test adds 200 expenses with 2 people, then 20 people. The underlying O(n²) renumbering is in the framework (CR-pending-shared-expense-splitter-3).

## 5. Budgets (minified, gzip, as served)

Measured from `_site-dev` with the framework's own `budgetIssues`/module-graph helpers (`npm test` budget test passes):

| Measure | Size | Budget |
| --- | --- | --- |
| Page JavaScript excluding cores | **23,209 B** | 40,960 B |
| Page JavaScript including cores | **38,454 B** | 71,680 B |
| The tool's own modules (tool, text, messages, csv, print-model) | 8,703 B | — |
| Tool page HTML | 9,186 B | 35 KB |
| Print CSS (`print.css` + `tool-print.css`) | 6,119 B | 14 KB |

For comparison, the rent splitter: 25,640 / 40,885 / 9,596 B.

## 6. Print

Layout follows the approved W04 "Settling up" printable (Direction B):
payments panel first (badge, "pays →", badge, amount, a "Paid" box), then
"Where everyone stands" cards ("Receives"/"Pays"/"Settled", amount, paid and
fair share, "before the payments above"), then the numbered ledger with a
total row, the method note and "A record only. Equalize's free tools don't
send, request or track payments." on every settlement.

Options (`print.options`, legend "Include on the printout"):

- **The list of expenses** (default on). Up to 10 expenses print on page 1;
  more go to an appendix from page 2 and page 1 says how many and their
  total. Unticked = summary only, and page 1 states the number and total of
  the expenses left out. Nothing is dropped silently.
- **Each person's share of every expense** (default off): the detailed
  ledger; the "Split between" column becomes "Each share".

There are no private inputs in this tool (no incomes), so no privacy option is
needed.

**Evidence:** `.local/review/shared-expense-splitter/` in the worktree (git-ignored), 40 files with `index.md`. It holds screens at 1280 and 375 px (empty, tools hub, guide, results for S1, S3, balanced and trip, the error state) and print PDFs plus PNGs.

| Printout | A4 colour | Letter colour | A4 ink | Letter ink |
| --- | --- | --- | --- | --- |
| Trip (W04 example, 8 expenses, 4 people) | 1 | 1 | 1 | 1 |
| Trip with each person's share | 1 | 1 | 1 | 1 |
| Already balanced (S4) | 1 | 1 | 1 | 1 |
| 46 expenses, 5 people (summary page + appendix) | 3 | 3 | 3 | 3 |

The spec also checks the page counts: trip 1, S4 1, trip with shares 1, long 3, long without the ledger 1. I checked the PNGs by eye. The trip printout matches the W04 figures (Kwame→Priya £190.23, Ana→Priya £68.83, Ana→Tom £58.06), and the ink version stays legible without colour fills.

## 7. Proposed copy for founder approval

**Tool description extension (precedent CR-2).** The approved description is
92 characters; the validator requires 110–165. The approved sentence is kept
verbatim and one sentence appended (140 characters):

> Add shared expenses and payers to calculate balances and clear instructions for settling up. Free, with printable results and CSV downloads.

H1 "Split expenses calculator" (= approved primary intent, W04 §8). Title, URL
and primary intent are the approved values verbatim. Lede and tool question
("Who owes whom after shared costs?") are new, routine copy.

**Supporting guide** (`src/tools/shared-expense-splitter/guide.njk`), derived
from C3's SEO themes (who owes whom, roommate settlement, selected
participants) and education points:

- Title: **How to Split Shared Expenses and Settle Up | Equalize** (53)
- URL: **/guides/how-to-split-shared-expenses/**
- H1: **How to split shared expenses and settle up**
- Primary intent: **how to split shared expenses**
- Description (140): **How to split shared expenses between housemates, couples or friends: work out balances, see who owes whom and settle up with a few payments.**
- Structure: contents, five key points, three steps (fair shares, balances, payments) with the S1 worked example, an inline tool card tied to the example ("Try it with your own receipts"), rounding with the S3 worked example, practical habits, five FAQs. No statistics, no sources needed (no external claims).

## 8. Change requests (for the coordinator to number)

- **CR-pending-shared-expense-splitter-1 · requester expense-split · framework (layouts/tool.njk export bar, js/ui/controller.js) · low.**
  *Need:* the spec requires two CSV files (balances and transfers); the layout renders one "Download CSV" button from `tool.csvFilename`.
  *Reproducer:* any tool with `capabilities: [csv]` gets exactly one `[data-action="csv"]` button.
  *Expected:* one button per declared file, wired by the controller and disabled when stale.
  *Proposed interface:* optional front matter `tool.csvFiles: [{ action: "csv", label: "Download balances CSV", filename: "expense-balances.csv" }, { action: "csv-transfers", label: "Download payments CSV", filename: "expense-payments.csv" }]`, rendered as buttons in order; `exports[action]` in the controller spec as today.
  *Workaround in own paths (current):* `tool.js` clones the CSV button into `[data-action="csv-transfers"]` and relabels both before `createController` wires the export bar, so stale and disabled states come from the framework. Fixtures affected: CSV, F5, F7, S8.
- **CR-pending-shared-expense-splitter-2 · requester expense-split · household core identity (`allocateIdentity`, Codex) · low.**
  *Need:* expense rows need stable ids; `allocateIdentity` accepts only `task`, `member` and `room` (`INVALID_CHOICE` otherwise, which broke the page on first build).
  *Expected / proposed:* accept `expense` and `bill` (or any lowercase kind) so money tools get readable ids (`expense-3`).
  *Workaround:* expenses use the `task` sequence (ids `task-n`; ids are internal only and never displayed or exported). Fixtures affected: none.
- **CR-pending-shared-expense-splitter-3 · requester expense-split · framework (`js/ui/repeatable-rows.js` renumber) · low.**
  *Need:* adding a row renumbers every row and every descendant, so adding the 200th expense costs O(rows × elements). Measured in the built page (2 people): 200 adds take about 4.7 s in Chromium and 12 s in WebKit; with 20 people, 17 s and 34 s. A person typing at human speed sees roughly 60–170 ms per add at 200 rows.
  *Expected:* constant-time add/remove for rows after the changed index.
  *Proposed:* renumber only rows from the changed index onward, and cache each element's patterns once at clone time.
  *Mitigation in own paths:* expense additions sync only the new row's payer and participant lists; the F15 test adds 200 expenses before 20 people.
- **CR-pending-shared-expense-splitter-4 · requester expense-split · framework CSS (result) · cosmetic, low.**
  *Need:* a sub-heading inside the result body ("3 payments settle everything") has no shared style, so it sits close to the result nav.
  *Proposed:* a `.result__subtitle` (or `h3` in `.result__body`) rule with a top margin. No tool CSS was added (contract §3).
  *Also seen (same class, not raised separately):* in `screen-errors-expenses-375.png` the error icon beside a money field message draws as a small dot, while the select field error icon draws full size. This is shared field CSS; no tool CSS was added.

## 9. Deferred links (future related ids)

- `tool.related: [rent-split]` (registered; C3.12 "rent/income tools"). Future: `bill-split` (income-based bill splitter, in flight in its own team) and `household-bills` once registered. Rent's own `related` still says "expense-split once registered": that is the rent folder, not this team's to edit; the integrator can add it at integration.
- `guide.related: [how-to-split-rent]`. Future: the bills guides, by id, once registered.
- Related cards render only for released pages, so they appear in the rehearsal build and on release, not in the dev Preview.

## 10. Manual gaps

- Screen readers (NVDA, VoiceOver) not run; structure is checked by axe and the keyboard test.
- Firefox and Safari print dialogs (page-margin boxes, running title) not checked; PDFs are Chromium only.
- Nothing printed on paper.
- Clipboard copy is verified in Chromium only (Playwright limitation).

## 11. Known limitations

- Expense labels are limited to 60 characters by the input only; the core does not limit label length.
- An already balanced ledger downloads a payments CSV with the header row only.
- The ledger on screen is in a closed disclosure ("Every expense and how it was shared") to keep the result short; its contents are complete and the table stacks into labelled cards below 640 px.
- Hub order is set to 30; the integrator may renumber across the five money tools.
- Ids for expenses come from the household identity `task` sequence (CR-pending-2).
