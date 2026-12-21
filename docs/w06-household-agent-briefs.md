# Five household tool briefs for parallel development

**Planning only, 21 December 2026.** No team has been started by this handover. Wait for separate founder authorisation and the final approved common revision. Give each team this shared brief and its single assignment below. Each team delivers one locally committed preview for integration review.

## Before dispatch

The integrator supplies the same immutable tag and full SHA to all ten tool teams after the two Wave 1 references, shared refinements, minification, CR-5 adapter and hard budget test are integrated and verified. Check the latest W05 readiness record and playbook at that SHA. No team should choose a moving branch, a historical framework checkpoint, the first combined merge or the CR-5 branch as its base.

The coordinator confirms the unique tool and guide IDs, approved routes and guide scope, ownership globs, and available ports across **both** sets of teams. The following local port allocations are proposals. The two test ports must be consecutive. Reserve the third for evidence, check availability before use and never stop another team's process.

| Assignment and exact slug | Category | Acceptance | E2E pair | Evidence |
| --- | --- | --- | --- | --- |
| `cleaning-schedule-generator` | `chores` | P01 C5, L1–L8 | 4510–4511 | 4512 |
| `chore-chart-generator` | `chores` | P01 C4, H1–H8 | 4520–4521 | 4522 |
| `mental-load-checklist` | `organisation` | P04 C4, M01–M03 | 4530–4531 | 4532 |
| `printable-shopping-list` | `shopping` | P04 C5, S01–S03 | 4540–4541 | 4542 |
| `first-apartment-checklist` | `organisation` | P04 C6, A01–A03 | 4550–4551 | 4552 |

After authorisation, the coordinator creates one isolated worktree per assignment. Substitute the assigned values in this PowerShell example. Run installation and subsequent commands inside the new worktree. Keep one lockfile install and one build output per worktree.

```powershell
$base = '<approved full SHA>'
$tag = '<approved tag>'
$slug = '<assigned slug>'
$verified = git rev-parse --verify "$tag^{commit}"
if ($LASTEXITCODE -or $verified -ne $base) { throw 'Check the common revision' }
git worktree add -b "w06/$slug" ".local/$slug" $base
if ($LASTEXITCODE) { throw 'Worktree creation failed' }
Set-Location -LiteralPath ".local/$slug"
if ((git rev-parse HEAD) -ne $base) { throw 'Wrong base' }
npm.cmd ci
```

### Ownership and change requests

- Work only in `src/tools/<slug>/**`, `tests/e2e/tools/<slug>.spec.cjs`, the authorised `<slug>.scenarios.cjs` alongside it, and `docs/w06-<slug>.md`. Confirm the final `scripts/ownership.json` covers scenarios before adding a separate file. Compare the entire diff to your slug as well as running the owner check, which covers all five teams together.
- Claude owns the framework, shared adapters, build, discovery, analytics, dependencies, release and financial pages. Codex's core maintainer owns the cores and `tests/core/**`. Tool agents leave all these files and the approved references untouched. No cross-worktree edits, copied core functions, shared CSS overrides, new packages or shared registries.
- Check both agents' records and have the coordinator allocate unique CR numbers. In your own record, give the owner a small reproducer, expected result, affected fixtures, interface proposal and urgency. Continue independent work. The owner lands shared changes once and the coordinator specifies any common update. No private forks or ad hoc changes of base.
- Remain at `release.status: preview`. No pushes, merges, production dates, publishing, deployment or analytics changes. Stop at the local review checkpoint.

## Shared implementation brief

Read the [parallel contract](w05-parallel-development-contract.md), [tool playbook](w05-tool-playbook.md), [Wave 1 household approval](w06-wave1-household-approval.md), [founder decisions](w04-founder-decisions.md), [decision amendments](w05-phase1-decision-review.md), [P01](w06-p01-batch1-approved.md) B and D, your entire C section and the applicable acceptance rows. Batch 2 teams also read [P04](w06-p04-batch2-approved.md) B, D and F and the [catalogue review](w06-p05-founder-review.md). The briefs highlight risks. All applicable requirements and fixtures still apply.

1. **Start with the acceptance cases.** Map each fixture to an input, expected result and automated journey. Reuse existing foundation tests. Use the shared template, macros, controller, identity helpers, error summary, confirmations, announcement, export and print components. Study the chores implementation for household flows and rent for reusable scenarios and evidence.
2. **Keep a single source of results.** Use [household-core/1](w06-household-core.md) via `../../js/core/household/index.mjs`. Call envelope operations with `runCore` and `CORE_VERSIONS.household`. Surface field paths and warnings with tool-specific messages. Use the public operations for supported validation, identity, grouping, recurrence and assignment. Keep only the additional states specified for your tool in its adapter. Build display, CSV and print from the same validated snapshot.
3. **Load only relevant data.** For Batch 2 use the one [narrow entry](w06-batch2-foundations.md) below. Check its `VERSION` against `CORE_VERSIONS.batch2`. Keep frozen suggestions separate from editable records, with stable source and instance IDs. Preserve creation indices and references through edits, filtering and sorting. Never key by label or array position. No Batch 2 aggregate, money adapter or raw catalogue imports in these five tools.
4. **Protect the draft.** Give the recommended starter prominence where applicable and keep generation distinct. Confirm destructive resets and repair dependent references explicitly. Validate before accepting edits. Keep state in memory. Relevant edits invalidate old results and disable exports, including fallback copy and browser print shortcuts. Presentation filters and supported current-result status changes update in place. The blank shopping template has its own public output.
5. **Make controls understandable.** Use labelled native inputs, keyboard navigation, visible focus, contextual names for repeated items and clear focus after add, remove and modal close. Keep errors reachable inside the active dialog. Provide readable text equivalents for colours and dense visual layouts. Keep education available without JavaScript.
6. **Respect privacy.** Render labels literally and use typed, formula-safe CSV with the approved columns, neutral filenames and clear failure handling. Keep personal data out of requests, storage, logs, URLs, analytics and metadata. Share only clean public URLs. Explain which fields leave the browser in a user's own file.
7. **Prepare the release context.** Use the approved canonical title, description, H1 and route. Escalate conflicts with the validator. Keep any commissioned guide beside the tool as `guide.njk` with its own explicit permalink. Teach a distinct practical example, link to the tool at the relevant step and link back from its method. Use registered IDs and release-filtered discovery. List deferred counterpart links in the handover. Use the final shared household promotion and contextual card options, verified claim bank and editorial rules. Avoid invented metrics or product promises. Leave new category introductions and shared wording to Claude.

## Individual assignments

### Cleaning schedule generator

Use `createCleaningTemplate` and `generateCleaningSchedule`. Follow the [recurrence review](w06-recurrence-review.md). Start with editable kitchen, bathroom and living rooms, all preferred days and the optional 30-minute guide. Daily routines still occur on every date. Explain this when days are restricted. Test month ends, leap years, automatically assigned weekdays, invalid preferences and over-guide warnings. Never move or suppress tasks to fit the guide. Reuse the occurrence list for the mobile agenda, desktop calendar, accessible list, ISO CSV and both landscape print choices. Select monthly overview initially and let users choose the detailed format independently.

### Chore chart generator

Use `createChoreStarterTasks` and `generateChoreChart` with the specified member and task defaults. Supply the local week start explicitly. Preserve task creation order, eligible-member order, named overrides and fixed or rotating mode. Test a sole member, missing eligibility, reordering, each supported horizon and the same owner throughout a daily task's week. Show occurrences and known minutes as descriptive totals. Offer generic labels for exports. Print weekly landscape charts with a simple repeated week heading, owner labels, fixed markers, writable boxes and a repeated symbol legend.

### Mental load checklist

Import `mentalLoadCatalogue` from `../../js/core/batch2/mental-load.mjs`. Start with two generic people and the six flagged responsibilities. Maintain separate notice, plan and complete states, including unreviewed, no owner agreed and not applicable. Require at least one reviewed stage. All N/A is valid. Repair affected references before deleting a member. M02 counts a shared stage once overall and once per participant in member counts. Export one row per participant for that stage. Show an accessible equivalent to the matrix. Use generic names in creation order by default on paper and in CSV, explain the effect of names in titles, and export the whole map despite filters. Include the status legend and shared-count explanation. Avoid scores or judgements.

### Printable shopping list

Import `shoppingCatalogue` from `../../js/core/batch2/shopping.mjs`. Start empty with direct entry. Keep search, quick add and starters optional. Use source aliases, stable IDs and actual category fields. Test the courgette alias, repeated presets after edits and name collisions when moving items to permanent Other. Preserve free-text quantities and ticks. Same title in different categories is valid. Separate suggestion selection from purchase ticks. Populated print defaults to unmarked boxes with optional current ticks. CSV uses actual ticks. The independent blank template prints active headings and writing rows even with no draft items. It must expose no item content or result CSV.

### First apartment checklist

Import `apartmentCatalogue` from `../../js/core/batch2/apartment.mjs`. Use the 15 flagged starters and make the applicable Essentials action easy to find. Union presets by source ID. Profiles filter suggestions only. Keep item and setup statuses distinct in the adapter and validate household checklist updates with the core. Retain status across edits, reset it on removal and re-addition, and support resetting statuses alone. Start grouped by priority and provide category view. Test both profiles and presets, setup versus item totals, note disclosure, current-status and unmarked print, and current-state CSV. Use one canonical page with useful UK and US terms.

## Printable and review gates

Apply [W04-P03 Direction B](w04-p03-printable-refinement.md) and the [approved household print benchmark](w06-wave1-household-approval.md). Use the shared primitives and semantic print model, repeating context, page numbering, public URL and accurate privacy endnote. Use one colour meaning with redundant text or symbols. Preserve handwriting space, long labels and useful continuation headings. Keep controls and promotions off paper. Test normal, long and maximum fixtures on A4 and US Letter in colour, ink-saving and backgrounds-off output. Inspect rendered pages, legends, totals, clipping, orphan headings and empty sheets. Use each layout's own page limits.

Batch 2 print layouts and page targets still need design review where unspecified. Document proposals and example pages explicitly. The approved household checklist's page counts apply to that checklist alone.

Run on Node 24 with the assigned ports. Check command results separately. The evidence script takes `URL`, `SCENARIOS`, `fill` and `EVIDENCE` from the scenarios file. Collect evidence after the suite because both use local output. Commit only assigned files locally before comparing `HEAD` with the base.

```powershell
$env:EQUALIZE_E2E_PORT = '<first test port>'
$env:EQUALIZE_EVIDENCE_PORT = '<evidence port>'
npm.cmd test
npm.cmd run test:e2e -- --workers=4
node scripts/review-evidence.cjs $slug
git diff --check $base HEAD
git diff --name-only $base HEAD
node scripts/check-ownership.cjs $base HEAD --owner codex
git status --short
```

- Run targeted journeys during development. Schedule full suites in turns on a shared machine if needed to avoid CPU contention. Never suppress a failing test for throughput.
- Check applicable F1–F15 and Batch 2 X01, including axe in all meaningful states at 320 and 1280 px, keyboard, 200% text, 400% zoom, reflow, hostile text, reset, stale results, export failures, privacy recording, limits and no-JS content.
- Verify actual built module requests and gzip budgets (40 KiB excluding cores, 70 KiB including). Confirm production exclusion and local release rehearsal for discovery, reciprocal links, canonical, sitemap and structured data. Never deploy a rehearsal build.
- Record base and head SHAs, changed paths, fixture coverage, commands, pass/skip/failure counts, measured budgets, screenshots, page images, PDFs, manual gaps, deferred links and CRs. Keep generated evidence in the ignored local review directory. Request independent accessibility, privacy, print and technical review, including Claude's household cross-review.
- Hand the branch to Claude for separately authorised integration. Preserve the combined regression, Linux CI, protected Preview, real Safari/iOS, NVDA, VoiceOver, browser print dialogue and physical paper gates. An automated pass does not close those checks.
