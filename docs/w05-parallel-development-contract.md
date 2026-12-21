# W05 — Parallel development contract (Claude and Codex)

Status: **proposal for founder approval**, to be reconciled with Codex's own
integration recommendation (§9). Nothing here has been implemented. No Codex
worktree was opened or edited to prepare it; Codex branches were read through
`git show` only.

It builds on W06-P01 §E (exclusive ownership, one owner per shared file,
reviewed interface changes) and W04 founder decisions §8.5. It applies the
founder's current split:

- **Claude** owns shared framework components and **financial tool
  interfaces**.
- **Codex** owns **calculation cores** and **household tool interfaces**.

---

## 1. Principles

1. **Every path has exactly one owner.** Only the owner edits it. Anyone may
   read it.
2. **Discovery is generated.** Hubs, sitemap, related links, footer and
   JSON-LD come from each page's own front matter, so neither agent edits a
   central list to add a tool.
3. **Cores are consumed, never copied or re-implemented.** The framework
   imports the cores' public entry points only.
4. **Interfaces change only through a reviewed change request** (§7), made by
   the interface owner.
5. **No one edits the other's worktree.** Each agent works in its own
   worktree on its own branches. Integration happens by merging committed
   branches at checkpoints.
6. **Local until approved.** No push, merge to `main`, deploy or setting
   change without the founder's approval, for either agent.

## 2. Roles

| Role | Holder | Responsibilities |
| --- | --- | --- |
| Framework maintainer | Claude | Build, dependencies and lockfile, layouts, components, CSS, `ui/` and adapter base, print primitives, CSV/copy/print modules, SEO and discovery, tests infrastructure, analytics interface (disabled) |
| Financial tool owner | Claude | Six financial tool interfaces (§3), their messages, print models, CSV specs and e2e specs |
| Core owner | Codex | `financial-core`, `household-core`, `batch2-foundations`: logic, catalogues, validation, versioning, core tests |
| Household tool owner | Codex | Six household tool interfaces (§3), their messages, print models, CSV specs and e2e specs |
| Integrator | Claude | Merges Codex branches into the website trunk at checkpoints; runs combined regression, privacy, accessibility and print checks; prepares release commits for founder approval |
| Cross-reviewers | Both | Per W06-P01 §E: Claude reviews dates, recurrence, assignment, household print and mobile. Codex reviews financial parsing, rounding, signs, transfers and neutral wording. Both review privacy, accessibility and exports. |
| Approver | Founder | Phase starts, contract and interface changes that alter scope, releases, anything outward-facing |

## 3. Path ownership

| Path | Owner | Notes |
| --- | --- | --- |
| `eleventy.config.cjs`, `package.json`, `package-lock.json`, `.gitignore`, `.vercelignore`, `playwright.config.cjs` | Claude | Codex requests dependencies through §7 (none expected; the cores have none) |
| `vercel.json` | Claude | Only with founder approval |
| `src/_data/**`, `src/_includes/**`, `src/css/**` | Claude | Includes `categories.js`, `contentSchema.js`, the bridge copy bank, print primitives |
| `src/js/ui/**`, `src/js/adapters/**` | Claude | Shared behaviour and adapter base |
| `src/js/core/financial/**`, `src/js/core/household/**`, `src/js/core/batch2/**` | **Codex** | Moved here by Codex (§5) |
| `src/tools/index.njk`, `src/tools/_template/**`, `src/dev/**` | Claude | Hub, template, gallery, fixture tool |
| `src/tools/rent-split-calculator/**`, `split-bills-by-income/**`, `shared-expense-splitter/**`, `household-bills-calculator/**`, `grocery-budget-calculator/**`, `monthly-bill-tracker/**` | Claude | Financial tool interfaces |
| `src/tools/household-chores-checklist/**`, `cleaning-schedule-generator/**`, `chore-chart-generator/**`, `mental-load-checklist/**`, `printable-shopping-list/**`, `first-apartment-checklist/**` | **Codex** | Household tool interfaces |
| `tests/*.test.cjs`, `tests/helpers/**`, `tests/e2e/framework/**`, `tests/e2e/helpers/**` | Claude | Includes the parity, privacy, CSP, schema and budget tests |
| `tests/core/**` | **Codex** | Core tests, moved out of `src/` so they are never served |
| `tests/e2e/tools/<slug>.*` | Tool owner | The spec, the scenarios file and any helpers (widened from `<slug>.spec.cjs` before Wave 2) |
| `scripts/**` | Claude | Includes the Preview check and the ownership check |
| `docs/w05-*`, existing W02–W04 docs, `prototypes/w04-*` | Claude | |
| `docs/w06-*` | **Codex** | Household tool teams write `docs/w06-<slug>.md` |
| `docs/w07-<slug>.md` | Claude | Financial tool team records (one per team) |
| All existing site files (`src/index.njk`, legal pages, `styles.css`, `script.js`, `analytics.js`, `store-links.js`, `/join`, `/challenge`, `/v`, `.well-known`) | Claude | **Frozen** until Phase 3 and founder approval |

**Inside a tool folder** the tool owner writes:

- `index.njk` (front matter, form from shared macros, static education);
- `tool.js` (adapter wiring);
- `messages.js` (error and warning copy by code);
- `print-model.js` (semantic print snapshot);
- `csv.js` (typed column spec);
- optionally `tool-print.css`. It is scoped to `[data-tool="<id>"]`, uses
  shared tokens only (no raw colour values, checked by a test) and stays
  within the print budget.

**No per-tool screen CSS.** If a tool needs a new screen component (for
example a calendar view), the owner requests it (§7) and the framework adds
it for everyone.

**Enforcement:** `scripts/check-ownership.cjs <base> <head> --owner <claude|codex>`
(Claude, Phase 1 step 1). It reads `ownership.json` (Claude-owned, mirroring
this table) and lists any changed file outside the owner's paths. Run it
before every checkpoint; the integrator runs it before every merge.

**Parallel tool teams** add `--tool <slug>`. Every changed file must then
also be one of the team's own paths: `src/tools/<slug>/**`,
`tests/e2e/tools/<slug>.*` or a `docs/*<slug>*.md` record. A team branch
that touches any shared file fails, even one its owner may edit. Shared
needs go through §7.

## 4. Interfaces

### 4.1 Provided by the framework (Claude) to tool owners

| Id | Interface | Stability |
| --- | --- | --- |
| F-1 | Tool front-matter schema + `src/tools/_template/` (plan §4) | Versioned in `contentSchema.js`; changes via §7 |
| F-2 | Component macros (plan §8): step, field, moneyField, radioCards, checkboxList, repeatableRows, moreOptions, actionBar, errorSummary, resultPanel, summary tiles, data table, transfer list, agenda list, callout, worked example, FAQ, related, app bridge, app section | Signatures documented in the gallery |
| F-3 | `ui/` modules: `controller` (state machine, stale and export gating), `errors` (path→field, summary), `announce`, `repeatable-rows`, `confirm`, `unsaved-guard`, `money-field`, `identity`, `today`, `dom`, `csv`, `copy`, `print`, `print-mode`, `tool-events` (disabled) | Semver comment per module; breaking changes via §7 |
| F-4 | Adapter base: `runCore` (version check, envelope), `formatMoney`/`csvAmount`, Batch 2 factory | As F-3 |
| F-5 | Print primitives (brand bar, title block, section head, summary card, person cards, table, note, endnote, tick box, write-in lines, **month grid**, continuation title), palette tokens, ink mode | Follows the approved print design |
| F-6 | Test helpers: axe runner, reflow matrix, privacy request/storage recorder, CSV download reader, PDF page counter, no-JS loader | As F-3 |

### 4.2 Requested from the cores (Codex)

| Id | Request | Why |
| --- | --- | --- |
| C-1 | Export the supported currency list (code + precision) from the financial core | Currency select without duplicating the allowlist |
| C-2 | Export the error codes each public operation can return | Test that every tool has copy for every code |
| C-3 | Split Batch 2 entry points: calculations without catalogues, and one module per catalogue (shopping, mental load, apartment). Factory signature unchanged. | Money-only pages must not download catalogues (W06-P05 "Page weight"; plan §13) |
| C-4 | Pure helpers for the bill tracker: `reconcilePaidMarks(marks, occurrences)` and `nextUnpaid(occurrences, marks, today)`, **or** confirm they are adapter-owned (then Claude writes them in the tracker folder with the B05/B06 fixtures) | Keeps calculation logic in the cores where possible. Spec C2 says "the tool adapter owns", so this is an explicit choice. |
| C-5 | Move the three cores to `src/js/core/{financial,household,batch2}/`, tests to `tests/core/`, relative imports between them; remove the Git-extraction fallback in the Batch 2 test loader; keep `VERSION` strings | One copy of each core in the website; served as static modules |
| C-6 | Household-tool models for Codex's own interfaces (mental-load stages, shopping quantities and categories, apartment statuses and profile) and answers to W04 Q3 (core label "Food & shopping") and W04-P03 §7.4 (daily routines on excluded days) | Codex-internal, listed so the founder sees the open core items |

## 5. Handoff sequence (who waits for whom)

```
Claude                                   Codex
──────                                   ─────
P1 step 1 tests + step 2 skeleton
  └─ framework SHA F1 (tag w05-f1) ────▶ branch w06/core-integration from F1
                                          move cores + tests (C-5), C-1, C-2, C-3
P1 steps 3–5 (tokens, layouts,            core tests + website suite green
  components, ui) continue in parallel   ◀── ready (checkpoint commit)
P1 step 6: merge w06/core-integration ──
  into w05/framework; adapters on real cores
P1 steps 7–10 → framework SHA F2 ───────▶ Codex household interfaces branch from F2
Wave 1: rent split (Claude)               Wave 1: chores checklist (Codex)
  both on F2; no shared files touched     (needs print Direction A/B for its printout)
Integrator merges both at the wave checkpoint → Preview (after founder approval to push)
```

- **Waves 2–6** repeat the wave 1 pattern (readiness report §5). Each wave
  starts from the latest integrated SHA.
- **Framework fixes found during a wave:**
  1. The tool owner raises a change request.
  2. Claude lands the fix on the trunk.
  3. Codex merges the trunk into its branch.
- **Neither agent works around the framework inside a tool folder.**

## 6. Branches, worktrees and merging

- **Trunk:** `w05/framework` (Claude's worktree: this repository's main
  checkout).
- **Codex branches:**
  - `w06/core-integration`;
  - then `w06/wave<N>-household` (or one per tool), in Codex's own worktrees,
    always branched from a tagged trunk SHA.
- **Merging:**
  - The integrator merges Codex branches into the trunk with a merge commit.
    **Never rebase, squash or amend Codex's commits.**
  - Codex brings trunk changes into its branches by merge, or by rebasing
    its own unpublished commits.
- **Before merge:**
  - `npm test` and `npm run test:e2e` are green on the Codex branch;
  - the ownership check is clean;
  - the core version is unchanged or bumped with notes;
  - Codex has marked the branch ready in a checkpoint commit message.
- **Pushing** any branch (which creates a Vercel Preview) needs founder
  approval per checkpoint. Production only by merge to `main` (plan decision
  P3).
- **Worktree hygiene:**
  - Codex's `w06/batch2-foundations` worktree lives at
    `.local/batch2-foundations` **inside this repository**. Nobody runs
    `git clean -x`/`-X` here.
  - Moving it with `git worktree move` is Codex's call.
  - `debug.log` (untracked) is left alone.

## 7. Change requests

An interface owner changes an interface only after a written request is
recorded in the requester's checkpoint doc:

```
CR-<n> · requester · interface (F-x / C-x / path) · need · proposed change · urgency
```

The owner answers in their next checkpoint (accept, alternative or decline)
and lands the change on their own branch.

The founder decides when a request changes scope, privacy, analytics,
claims, URLs or the approved design.

## 8. Definition of done (per tool, before `release.status: preview`)

- Spec acceptance fixtures pass:
  - core fixtures in `tests/core/`;
  - integration fixtures in the tool's e2e spec (B1 D; B2 D).
- Static education present: method, worked example, FAQs. No-JS state
  correct.
- e2e spec covers:
  - axe in every state at 320 and 1280 px;
  - keyboard flows and reflow;
  - privacy recorder (no requests or storage);
  - CSV (columns, formula safety);
  - copy (money tools);
  - print in A4 and Letter, colour and ink, backgrounds off, page ceilings.
- Messages cover every core error code (C-2). Budgets pass. Metadata
  validates (approved title, H1, description and URL verbatim).
- App bridge copy matches the W04 §2.5 bank. Any claim not on the homepage is
  product-confirmed.
- Cross-review done by the other agent.
- Then the founder reviews on the Preview. Release (`released` + editorial
  dates + sitemap) is a separate release commit by the integrator, approved by
  the founder.

## 9. Reconciliation with Codex's recommendation

Codex is preparing its own integration recommendation independently. The
founder should compare these points. Where they differ, I recommend we adopt
whichever keeps **one owner per path** and **no copied core code**. On
everything else I'm happy to align with Codex.

| Topic | This proposal | Compare with Codex on |
| --- | --- | --- |
| Core location | `src/js/core/{financial,household,batch2}/`, moved by Codex | Path, timing, whether `.mjs` is kept |
| Core tests | `tests/core/` (outside `src/`) | Location and test command |
| Who integrates | Claude as integrator; merge commits; no rewriting of the other's commits | Integration branch name and merge direction |
| Wave order | Six paired waves (one Claude + one Codex tool each) honouring both batch orders | Order, and whether Batch 2 waits for Batch 1 completion |
| Bill tracker paid marks | Pure helpers in core (C-4), in-memory map in the adapter | Which side owns reconciliation |
| Household print layouts | Codex owns per-tool print models and scoped print CSS; Claude owns primitives (including the month grid) | Granularity of shared print primitives |
| Batch 2 page weight | Split entry points (C-3) | Exact module boundaries |
| Release authority | Founder approves; integrator prepares release commits | — |

## 10. Things neither agent does

- Edit the other's worktree or owned paths.
- Push, merge to `main`, deploy, promote a Preview, or change Vercel or
  GitHub settings without approval.
- Re-implement or vendor a core.
- Enable analytics events, add store-click placements or change the Privacy
  Policy.
- Add promotion to printouts or CSVs.
- Publish empty categories, unreleased tools, "coming soon" cards or
  generated landing pages.
- Weaken the CSP or add inline scripts.
