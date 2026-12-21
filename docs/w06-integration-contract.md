# Equalize foundation integration contract

> Historical proposal at `efca7f6`. The [reconciled decisions](w05-phase1-decision-review.md), [F1 handoff](w05-f1-framework-checkpoint.md) and [integrated paths and checks](w06-core-integration.md) supersede the proposed locations and verification status below.

**Proposal for Claude and Codex • local review only.** This document defines a future integration. It does not move modules, authorise a release or change the shared framework. Use W04 founder decisions §§6 and 8 at `fb2455a` over earlier ownership proposals. W04-P03 print refinements remain proposals. Product rules come from W06-P01, the two core guides and [W06-P04](w06-p04-batch2-approved.md).

## 1. Bring the sources into one checkout

W03 `b3e2f2b` is a branch checkpoint, with no separate worktree at inspection. W04 and Batch 2 descend from it. The household and financial branches forked at W02 `9246cb4`. In a separately approved integration change based on the agreed framework revision, bring across only the reviewed foundations, their tests, guides and specifications. Leave the old site trees behind.

| Foundation and source checkpoint | Current runtime directory | Proposed permanent public entry | Contract |
| --- | --- | --- | --- |
| Household `9f0b93a` | `prototypes/household-core/src/` | `src/js/core/household/index.mjs` | `household-core/1` |
| Financial `ef58052` | `prototypes/financial-core/src/` | `src/js/core/money/index.mjs` | `financial-core/1` |
| Batch 2 `842ff53` amended at `87133da` | `prototypes/batch2-foundations/src/` | `src/js/core/batch2/index.mjs` | `batch2-foundations/1` |

Move each complete module directory once, keeping internal relative imports and case intact. Commit the actual files in the target branch. Compare the relocated source with each reviewed tree before accepting the move. Record the reviewed revisions for provenance only. Maintain a single implementation per foundation. Place tests under `tests/core/{household,money,batch2}/` and guides under `docs/`. Keep tool adapters outside the cores.

**Checkout invariant.** A source snapshot of the integration branch alone must install, build and test without Git, sibling directories, symlinks to outside files, parent dependencies, environment overrides or downloads of private source. Only the locked npm install needs package access. A missing module or version mismatch must fail CI. Never fall back to a different implementation.

## 2. Public APIs and dependencies

Use native ES modules, with no runtime packages. Import only each public index. Household and money are independent. Batch 2 receives their namespaces from the tool adapter. This example assumes `src/tools/<slug>/tool.js` and identical served paths.

```js
import * as household from '../../js/core/household/index.mjs';
import * as financial from '../../js/core/money/index.mjs';
import { createBatch2Foundations } from '../../js/core/batch2/index.mjs';

const plans = createBatch2Foundations({ household, financial });
```

- **Household** supplies catalogue, identity, validation, grouping and checklist operations, `getChecklistPrintModel`, calendar helpers, `generateCleaningSchedule`, `generateChoreChart` and `calculateWorkload`. Keep recurrence, assignments and workload rules here. See the [Sunday review](w06-recurrence-review.md).
- **Money** supplies `currencyPrecision`, `defaultCurrency`, `parseMoney`, `formatMoney`, `allocateEqual`, `allocateWeighted`, `splitRent`, `compareBills` and `settleExpenses`. Reuse reconciled results, including per-line rounding and transfer order.
- **Batch 2** exposes `paymentCadences`, `roundMinorRatio`, `shoppingCatalogue`, `mentalLoadCatalogue`, `apartmentCatalogue` and the factory. Its methods are `convertPeriodAmount`, `calculateAnnualisedBills`, `generateBillOccurrences` and `calculateGroceryBudget`. Catalogues are frozen. Make editable copies. Paid status, stage maps, presets and richer checklist states belong in future tool adapters.
- Codex maintains the three contracts. Pin expected `VERSION` strings and required exports in tests. Review breaking changes and migrate consumers together. Keep DOM, time, storage, analytics, I/O and framework imports out of the cores. Load only the relevant tool graph. The current Batch 2 index imports all catalogues. Measure the cost before shipping. If needed, review narrower public entries before use.

## 3. Adapter rules

**Results and errors.** Supply plain records and dense arrays. Operations are synchronous. Check `{ok:true, version, value, warnings}` or `{ok:false, version, errors:[{code,path,message}]}`. Constants and the factory are direct exports. Expected invalid input currently returns the first issue and no partial result. Distinguish a valid empty month or balanced ledger from an error. Keep warnings visible with successful results.

Map codes to tool messages with a literal-text fallback. Resolve indexed paths such as `bills[1].amount` against the submitted row order and ID paths such as `tasks.task-7.recurrence.weekdays` against the stable row. Link the error summary to the W04 `f-…` field or group, retain entries and focus the summary. On success focus the result heading and announce completion. Treat module load errors, catalogue exceptions, incompatible factory arguments and unexpected throws as integration failures. Show a generic recovery message, block output and avoid logging inputs or exceptions.

**Identity.** Generate opaque ASCII IDs once, beginning with a letter and followed by up to 159 letters, digits, underscores or hyphens. Use household `createIdentityState` and `allocateIdentity` for tasks, members and rooms. Advance counters past starter records. Retain creation indices and chore assignment indices through edits, sorting and filtering. Keep source IDs separate from selected row IDs. Use IDs for joins and reference checks. Resolve dependent rows before deletion. For financial rows that return only input order, keep an ordered ID map per submission. Supply ID and creation index on every editable Batch 2 bill and grocery category. Retain quantity, recurrence and stage data separately where common validation projects them out. Respect shopping duplicates by category.

**Dates.** Pass explicit local today, preparation date, as-of date and week start as applicable. Use Gregorian `YYYY-MM-DD` and `YYYY-MM`, Monday 0 through Sunday 6. Use public calendar operations, avoiding timestamp conversions. Cleaning months and Batch 2 dates span 2000–2100. Display named months and export ISO dates. Keep UK Monday and US Sunday display preferences separate from recurrence. Bills repeat from the original due date and recover after short months. Preserve clamp flags. They have no cleaning-day rules.

**Money.** Ask for a visible ISO currency. Use the core locale default (en-GB GBP, en-US USD, otherwise explicit choice). Confirm before clearing money and paid marks on a currency change. Keep non-monetary rows. No exchange rates. Submit decimal strings, distinguish blank from zero and respect the core’s limits and precision, including JPY 0 and KWD 3. Keep signed BigInt minor units through formatting. Never route amounts through Number, JSON or rounded display percentages. Show ISO codes alongside amounts.

The approved annual factors are 52, 26, 12, 4 and 1. Use **Estimated monthly equivalent** for converted grocery amounts and **Annualised cost estimate** for bills. Explain that a calendar year may have 53 weekly payments. Use dated occurrences for the tracker. For the same £280 over February 2027, Custom gives £303.33 per average month and Monthly keeps £280. Both preserve the original budget and exact balance.

## 4. Memory, privacy and output

Keep draft, revision, last successful result, warnings and status maps in page memory only. On a relevant edit mark the result stale immediately. Block result copy, CSV and print, including the browser print shortcut, until successful regeneration. Presentation filters leave the complete result intact. Ticks and current status changes update the current snapshot. Confirm reset or leaving only for meaningful work. Explain refresh and close loss.

Use `taskId@date` and `billId@date` for dated occurrences. Reconcile paid marks against ID, date, amount and currency across affected months after a valid committed change. Keep matching marks through view and label changes. Purge invalid marks permanently. Invalid drafts leave marks alone. Separate next unpaid, even beyond the selected month, from selected-month totals.

Keep entries out of storage, URLs, history state, form submissions, requests, logs, metadata, telemetry and crash reports. Keep new events disabled. Preserve existing site privacy controls. Render user text literally. Share only the public canonical URL. Downloads and clipboard writes require a user action.

### Print data passed to Claude’s renderer

Build a fresh, allowlisted in-memory snapshot from the current result, approved labels and explicit output choices. The adapter supplies semantic data. The renderer owns layout, pagination, ink mode and browser Print / Save as PDF. Never recalculate inside a template.

| Snapshot field | Contract |
| --- | --- |
| `toolId, title, category, canonicalUrl, preparedOn, period` | Public tool identity and clean URL, explicit ISO date and applicable period. |
| `summary, sections` | Ordered labelled values and ordered sections with stable ID, heading, column roles and ordered rows. Rows have stable IDs, typed values and applicable date, person or task references. Money carries minor units and ISO code. Preserve unknowns separately from zero. |
| `method, assumptions, warnings, privacy` | Human-readable basis, adjustments and limitations, with affected dates or rows. Include “Entries were processed in your browser.” |
| `options` | Explicit choices such as view, week start, empty boxes or current status and generic labels. Apply redactions before passing data. |

| Tool family | Required detail |
| --- | --- |
| Checklist and chore chart | Use `getChecklistPrintModel(checklist, includeCompleted)` with false by default. Preserve groups and notes. Chart weeks retain dates, assignments, fixed indicators, member legend and workload including missing estimates. |
| Cleaning | One occurrence set for all views. Include frequency, room, minutes, selected days, guide, adjustments and partial totals. A grouped daily tick must describe the included routines. |
| Rent, bills and settlement | Method, original period, reconciled contributions or comparisons and signed differences. Settlement separates transfers, balances and ledger. Omit raw incomes, including `proportions` numerators and denominators. Recommend income percentages off pending W04-P03 review. Relative contributions can still reveal ratios. |
| Grocery, annualised bills and tracker | Budget, allocations, exact balance, utilisation basis, estimates and applicable dates. Omit the grocery note by default. Include bill factors. Tracker supplies all month dates, rows, statuses, clamp flags, as-of date and date-linked overflow for calendar or agenda. |
| Shopping, apartment and mental load | Shopping quantities and optional ticks. A blank shopping template is a separate headings-only request with writing space, no result CSV. Apartment priority, kind, status and disclosed notes. Mental Load uses generic names by default, stage statuses, shared counts and a neutral prompt. No fairness score. |

**Safe exports.** Use the W06-P01 §B and W06-P04 §C per-tool column lists. Export the complete current selection independent of filters. Keep settlement balances and transfers separate. Use UTF-8, generic filenames, ISO dates and ungrouped `formatMoney` decimals with currency. For text cells neutralise spreadsheet formula prefixes (`=`, `+`, `-`, `@`, including after whitespace or control characters) with a leading apostrophe before CSV quoting. Protect leading tab, CR or LF too. Double embedded quotes and quote fields containing commas, quotes or newlines. Preserve genuine signed numeric outputs. Test hostile text, multiline notes and Unicode. Revoke download object URLs after use. Offer plain-text copy for money tools with a selectable fallback if clipboard or download fails. No remote export or promotional content.

## 5. Build and verification before integration is accepted

1. **Remove local assumptions.** Replace `test/approved-cores.mjs` archive, tar and environment lookup with direct relative imports. Update every suite’s imports, source scans and timezone subprocess URLs. Keep the two W04 print boards outside the build. Their `data.mjs` files use sibling paths. Port any reused fixtures to tracked imports.
2. **Retain independent regression evidence.** Replace `tests/parity.test.cjs` reads of `4f24a43` with a reviewed, checked-in 36-path manifest, file digests and routing/header fixture. Normalise text line endings only. Preserve the legal comparison in `tests/launch.test.cjs` with reviewed normalised fixtures from `28dac9a`. Generate once from reviewed references, never from the candidate during tests. Keep the historical preview helper out of required commands or adapt it to the manifest. Allow reviewed additions only under `/js/`, `/css/` and `/tools/` in phases 1–2. Rebaseline deliberate changes individually.
3. **Serve modules.** Claude owns Eleventy passthrough for approved runtime files under `src/js/` and tool scripts alongside the Nunjucks pages. Do not copy templates, tests, prototypes or unreleased work into output. No build inputs in directories excluded by `.vercelignore`. Keep external same-origin module scripts and current CSP. Add JavaScript MIME for `.mjs` in `scripts/local-preview.cjs`, which currently maps only `.js` for JavaScript. Check status, MIME under nosniff, import resolution and CSP over HTTP and later on an authorised Preview.
4. **Test the actual checkout.** Use an isolated Linux source snapshot with no `.git`, parent modules, overrides, siblings or prior output. Use Node 24, the committed lockfile, `npm ci`, `npm run build` and `npm test`. Keep the Vercel output `_site/`, Eleventy pin and Linux lockfile checks. Wire all three foundation suites and per-tool tests into the test command, which currently lists only website suites. Check built output again from empty output. Protect app links, routes, headers, referral and campaign flows, legal pages, pricing gates and privacy controls.
5. **Check browsers.** Exercise current Chromium, Firefox and WebKit plus Safari and mobile spot checks. Require native ESM, BigInt for money, Unicode normalisation and property escapes, `Object.hasOwn`, `.at()` and `.replaceAll()` where used. Reveal controls only after successful loading and capability checks. Keep useful static explanations and fallback text with JS off or unsupported. Use Playwright and axe plus keyboard and screen-reader checks, 320 px, text resize and zoom. Verify no personal data leaves the page and no stale outputs survive edits. Test A4 and Letter, colour and ink, backgrounds off, long labels, repeated headings, continuation, minimum 7.5 pt, clean footer and in-flow fallback where margin boxes fail.

**Evidence at this checkpoint.** Node 24.14.0 on Windows passed 56 household, 46 financial, 33 Batch 2 and 59 website tests. In a disposable directory without Git metadata or core path overrides, the three exported prototype trees together passed all 135 foundation tests. A clean offline npm install and the existing Eleventy build from exported build inputs produced 36 files. The 59 website tests ran in the linked Batch 2 checkout with Git history. This rehearsal leaves the future path move, Git-free website tests, integrated Linux build, browser checks and Vercel verification open.

## 6. Parallel delivery

- **Claude** owns shared layouts, CSS, `src/js/ui/`, print and export helpers, build and dependency files, common tests, routes and discovery. Claude wires financial tools. **Codex** owns foundation modules, their tests and household tools. Agree adapter inputs, output shape, messages and metadata once. Route shared changes through the owner in a separate reviewed commit.
- Start one worktree per tool from the same accepted framework and foundation revision, with independent installs and preview ports. Confine a tool to `src/tools/<slug>/` (page, front matter, wiring and messages) and `tests/tools/<slug>/`. Discover released tools and tests automatically. Avoid central lists, lockfile churn and generated files in tool commits.
- Pair rent with checklist, bills with cleaning, then settlement with chore chart. Cross-review money reconciliation and household dates respectively. One integrator verifies combined output and release gates. Use the [Batch 2 sequence](w06-p04-batch2-approved.md#e-development-dependencies-and-sequence) when authorised. Confirm the W03 Preview status separately. No UI, shared framework edits or release action are part of this checkpoint.
