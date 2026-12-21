# W07: Monthly bill tracker (Claude team record)

Spec: `docs/w06-p04-batch2-approved.md` §C2 (acceptance B01–B07, X01).
Calendar contract: D-6 (`calendarView` + `js/ui/calendar.js`).
Branch `w07/monthly-bill-tracker`; base `w05-parallel-base-3` = `2b5255687a411594bb80378e9cb32aa16754c450`.
Head: see the final commit on the branch (this record is committed in it; the implementation commit is `f71a46d`).

## Changed paths (all owned)

- `src/tools/monthly-bill-tracker/index.njk`, `tool.js`, `messages.js`, `text.js`, `csv.js`, `print-model.js`, `guide.njk`
- `tests/e2e/tools/monthly-bill-tracker.scenarios.cjs`, `tests/e2e/tools/monthly-bill-tracker.spec.cjs`
- `docs/w07-monthly-bill-tracker.md`

No shared file was edited. `node scripts/check-ownership.cjs w05-parallel-base-3 HEAD --owner claude --tool monthly-bill-tracker`: OK.

## How it is built

- Every occurrence, date, clamp and total comes from `batch2().generateBillOccurrences` (adapter `js/adapters/batch2.js`) through `runCore` with `CORE_VERSIONS.batch2`. Weekdays, month dates and month steps come from the household core (`datesInMonth`, `weekday`, `addDays`). The page never computes a money amount or a date.
- Paid marks: memory only, `Map` keyed by occurrence id (`<billId>@<ISO date>`) holding bill id, date, amount and currency. After every *valid* build, every mark (in any month) is re-checked against a regeneration of its own month and deleted if the occurrence vanished or the amount/currency changed; a deleted mark never returns (B05, B06). An invalid draft never touches marks. Removing a bill with ticks asks first, then purges its marks. A confirmed currency change clears all marks. No storage, URL state, analytics or network.
- Adapter-owned status (as the Batch 2 foundations hand over): paid/outstanding split with a reconciliation guard (sum of occurrences = core total = paid + outstanding, else throw); overdue = unpaid and before today; due today; next upcoming = earliest unpaid occurrence on or after today, scanning forward month by month from today (may be beyond the shown month), bounded at December 2100.
- Screen: agenda (`agendaList`) is the primary view and holds every paid tick; the D-6 `calendarView` sits directly before it, text only, with states in words (Paid / Overdue / Due today / Moved from the 31st) via `note` and `tone`. Week start: Monday (en-GB) / Sunday (en-US) by default, changeable, re-laid out in place. Month buttons step through 2000-01..2100-12 in place, keeping the form in step. Ticks and month buttons are disabled when the result is stale.
- Identity: the household identity sequence only has `task`, `member` and `room` kinds, so bills use `identity.allocator('task')` ids internally (never shown). Works; a `bill` kind would be tidier (see CR 2).

## Acceptance coverage (all through the real page)

| Row | Where |
| --- | --- |
| B01 five weekly + three fortnightly, £120, stable order | spec `fixtures › b01` |
| B02 31st → 28/29 Feb and back; yearly 29 Feb | `b02feb`, `b02leap`, `b02mar`, `b02yearly`, `b02yearlyLeap`; "Moved from the 31st" in agenda, calendar, method |
| B03 quarterly 30 Nov; empty month with future next; Dec 2100; 2101 & impossible dates | `b03feb`, `b03may`, `b03empty`, `b03edge`, `B03: 2101 and impossible dates…` |
| B04 duplicate names; incomplete row blocks all | `b04`, `B04: an incomplete row…` |
| B05 paid / overdue / next / due today / next into February / unmarking | `B05: …` (2 tests, clock fixed) |
| B06 month switch + rename keep marks; amount, anchor, currency changes purge in every month and restoring does not revive; deletion confirm + purge; invalid draft keeps marks | `B06: …` (6 tests) |
| B07 seven-column print in both week starts; dense-date continuation; empty month prints, copies and CSV explains | print tests, `B07: a valid empty month downloads…`, copy test |
| X01 currencies JPY (0 dp) / KWD (3 dp) | `jpy`, `kwd`, `CSV keeps currency precision` |
| X01 keyboard, 320 px, text 200 %, no-JS, literal HTML, formula-safe CSV, no payload in requests/storage, print modes | keyboard, reflow, F13, F7, F8, print ceiling tests (colour and ink) |
| R1 default names | `R1: …`; R2 alignment `R2: …`; R3 named errors `each message names the bill…`; R4 not applicable (no allocation) |
| F4 strict parsing, F5 stale, F6 identity, F7, F8, F13, F15 limits (100 bills, 101-char name, amount limit, max schedule reconciles) | named tests |

## Exports

- CSV `bill-schedule.csv`, columns exactly `due_date,bill,cadence,amount,currency,paid_status,overdue`; cadence words lower case ("every 2 weeks"); currency precision kept; formula guard from the shared writer. A valid empty month downloads headings only and the export status explains why.
- Copy: plain-text month summary with status as of today, totals, next due and every payment.
- Print (`buildPrint(model, choices)`, shared `p.*` only, no tool CSS): "Month calendar (landscape)" (default) = mast, summary, true seven-column `p.month` from the same `layoutWeeks` cells as screen, sm checkbox per payment (ticked when paid) with status word, endnote; crowded days show "+n more in the list" and continue in a dated portrait table "More payments by date" (continued from the <Month> calendar). "Agenda list with totals" = portrait summary, dated table with total, clamp note, endnote. Colour and ink-saving both supported. Nothing selected prints the shared notice; a stale result never prints old figures.

### Print page counts (Chromium `page.pdf`, colour and ink identical)

| Scenario | A4 | Letter | Ceiling in spec |
| --- | --- | --- | --- |
| household / sunday / b05 / empty — calendar | 1 | 1 | 1 |
| household — agenda only | 1 | 1 | 1 |
| household, empty — both formats | 2 | 2 | 2 |
| dense (18 bills, 6-week May 2027) — calendar + continuation | 2 | 2 | 2 |
| dense — both | 4 | 4 | 4 |
| max (100 bills, 147 payments) — calendar + continuation | 7 | 8 | 8 |
| max — both | 14 | 16 | 16 |

## Verification

Filled in below from the logs in `.local/` (git-ignored).

- `npm test`: 330 tests, 330 pass, 0 fail, 0 skipped (includes rehearsal and budgets).
- Own spec, `--workers=2`, port 4450: Chromium 69 passed; Firefox 52 passed, 17 skipped; WebKit 52 passed, 17 skipped. Skips are by design: `page.pdf()` print tests (16) and the clipboard read (1) are Chromium-only.
- Full suite (`npm run test:e2e -- --workers=4`, under the machine-wide lock): 524 passed, 61 skipped, 0 failed, 0 flaky (2.6 min), 4 workers, port 4450. Skips are the suite's existing engine-specific skips plus this spec's Chromium-only print and clipboard tests.
- `git diff --check w05-parallel-base-3 HEAD`: clean.
- Ownership check: OK, every changed file is claude's monthly-bill-tracker path.

### Budgets (gzip level 9, minified as served, `_site-dev`)

- Tool page JS excluding cores: 25,288 B (24.7 KB) of 40 KB. Including cores: 45,969 B (44.9 KB) of 70 KB. 47 modules; the household core aggregate (with its catalogue) arrives through the approved Batch 2 adapter, not through the tool.
- Tool HTML 8,937 B; guide HTML 5,466 B.

### Evidence

`EQUALIZE_EVIDENCE_PORT=4452 node scripts/review-evidence.cjs monthly-bill-tracker` (under the lock): status 0, 60 files in `.local/review/monthly-bill-tracker/` (index.md, screens at 375 and 1280 px for empty, tools hub, guide, five results and the errors state; print PNGs and PDFs for seven print scenarios in A4/Letter × colour/ink). PDF pages: calendar 1, calendar-sunday 1, calendar-dense 2, calendar-max 7 (A4) / 8 (Letter), agenda 1, dense-both 4, empty-month 2. Reviewed by eye: calendar grid, dense continuation and agenda, guide page; no defects found. The evidence uses the real date (21 December 2026), so it shows no paid or overdue states; the spec covers those with a fixed clock.

## Proposed copy for founder approval

1. **Tool description extension.** Approved sentence (104 characters) is below the validator's 110 minimum, so the page uses: "Build a monthly bills calendar with recurring due dates, temporary paid status and a printable schedule. Free, no account needed." (129). Recommendation: approve (same pattern as CR-2).
2. **Supporting guide** `/guides/how-to-track-monthly-bills/`:
   - Title: "How to Track Monthly Bills and Due Dates | Equalize" (51)
   - Description: "How to keep track of monthly bills: list due dates, plan for months with five weekly payments, handle bills due on the 31st and print a bills calendar." (151)
   - H1: "How to track monthly bills and due dates"; primary intent "how to track monthly bills".
   - Body: why track by due date; making the list; how often bills repeat (52 or 53 weekly payments a year); months with five weekly payments (worked example + tool card); month-end bills; weekends and holidays; keeping track of what is paid; a monthly routine; five FAQs. No external sources needed (no statistics or claims).

## Change requests

- **CR-pending-monthly-bill-tracker-1 (bridge copy).** Reproducer: `tool.bridge` is required by the content schema, and `src/_data/bridge.js` has no bill tracker entry (its header says Batch 2 tools need founder-approved copy). Expected: a bill tracker entry. Current interim: `bill-split` ("You've compared the bills. Want it to stay fair every month?"), chosen because its copy fits a monthly bills context; the approved spec says the CTA points to shared expenses, but the `expense-split` heading ("All settled…") reads wrongly after a bill schedule. Proposed interface: new key `bill-tracker`, e.g. heading "Your bills are scheduled. Want to share them fairly too?", explanation "Log shared bills as they arrive and see a running balance of who has paid what.", noun `tool`. Fixtures affected: none (the spec does not assert bridge copy). Urgency: before release, not before integration.
- **CR-pending-monthly-bill-tracker-2 (identity kind, low).** `createIdentity` kinds are `task`, `member`, `room`; bill rows use `task` ids. Proposed: add a `bill` kind (or a generic `item` kind) to the household identity sequence. Fixtures affected: none. Urgency: low; tidy-up only.

## Deferred links

- Related tools: household bills calculator, income-based bill splitter, first apartment checklist (spec §C2 7) — not registered at the base, and the validator accepts registered ids only. `related: []` on the tool and guide; add once those tools are integrated.

## Manual gaps

- Screen readers (NVDA, VoiceOver) not run; structure is checked by axe and the agenda uses real checkboxes with an sr-only "Paid:" prefix.
- Firefox and Safari print dialogs not exercised (Playwright prints PDFs in Chromium only); print CSS is shared.

## Known limitations

- Paid ticks are lost on refresh by design (memory only); the page says so in the result, the export note and the FAQs.
- At the 100-bill limit a crowded calendar day shows one entry and "+n more in the list"; every payment still prints once, in the dated continuation.
- The review evidence script uses the real date, so overdue/paid states in evidence depend on the run date (scenarios fix "today" in the spec only).
