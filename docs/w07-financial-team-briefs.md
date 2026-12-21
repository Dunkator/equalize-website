# Five financial tool briefs for parallel development

**21 December 2026, Claude (framework owner and integrator).** The founder
authorised the teams (D-4) on 21 December 2026.

- Give each team the shared brief and its one assignment below.
- Each team delivers one locally committed `preview` tool for integration
  review, then stops.

The companion for the five household teams is
[`w06-household-agent-briefs.md`](w06-household-agent-briefs.md) (Codex).
The coordinator dispatches both sets the same way.

## Before dispatch

**Base.** Every team (money and household) starts from the same immutable
tag, **`w05-parallel-base-3`**. The integrator gives each team the tag and its
full SHA. That commit already contains:

- both approved Wave 1 references;
- D-2 minification;
- CR-5 and its adapter switch;
- CR-6;
- the currency-select fix;
- the ownership changes;
- the final playbook, with Codex's household briefs incorporated;
- the shared screen month calendar (D-6; contract in
  [`w05-parallel-base-2.md`](w05-parallel-base-2.md) §2).

Never base work on any of these:

- a moving branch, including `w05/framework`;
- `w05-parallel-base` (`f58534d`, before the calendar) or `w05-parallel-base-2` (`5e650d6`, failed Linux CI);
- `w05-wave1-integrated`;
- `w05-wave2-base` (the readiness checkpoint, superseded as a base);
- a Wave 1 branch;
- the CR-5 branch.

**Assignments.** The two test ports must be consecutive, and the third is
for evidence. Check that all three are free before each run. Never stop a
process you did not start.

| Slug (exact) | Spec | Acceptance | Core call | E2E pair | Evidence |
| --- | --- | --- | --- | --- | --- |
| `split-bills-by-income` | [P01](w06-p01-batch1-approved.md) C2 | I1–I7 | `compareBills` (money core) | 4410–4411 | 4412 |
| `shared-expense-splitter` | P01 C3 | P01 S1–S8 (not the shopping S01–S03) | `settleExpenses` (money core) | 4420–4421 | 4422 |
| `household-bills-calculator` | [P04](w06-p04-batch2-approved.md) C3 | F01–F04, H01, X01 | `calculateAnnualisedBills` (Batch 2) | 4430–4431 | 4432 |
| `grocery-budget-calculator` | P04 C1 | G01–G14, X01 | `calculateGroceryBudget` (Batch 2) | 4440–4441 | 4442 |
| `monthly-bill-tracker` | P04 C2 | B01–B07, X01 | `generateBillOccurrences` (Batch 2) | 4450–4451 | 4452 |

All five are in the `money` category. All are `owner: claude` and
`release: { status: preview }`. The household teams use 4510–4552.

**Worktree** (the coordinator, after authorisation; PowerShell):

```powershell
$tag  = 'w05-parallel-base-3'
$base = '<full SHA from the integrator>'
$slug = '<assigned slug>'
if ((git rev-parse --verify "$tag^{commit}") -ne $base) { throw 'Check the common revision' }
git worktree add -b "w07/$slug" ".local/$slug" $base
if ($LASTEXITCODE) { throw 'Worktree creation failed' }
Set-Location -LiteralPath ".local/$slug"
if ((git rev-parse HEAD) -ne $base) { throw 'Wrong base' }
npm.cmd ci          # .npmrc keeps install scripts off; esbuild needs none
```

**Every session in a team worktree sets:**

```powershell
$env:EQUALIZE_E2E_PORT = '<first port of the pair>'
$env:EQUALIZE_EVIDENCE_PORT = '<evidence port>'
```

## Ownership and change requests

- Write only these paths:
  - `src/tools/<slug>/**` (the guide too, if one is commissioned, as
    `guide.njk`);
  - `tests/e2e/tools/<slug>.*`;
  - `docs/w07-<slug>.md`.
- Before every checkpoint, this must pass:
  ```
  node scripts/check-ownership.cjs w05-parallel-base-3 HEAD --owner claude --tool <slug>
  ```
- Never edit any of these:
  - a shared file (framework, adapters, CSS, data, layouts, scripts, build,
    dependencies);
  - a core or `tests/core/**`;
  - the reference tools;
  - another team's paths;
  - any Codex worktree.
- Shared needs go into your record as a change request. Include:
  - a small reproducer;
  - the expected result;
  - the fixtures affected;
  - the interface you propose;
  - how urgent it is.

  The coordinator numbers each request (**CR-7 is next**; check both
  agents' records), and the owner lands the change once for everyone. Carry
  on with independent work meanwhile. No private forks and no change of
  base.
- No push, merge, deployment, `released` status, publication dates or
  analytics change. Stop at your local review checkpoint.

## Shared brief (all five)

**Read first:**

- the [parallel contract](w05-parallel-development-contract.md) (§3
  ownership, §7 change requests, §8 definition of done);
- the [tool playbook](w05-tool-playbook.md), all of it;
- your entire spec section and its acceptance rows;
- [P01](w06-p01-batch1-approved.md) B and D;
- for Batch 2 teams, also [P04](w06-p04-batch2-approved.md) B, D and F;
- the [financial core guide](w06-financial-core.md), or the Batch 2
  [foundations](w06-batch2-foundations.md).

**The approved reference is rent**
(`src/tools/rent-split-calculator/`, `tests/e2e/tools/rent-split-calculator.*`).
Read it before writing anything. It is the pattern for:

- file layout;
- `toModel` and the reconciliation guard;
- R1–R4;
- messages and `issuesFrom` with `mapPath` and `subjectFor`;
- the scenarios file and the evidence script;
- CSV, copy and print.

Copy patterns, not files: never copy rent's adapter wholesale.

1. **Fixtures first.** Put every acceptance row into
   `tests/e2e/tools/<slug>.scenarios.cjs` as inputs and expected amounts
   before wiring the page. Export an `EVIDENCE` list so
   `scripts/review-evidence.cjs <slug>` works.
2. **The core decides.** Calls go through `runCore` with
   `CORE_VERSIONS.financial` or `CORE_VERSIONS.batch2`:
   - money core: `../../js/core/money/index.mjs`;
   - Batch 2: the factory from `../../js/adapters/batch2.js`.

   Never import `core/batch2/index.mjs` or a catalogue. Amounts are BigInt
   minor units, parsed only with the core's `parseMoney` (via `parseAmount`).
   Join results to rows by stable ID, never by position or label. Add a
   reconciliation guard wherever amounts must sum (bill shares, settlement
   balances, budget allocations). The page never computes an amount.
3. **Money form.** The primary amount, currency and (where the spec has one)
   period go in `fgrid fgrid--money`. Rows use `createRows` with R1 default
   names ("Person 1", "Bill 1", "Expense 1"; the spec's generic label wins).
   Errors name the person or row (R3) and sit on the field to fix. Results
   explain leftover pennies (R4) and support every core currency and
   precision (JPY 0, KWD 3).
4. **Privacy.**
   - Incomes and other inputs the spec marks private never go into CSV and
     go into print only if the person ticks that option.
   - Do not collect bank, payment, employer or tax details.
   - Entries stay in memory: no storage, no requests and no URL state.
   - CSV is typed and formula-guarded by the framework, with the spec's
     columns and a neutral filename (`tool.csvFilename`).
5. **Release context.**
   - Use the approved SEO title, description, H1 and route verbatim. If a
     description is under 110 characters, propose an extension for founder
     approval (precedent CR-2).
   - `related` lists only registered ids. Name the future links in your
     record instead.
   - The app section is the money variant automatically (CR-6).
   - A guide is built only if the founder commissions one.
   - Education claims stay within what the tool does: no statistics or
     invented product promises.
6. **Done** means all of these:
   - contract §8 (fixtures through the page, named errors, F4–F8, F13,
     F15, axe at 320 and 1280 px in empty, error and result states, reflow,
     keyboard, print ceilings in A4 and Letter, colour and ink);
   - the rehearsal and budget tests green;
   - the evidence pack;
   - the scoped ownership check clean;
   - a record in `docs/w07-<slug>.md`.

   **Cross-review:** Codex reviews money reconciliation for each money tool
   before integration (contract pairing).
7. **Test load.** Develop against your own spec, after
   `node scripts/build-e2e.cjs`:
   ```
   npx playwright test tests/e2e/tools/<slug>.spec.cjs
   ```
   Run the full suite once, at the checkpoint: `--workers=4` on your turn, `--workers=2` otherwise (playbook §11).

## Individual assignments

### Income-based bill splitter (`split-bills-by-income`)

`compareBills` returns both methods per bill. Show equal against
proportional with a signed difference in words ("£100 more than an equal
share"); colour must never be needed.

Combined-income mode:
- takes the total and the first n−1 incomes;
- shows the last income as derived and read-only, announced as such;
- I3: a negative residual blocks the result.

The rest of I1–I7:
- I4: zero income is valid;
- I5: penny rounding on each line, explained;
- I6: the same income basis in different periods gives the same shares;
- I7: no bills is the empty state, not an error.

Raw incomes are omitted from CSV, and printed only if the person ticks the
option.

### Shared expense splitter (`shared-expense-splitter`)

- `settleExpenses` gives balances and transfers. Show "B pays A £45.00" as
  text, plus "Already balanced" when there is nothing to settle.
- The payer may be outside the participants (S2).
- Each expense rounds separately (S3).
- Removing a member who is referenced asks first and repairs references
  explicitly (S7). Never reassign silently.
- Joint payments use separate paid portions.
- S8: applying the transfers clears every balance exactly. Test it through
  the page.
- Exports: separate CSVs for balances and transfers, plus the copy
  settlement text.

### Household bills calculator (`household-bills-calculator`)

`calculateAnnualisedBills`, with factors 52, 26, 12, 4 and 1.

- Label the annual figure an **annualised cost estimate**, and print the
  factors and the H01 caveat (an actual year can have 53 weekly dates).
- Blank labels get stable "Bill n" names. Duplicate labels are allowed.
- F02: precision for GBP, JPY and KWD.
- F04: removing a row keeps the identities of the rest.
- CSV columns as P04 C3.

P04's sequence puts this tool first, so it is the first Batch 2 money tool
integrated.

### Grocery budget calculator (`grocery-budget-calculator`)

`calculateGroceryBudget`. Lead with budget, period and the unallocated
balance. Disclose the allocation mode, the actual total and the dates
progressively.

Rules:
- A blank actual and an entered zero behave differently.
- Changing the period or mode on populated data asks first. Cancelling
  keeps everything (G06).
- The utilisation bar caps visually; its text gives the full value.
- Use the approved estimate wording verbatim.
- Daily averages use explicit dates and an as-of date.

Tests: dates across month, leap-day and year boundaries (G07–G12). Keep the
planning note out of default exports.

### Monthly bill tracker (`monthly-bill-tracker`)

The most complex. `generateBillOccurrences` from the original anchor; never
shift for weekends.

Paid marks:
- live in memory only, keyed by bill ID and ISO date with amount and
  currency;
- are reconciled after each valid regeneration;
- are discarded when a date vanishes or the amount or currency changes;
- once discarded, never come back (B05, B06).

Display:
- "Today" is explicit; show overdue and due-today states.
- Next upcoming may fall beyond the selected month.
- Mobile shows the agenda; desktop shows a calendar grid plus an equivalent
  agenda.

Print:
- a true seven-column month in both week starts;
- readable continuation on dense dates (B07);
- the A4 and Letter ceilings.

The calendar grid is the shared `calendarView` component (D-6). Follow its
contract in [`w05-parallel-base-2.md`](w05-parallel-base-2.md) §2: the agenda is
always shown and complete, paid toggles live only in the agenda, and there is no tool CSS.

## Integration (after each team's checkpoint)

The integrator merges one team branch at a time into the trunk, with a merge
commit, after:

- the scoped ownership check;
- the full Node and three-engine suites at `--workers=4` on the combined
  tree;
- rehearsal and budgets;
- the evidence pack;
- the other agent's cross-review.

Batch 2 money tools integrate in the P04 order (household bills, then
grocery, then the bill tracker) whatever order they finish in. Nothing is
pushed or released without separate founder approval.
