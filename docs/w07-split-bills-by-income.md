# W07 — Income-based bill splitter (`split-bills-by-income`)

Team record for the integrator. Tool id `bill-split`, owner `claude`, money core
`compareBills` through `runCore` with `CORE_VERSIONS.financial`. Stays
`release: { status: preview }`: no publication date, analytics, storage, network
requests or URL state.

## Revisions

| | |
|---|---|
| Base | `w05-parallel-base-3` = `2b5255687a411594bb80378e9cb32aa16754c450` |
| Tool commit | `170566407df3926ed81b15078950fdc288a972ca` |
| Head | the commit that adds this record (see `git log -1 w07/split-bills-by-income`) |
| Branch | `w07/split-bills-by-income` (local only, not pushed) |

## Changed paths (all owned)

- `src/tools/split-bills-by-income/index.njk` — page, form, result, education (method, three worked examples, seven FAQs)
- `src/tools/split-bills-by-income/tool.js` — form wiring, combined-income mode, empty state, core call, reconciliation guard, render, copy, exports, print hook
- `src/tools/split-bills-by-income/messages.js` — tool copy for every error the page can raise
- `src/tools/split-bills-by-income/text.js` — wording helpers (period, difference in words, rounding explanation)
- `src/tools/split-bills-by-income/csv.js` — CSV rows
- `src/tools/split-bills-by-income/print-model.js` — `buildPrint`
- `src/tools/split-bills-by-income/tool-print.css` — print-only styles, scoped to `[data-tool="bill-split"]`, shared tokens only (no screen CSS)
- `src/tools/split-bills-by-income/guide.njk` — supporting guide at `/guides/how-to-split-bills-by-income/`
- `tests/e2e/tools/split-bills-by-income.scenarios.cjs` — fixtures, `fill()`, `EVIDENCE`
- `tests/e2e/tools/split-bills-by-income.spec.cjs` — 60 tests
- `docs/w07-split-bills-by-income.md` — this record

`node scripts/check-ownership.cjs w05-parallel-base-3 HEAD --owner claude --tool split-bills-by-income`:
`OK: all 10 changed file(s) … are claude's split-bills-by-income paths.` (before this record; re-run after it, see Verification).

## Behaviour delivered

- Equal vs by-income contribution per bill and per person; signed difference in words
  ("£31.03 more than an equal share", "less", "The same as an equal share"), with an arrow
  on print; never colour alone.
- Individual incomes, or combined household income: the total plus every income but the
  last-created person's, which is derived by the core, shown read-only in the form after
  comparing ("worked out" on print), and announced when the derived person changes.
  A negative residual blocks with a message naming the people involved (I3).
- Zero income valid (I4) and explained in the method; all-zero incomes are an error.
- Per-line penny rounding (largest remainder, core rule), explained in words with the
  leftover pennies per person (I5).
- Same basis, different income period → same shares (I6). Income period and basis
  (take-home / gross) shown in the summary, method and print.
- No bills → an empty state, not an error, on click and on Enter (I7); a blank row amid
  filled rows is a named error ("Enter an amount for Bill 2, or remove it.").
- R1 default names ("Person n", "Bill n" labels optional), R2 aligned controls, R3 named
  errors through `issuesFrom` with `issue.subject`, R4 stale result blocks exports.
- Reconciliation guard before render: every bill sums to its amount both ways, each
  bill's differences sum to zero, per-person totals equal the sum of their lines, and
  totals match. A mismatch shows the generic failure rather than wrong figures.
- GBP, JPY (no decimals), KWD (three decimals); limits 100 bills, 20 people, core
  amount limit (F15) — over-limit is an error, never a partial result.
- CSV `bill-split.csv`: exactly `Bill, Person, Equal amount, Proportional amount,
  Difference, Currency`; one row per bill per person; signed decimal difference; no
  incomes or percentages; formula-like text guarded by the shared writer.
- Copy summary: totals, then each person both ways with the difference; no incomes.
- Printable: masthead, summary band, a comparison card per person (equal and by-income
  boxes, outlined vs filled bar, hatched in ink mode, difference in words), bill table
  with paired columns for ≤3 people and stacked pairs for ≥4 (continued in tables of six
  people, each table repeating its header), privacy note matching the options, rounding
  endnote. Incomes and percentages print only when their options are ticked (both off by
  default). Matches the approved W04 `bills-*` designs.

## Fixture coverage (through the page)

| Fixture | Where |
|---|---|
| I1–I2, I4–I6 (I6 as i6a monthly / i6b yearly), F1, F2 JPY, F3 KWD, household, long | `fixtures through the page` loop: exact equal and by-income figures per person |
| I1 tiles, difference in words | `I1:` test |
| I2 combined = individual; read-only derived £2,000.00; announcement | `I2:` test |
| I3, I7 (combined only, all-zero, missing), zero combined, zero + blank bills, duplicates, custom period, three-person residual | `I7 and named errors` — no result, exact message, focus on the named field |
| I7 empty state | click and Enter |
| I5 | bill cells and explanation text |
| Reconciliation | long example, every bill both ways, differences sum to zero |
| F4 parsing, F5 stale, F6 identities (rename; derived person through adds/removals), F7 literal text, F8 no network/storage, F13 no-JS, F15 limits (incl. 100 bills × 20 people) | named tests |
| Exports | CSV exact (household, 16 lines), JPY/KWD CSV, copy summary (Chromium) |
| Accessibility | axe empty / error / no-bills / result at 320 and 1280; reflow 320 and 1280; selects 320–1440; keyboard-only combined comparison; guide axe |
| Print (Chromium) | ceilings: household 1, household + both options 1, combined3 + both 1, long 2, max 24, in A4 and Letter, colour and ink; options; worked-out marker; stacking; chunking; stale notice |

## Verification

| Command | Result |
|---|---|
| `npm test` | 330 tests, 330 pass, 0 fail, 0 skipped (incl. rehearsal and budgets) |
| Own spec, `--project=chromium --workers=2` | 60 passed |
| Own spec, `--project=firefox --workers=2` | 51 passed, 9 skipped (Chromium-only print `page.pdf` tests ×8 and clipboard ×1, by design) |
| Own spec, `--project=webkit --workers=2` | 51 passed, 9 skipped (same) |
| Full `npm run test:e2e -- --workers=4`, under the heavy-run lock | 558 tests, 4 workers: 513 passed, 45 skipped, 0 failed (2.2 min; lock held 19:55:56Z–19:58:50Z) |
| `git diff --check w05-parallel-base-3 HEAD` | clean |
| `check-ownership.cjs … --tool split-bills-by-income` | OK |
| `EQUALIZE_EVIDENCE_PORT=4412 node scripts/review-evidence.cjs split-bills-by-income`, under the lock | done: 48 files |

## Budgets (gzip level 9, release-rehearsal build)

| Item | Size | Limit |
|---|---|---|
| Page HTML | 10,536 B | 35 KB |
| JS excluding cores | 24,706 B (24.1 KB) | 40 KB |
| JS including cores | 39,951 B (39.0 KB) | 70 KB |
| Print CSS (`print.css` + `tool-print.css`) | 6,344 B (tool part 1,241 B) | 14 KB |
| Own modules | tool.js 4,456 · print-model.js 2,775 · text.js 1,266 · messages.js 964 · csv.js 349 | |
| Guide HTML | 6,863 B | |

## Print page counts (Chromium `page.pdf`)

| Case | A4 | Letter |
|---|---|---|
| household (2 people, 7 bills), any options | 1 | 1 |
| combined3 (3 people, both options) | 1 | 1 |
| long (4 people, 12 bills), colour and ink | 2 | 2 |
| max (20 people, 100 bills), hermetic fallback fonts | 19 | 20 |
| max, with Inter loaded | 18 | 20 |

The max ceiling in the spec is 24 (cards ≈3 pages + four tables of 100 rows ≈5 pages each).
A first version reached 37 pages because the stacked table squeezed the bill-name column
to a few characters; it now keeps a minimum width and the money pairs never wrap.

## Evidence

`.local/review/split-bills-by-income/` in the worktree (git-ignored; regenerate with the command above): `index.md`, 18 screen PNGs (empty, tools hub, guide, four results, two error states, each at 375 and 1280), and print PDFs plus PNGs for household, household + shares, combined3 + shares and incomes, long and max, each in A4 and Letter, colour and ink. Page counts: household 1/1, household-shares 1/1, combined-incomes 1/1, long 2/2, max 18 A4 / 20 Letter (colour and ink alike). Reviewed by eye: print matches the approved W04 bills designs; ink mode hatches the by-income bar; the combined example marks Sasha's income as worked out; errors name the person; 375 px results reflow with no sideways scroll.

## Proposed copy for founder approval

### Guide (`/guides/how-to-split-bills-by-income/`)

- **Title** (59): Splitting Bills by Income: Equal vs Proportional | Equalize
- **H1 / primary intent:** How to split bills by income / how to split bills by income
- **Description** (153): How couples and housemates can split bills in proportion to income: the formula, take-home or gross pay, zero incomes and rounding, with worked examples.
- Derived from W06-P01 C2.10–C2.11 (SEO and education themes). Sections: two ways to share
  bills; how a split by income works (Alex £2,400 / Sam £1,600, bills £345 → £207 / £138 vs
  £172.50 each); choosing the income figure (take-home vs gross, same period, a zero
  income); a combined household income; rounding per bill; agreeing and reviewing; six FAQs.
  `related: []` for now (see deferred links).

### Tool description extension

The approved description is 107 characters, below the validator's 110 minimum. It is kept
verbatim and extended at the end (precedent CR-2):

> Compare equal and income-based contributions to shared bills using individual or combined household income, with free printable results. (136)

Recommendation: approve as written. Alternative: lower the validator minimum (shared
change), which I do not recommend.

## Change requests

None. Two framework limits were worked around inside the tool's own files, without
shared changes:

- `createIdentity` supports only `task`, `member` and `room` kinds; bill rows use a `task`
  allocator (comment in `tool.js`). Harmless, but a neutral `item` kind would read better
  if the framework is touched for another reason. Urgency: none.
- The core's `bills` carry no id, so result bills are joined to form rows by position
  after a count check (guarded). Fine while the core preserves order, which it documents.

## Deferred links

- Tool `related`: add `expense-split` (shared expense splitter / settlement) once registered.
- Guide `related`: the settlement guide once registered. `how-to-split-rent` is registered
  but is a different decision, so it is left out.
- The inline tool card in the guide renders only for released tools, so the guide also
  carries a plain text link to the tool (needed in preview builds).

## Manual gaps

- Screen readers (NVDA, VoiceOver) not exercised by hand: the announcement of the
  worked-out person, the errors summary and the two result tables need a manual pass.
- Firefox and Safari print dialogs not exercised: print tests use Chromium `page.pdf`.
  The eight print tests are Chromium-only and are skipped in Firefox and WebKit.

## Known limitations

- The max printout (20 × 100) is long (18–20 pages) by nature; it is complete and
  readable, with every table repeating its header and naming the people it covers.
- Page counts depend on fonts: tests run hermetic (Google Fonts blocked, fallback fonts);
  with Inter the counts are equal or lower.
- The read-only worked-out income field uses the shared read-only input styling, so before comparing it looks like an empty field; the hint above it explains it. A distinct read-only style would be a shared CSS change (not raised: low value).
- The derived income is shown in the form only after comparing (the core works it out);
  before that the field explains it will be worked out.
