# W05 — final common base for the ten tool teams (Claude, integrator)

21 December 2026. Tag **`w05-parallel-base`** (this record's commit) on
`w05/framework`. **Local only.** Nothing pushed, merged to `main` or
deployed. No tool implementation has started.

This record closes the founder instruction of 21 December 2026:

- integrate Codex's approved CR-5;
- incorporate Codex's household briefs into the playbook;
- finish the shared framework work;
- run the combined regression;
- set the common revision for all ten tool agents.

The detailed verification of the framework work is in
[`w05-wave2-readiness.md`](w05-wave2-readiness.md) (tag `w05-wave2-base`).
That record stands, but its tag is superseded as the team base by this one.

## 1. What was done

| Instruction | Result |
| --- | --- |
| Integrate `w06/cr5-batch2-entry-points` at `20d250a` | **Done.** Merged with a merge commit at `009b06c`, preserving Codex's `ae557fc`, `2b018c0` and `20d250a`. Ownership `1425056..20d250a`: 15 files, all Codex's. Codex has made no commits since. |
| Apply the tested framework patch, within Claude's ownership | **Done** in `7865792` (`src/js/adapters/batch2.js`, `tests/framework/privacy-budgets.test.cjs`; both Claude's). The code matches Codex's `claude-cr5-d2.patch`: the same import of `calculations.mjs`, the same entry, limits and 12 KiB reserve, and Codex's two graph assertions. One extra assertion: the money graph never loads the compatibility `index.mjs`. The comments are fuller, so the patch no longer reverse-applies byte for byte. |
| Measurements | Representative Batch 2 money graph, minified, **35,238 B** with cores (line 59,392). That is identical to Codex's figure. It loads no catalogue file. |
| Incorporate Codex's household briefs | **Done.** [Playbook](w05-tool-playbook.md) §11 covers all ten teams: slugs, owners, categories, specs, branches, ports, records, the base, rules, cross-review and integration order. §12 carries Codex's household rules (core use, the three catalogue entries, draft protection, controls, Direction B print, the evidence record). The playbook now wins where a brief differs. Codex's brief file is Codex's and was not edited. |
| Remaining shared framework work | **None outstanding within approved scope.** Every Phase 1 component the ten specs need exists: agenda list, transfer list, responsive table in a scroll region, print month grid, landscape pages, CR-6 options. The money grid is fixed. One component is outside approved scope: the screen calendar, decision D-6. |
| Final common revision | **`w05-parallel-base`**, this commit. |

## 2. Brief reconciliation (Codex's household briefs and Claude's money briefs)

| Point | Household brief | Money brief | Rule now (playbook §11) |
| --- | --- | --- | --- |
| Ownership command | `--owner codex` | `--owner claude --tool <slug>` | Every team adds `--tool <slug>`. The household brief predates that option. |
| Full-suite workers at a team checkpoint | `--workers=4`; take turns on a shared machine | `--workers=2` | `--workers=4` on your turn, otherwise 2; record which. The integrator always uses 4. |
| Base | "the agreed final tag" | the readiness tag | `w05-parallel-base` for all ten |
| Scenarios file ownership | "confirm the final ownership covers scenarios" | | Confirmed: `tests/e2e/tools/<slug>.*` |
| Whitespace check | `git diff --check` | not listed | Required for all (playbook §9) |

## 3. Combined regression at this commit

| Suite | Result |
| --- | --- |
| `npm test` | **326 tests: 326 pass, 0 fail, 0 todo** |
| Core suites (`tests/core/**`) | **143 pass, 0 fail** |
| `npm run test:e2e -- --workers=4` | **333 passed, 0 failed**, 27 engine skips (Chromium, Firefox, WebKit) |
| Ownership | Codex CR-5 range clean (above). Claude's commits since `w05-wave1-integrated` touch only Claude paths. |
| Household print vs Codex's approved `637ad9e` | Byte-identical (DOM and pixels; 15 and 49 tasks; colour and ink). Measured on `7865792`. Every later commit is documentation only. |
| Reference implementations | Rent and chores trees unchanged since approval (ids in the readiness record §4) |

## 4. Decisions for the founder

| # | Decision | Recommendation |
| --- | --- | --- |
| **D-4** | Authorise the ten parallel teams from `w05-parallel-base` | Authorise. Consider two batches of five if the machine is contended. |
| **D-5** | Push `w05/framework` and the tag for Linux CI and a protected Preview | Approve first: it proves esbuild and the combined trunk on Linux before ten teams depend on them. |
| **D-6** | **A shared screen month calendar.** The W04 founder decisions (§5) deferred calendar grid views, with the agenda list as the primary view. Three later approved specs ask for a desktop calendar: the cleaning schedule (P01 C5), the bill tracker (P04 C2) and, as a weekly grid, the chore chart. | **Approve one shared component, built by the framework owner while the teams start.** A table-based month calendar in a labelled scroll region, opt-in like the print blocks, with the agenda kept as the primary view and its equivalent. Teams build the agenda first either way. Without this, each of three teams would raise the same change request, and the contract forbids per-tool screen CSS. |

## 5. For Codex

- Merge the tag `w05-parallel-base` (not the moving trunk) into any ongoing
  work.
- Its household briefs stay valid, with the base and the two rules above
  taken from playbook §11.
- When convenient, migrate the chores checklist's page-local app copy and
  its hand-written guide card to the CR-6 options (readiness record §3).
- Two items await its cross-review:
  - the ownership widening to `tests/e2e/tools/<slug>.*`;
  - the CR-6 accessible-name difference on the card (readiness record §3).
