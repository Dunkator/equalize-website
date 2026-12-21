# W05 Wave 1 — rent split calculator: review checkpoint (Claude)

> **Status update (21 December 2026):** D-1 approved by the founder, D-2 approved and done, D-3 done. CR-5 and CR-6 are done. See [`w05-wave2-readiness.md`](w05-wave2-readiness.md). The rest of this record is the checkpoint as it stood.

21 December 2026. Branch `w05/wave1-rent-split`, from tag `w05-wave1-base`
(`cc44963`). Local only: nothing pushed, merged or deployed. The trunk
`w05/framework` is unchanged at the base.

| Commit | Content |
| --- | --- |
| `a6df60f` | Framework: R1–R3, release rehearsal, gated tool passthrough, print v1.1, hubs, CR-3, CR-4, evidence script |
| `9e32dda` | Rent split calculator and the how-to-split-rent guide (`preview`) |
| `e7f3cc3` | Independent review fixes (two framework, four tool) |
| this commit | This record and `docs/w05-tool-playbook.md` |

**Status:** ready for founder review. Stopped at the Wave 1 review
checkpoint as briefed. The remaining ten tools have not been started.

## 1. What was built

**Rent split calculator** (`/tools/rent-split-calculator/`, W06-P01 C1)

- Methods: equal, by income (take-home or gross; monthly, yearly or weekly)
  and by room size (m², ft² or agreed weights; shared-space percentage,
  default 50%; shared bedrooms).
- Every amount comes from the financial core's public API (`splitRent`,
  `parseMoney` via `runCore`). The page does no calculation. A
  reconciliation guard refuses to show shares that do not add up.
- All core currencies and precisions (JPY 0, KWD 3 decimals).
- The currency follows the locale: en-GB → GBP, en-US → USD.
- R1: default names "Person n" and "Bedroom n" are editable, selected on
  focus, never repeated, and not counted as work.
- R2: fields stay aligned when one shows an error.
- R3: every message names the person or bedroom, on the field where the fix
  is.
- R4: the result explains who received leftover pennies, and why.
- The result has tiles, a breakdown and a method explanation.
- Exports:
  - typed CSV (raw incomes never exported);
  - copy summary;
  - the W04 premium printout, colour and ink-saving, A4 and US Letter,
    with incomes printed only if ticked and the breakdown on page 2 for 5+
    people.
- Education on the page: method, four worked examples (all checked against
  the core) and seven FAQs.

**Guide** (`/guides/how-to-split-rent/`, kept beside the tool as `guide.njk`)

- Three methods, a comparison table, rounding and agreement advice, and the
  tenancy caveat.
- No statistics, keyword metrics, sources or product claims beyond the
  tool's behaviour.
- Every figure was recomputed independently.

**Hubs** (`/tools/`, `/guides/`, both `preview`): the W04 §6 hub, with a
guides strip.

**Framework** (all Claude-owned paths; no core, Codex or production page
touched):

| Change | Why |
| --- | --- |
| Release rehearsal (`EQUALIZE_REHEARSE=1`, local only, ignored on Vercel) and `tests/framework/rehearsal.test.cjs` | Production tests never saw preview pages. Every preview tool and guide is now checked: it builds as released, appears on its hub and in the sitemap, and fits the budgets. |
| Tool runtime files copied only for tool pages built in the mode | Before, every tool folder's JS reached the production build whatever its status. |
| Discovery split between `/dev/` fixtures and real pages | The real `/tools/` hub was capturing fixture links. |
| R1 (`createRows` defaults), R2 (subgrid alignment for step grids and row cards), R3 (`issuesFrom` `mapPath`/`subjectFor`) | Phase 1 review items, available to every tool |
| `unitField`; print v1.1; opt-in `ui/print-blocks.js` and `adapters/shares.js`; icons `pencil`, `scale`, `ruler` | Approved rent printout. Opt-in, so other pages pay nothing. |
| `money-field`: symbol painted into row templates; `reset()` keeps the locale currency | Review findings 1 and 3 |
| `errors`: an error inside closed More options opens it | Review finding 2 (WCAG 3.3.1, 2.4.3) |
| CR-3: the guide card action reads "Try the tool" for non-calculators | Codex request |
| CR-4: `EQUALIZE_E2E_PORT` moves the Playwright port pair | Codex request |
| `scripts/review-evidence.cjs` | Founder evidence for any tool, from its scenarios file |

## 2. Verification

| Check | Result |
| --- | --- |
| `npm test` | 317 tests: 316 pass, 0 fail, 1 todo (CR-5, §4) |
| `npm run test:e2e` (this branch) | 283 passed, 0 failed, 23 engine skips (Chromium, Firefox, WebKit) |
| Rent spec | 131 passed in three engines, 10 Chromium-only skips. Covers:<br>• fixtures R1–R7, F1–F8, F11, F13, F15 through the page<br>• named errors<br>• axe in empty, error and result states at 320 and 1280 px<br>• reflow, keyboard, no-JS<br>• privacy recorder, CSV, copy<br>• print ceilings in A4 and Letter, colour and ink<br>• five review regressions |
| Exact reconciliation | Every fixture amount, plus a 6-person, 5-bedroom split that sums to the penny |
| Budgets (gzip, rehearsal build) | HTML 10.0 / 35 KB. JS excluding cores **40,604 / 40,960 B**. JS with cores 58.9 / 70 KB. Screen CSS 9.6 / 18 KB. Print CSS 5.1 / 14 KB. |
| Ownership | `check-ownership.cjs w05-wave1-base HEAD --owner claude`: all files Claude's |
| Independent review (sub-agent, read-only) | No blocking defects. Two medium and four low findings, all fixed with tests (§3) |
| **Trial integration with Codex's approved tip `637ad9e`** (disposable worktree; no branch moved) | Clean merge, no overlapping paths. `npm test` 316/0/1 todo. e2e 330 passed, 0 failed (`--workers=4`). Codex ownership clean (11 files). Both tools listed on the hubs. Production contains neither tool's files. |
| Approved household printout on the combined tree | **Byte-identical** to Codex's approved branch: print DOM and pixels, colour and ink, 15 and 49 tasks, same page counts in A4 and Letter |

**Evidence for founder review** (git-ignored, local):

- `.local/review/rent-split-calculator/index.md` lists 40 files:
  - screenshots at 1280 and 375 px: empty, each method's result, two error
    states, the hub and the guide;
  - 16 PDFs: 4 examples × A4/Letter × colour/ink, every one 1 page except
    the six-person example (2);
  - print-view PNGs.
- `.local/review/wave1-combined/` holds both hubs with both Wave 1 tools.

To regenerate: `node scripts/review-evidence.cjs rent-split-calculator`.

## 3. Independent review: findings and resolutions

| # | Finding | Resolution |
| --- | --- | --- |
| 1 | People added later showed "£" whatever the currency | Framework: symbol painted into row templates (`e7f3cc3`) |
| 2 | Error in closed More options unreachable from the summary | Framework: the details element opens (`e7f3cc3`) |
| 3 | Start over reset en-US visitors to GBP | Framework: `reset()` restores the locale default |
| 4 | Agreed weights described as sizes | "Weight" column, "by agreed weight" |
| 5 | Bedroom-part leftovers not explained | Room rounding text, plus a named shared-bedroom leftover. The core's order was checked. |
| 6 | Ineffective print rebuild in `render()` | Removed |
| note | A cancelled currency change still marks the result stale | Predates Wave 1. Harmless; left as is. |
| note | Rehearsal output uses the normal output folder | Rehearsal is refused on Vercel. `review-evidence.cjs` builds into `.local/`. Never deploy a local `_site` (§6). |

## 4. Change requests

| CR | From → to | Subject | State |
| --- | --- | --- | --- |
| CR-2 | Codex → Claude | Chores description under the 110-character minimum | **Settled by the founder** (extended description stands, `docs/w06-wave1-household-approval.md`). No framework change. |
| CR-3 | Codex → Claude | Card wording for non-calculators | Done (`a6df60f`) |
| CR-4 | Codex → Claude | Configurable e2e ports | Done (`a6df60f`); used for the trial integration |
| **CR-5** | Claude → Codex | **Split the Batch 2 entry points (C-3).** The representative Batch 2 graph is 60,223 B against its 59,392 B headroom line. The base had about 285 B spare, and the Wave 1 framework growth used it. | Open, before wave 3. Tracked as a visible todo in `privacy-budgets.test.cjs`; remove it with the split. |
| **CR-6** | Codex → Claude | Front-matter options for an inline card's contextual wording and a household variant of the app section, replacing page-local data files | Accepted; framework work before Wave 2 |

(Wave 1 lesson: both agents numbered a request CR-2. The next number is
CR-7, and the playbook now says to check both agents' records.)

## 5. Integration requirements (at the authorised checkpoint)

1. Fast-forward `w05/framework` to `w05/wave1-rent-split`. Merge
   `w06/wave1-household` with a merge commit (never rebase or squash). The
   trial merge was clean.
2. On the merged trunk:
   - `npm test`;
   - `npm run test:e2e -- --workers=4`;
   - both ownership checks;
   - `node scripts/review-evidence.cjs rent-split-calculator`.
3. Codex then merges the trunk into its branch. That brings it R1–R3, the
   gated passthrough, rehearsal and CR-3/CR-4.
4. Before release (separate approval):
   - set the genuine publication dates;
   - change `preview` to `released` in one release commit by the integrator;
   - update the preview-only assertions;
   - add `related` ids as further tools register.
5. Ownership map: widen Codex's test patterns from `<slug>.spec.cjs` to
   `<slug>.*`, so scenarios files belong to the tool team. Contract change;
   agree with Codex.

## 6. Limitations and outstanding verification

**Not done here:**

- Linux CI.
- Protected Preview (founder-run hash check).
- Real Safari on macOS and iOS.
- NVDA and VoiceOver.
- Firefox and Safari print dialogs.
- Physical A4 and Letter prints.

These are as recorded in the session handover §7.

**Tight JS budget:** rent is within 356 B of the 40 KB limit. Shared
framework modules take about 27.7 KB of it.

**Mobile currency select:** at 375 px the shared money grid truncates
"British pound (GBP)" in the closed select. This affects Batch 2 pages too,
so it is left for a framework polish pass rather than changed now.

**Test load:** Codex's Firefox axe journey times out at 10 workers (passes
alone and at 4). Both agents record runs at `--workers=4`.

**Rehearsal output:** never deploy a locally built `_site` (`vercel deploy
--prebuilt`). The rehearsal mode is environment-gated and refuses to run on
Vercel.

## 7. Decisions for the founder

| # | Decision | Recommendation |
| --- | --- | --- |
| D-1 | Approve the rent split calculator, its guide, its printable and the hubs at this checkpoint | Approve, after reviewing the evidence pack (§2) |
| D-2 | JS budget headroom for later waves | Add a build-time minify step: one new pinned dev dependency, no bundling, about a third off every page's JS. Do it before Wave 2. The alternative is raising the tool JS budget to 48 KB. |
| D-3 | Authorise the local combined integration (§5, steps 1–3) | **Authorised by the founder, 21 December 2026** (local only; carried out next session, see `w05-session-handover.md` §6). A push for CI and a Preview still needs separate approval. |

## 8. For the parallel teams

See `docs/w05-tool-playbook.md`: file layout, front-matter traps, core use,
validation and R3, form patterns, exports and print, budgets, testing (the
scenarios file and cross-engine traps), the pre-review checklist (rehearsal,
evidence) and lessons. Codex's household reference handover
(`docs/w06-wave1-household-approval.md`) is the companion for household
tools and the Direction B print benchmark.
