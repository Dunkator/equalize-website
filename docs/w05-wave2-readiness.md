# W05 — integrated parallel-development readiness checkpoint (Claude)

> **Superseded as the team base** by tag `w05-parallel-base` ([`w05-parallel-base.md`](w05-parallel-base.md)). That tag adds the founder's approval of CR-5 and the playbook with Codex's household briefs incorporated. This record's verification still stands.

21 December 2026. Trunk `w05/framework`, tag **`w05-wave2-base`** (this
record's commit). **Local only.** Nothing pushed, merged to `main` or
deployed. No further tool implementation has started.

## 1. Outcomes

| # | Founder instruction | Result | Commits |
| --- | --- | --- | --- |
| 1 | D-1 approval: rent calculator, guide, printables, both hubs | Recorded. All three methods passed independent interactive testing, including exact rounding, zero incomes and shared bedrooms. | — |
| 2 | Authorised local Wave 1 integration | Trunk fast-forwarded to rent, then Codex's household merged with a merge commit. Tag `w05-wave1-integrated`, record [`w05-wave1-integration.md`](w05-wave1-integration.md). | `1425056`, `532a67d`, `dbbba69` |
| 3 | JavaScript minification (D-2) | esbuild 0.28.2 (pinned, transform only, no bundling) minifies `/js/`, `/tools/` and `/dev/` after every build. Rent JS excluding cores **40,766 → 25,640 B** gzip. | `fc2d977` |
| 4 | CR-6 | Household app-section variant (front matter `appVariant`, household default for non-money pages) and contextual inline-card wording. | `dc9b1a6` |
| 5 | Currency select truncation (desktop and mobile) | Currency column sized to its longest label. Third field moves to its own row at ≤ 768 px; stacked at ≤ 480 px. No truncated select at 320–1440 px in any engine. | `79c8577` |
| 6 | CR-5, coordinated with Codex | Codex split the Batch 2 core and handed over (`docs/w06-cr5-handover.md`). Merged with a merge commit; Claude switched the adapter to `calculations.mjs`. A Batch 2 money page loads no catalogue. | `009b06c`, `7865792` |
| 7 | Ownership for parallel teams | Codex tool tests widen to `<slug>.*`; `check-ownership --tool <slug>` rejects any shared file; contract §3 updated. | `d4ba2e2` |
| 8 | Approved reference implementations recorded | §4 | this commit |
| 9 | Playbook finalised; five financial teams prepared | [`w05-tool-playbook.md`](w05-tool-playbook.md), [`w07-financial-team-briefs.md`](w07-financial-team-briefs.md). Codex's [`w06-household-agent-briefs.md`](w06-household-agent-briefs.md) covers the household five. | this commit |

## 2. Verification on the final trunk

| Check | Result |
| --- | --- |
| `npm test` | **326 tests: 326 pass, 0 fail, 0 todo** (the CR-5 todo is now a hard check) |
| `npm run test:e2e -- --workers=4` | **333 passed, 0 failed**, 27 engine skips (Chromium, Firefox, WebKit), on minified modules. That is the 330 from Wave 1 plus the new select test in each engine. |
| Same suite after D-2 alone | 330 passed, 0 failed: minification changed no behaviour |
| Ownership | Rent `w05-wave1-base..w05/wave1-rent-split`: 45 files, all Claude's. Household `..w06/wave1-household`: 11, all Codex's. CR-5 `1425056..w06/cr5-batch2-entry-points`: 15, all Codex's. |
| Release rehearsal (no dev fixtures) | Both tools, guides and hubs: canonicals, sitemap, JSON-LD, hub listings, contextual links both ways, app variants correct. Production has no tool or guide pages. |
| **Household print matrix vs Codex's approved `637ad9e`** | **Byte-identical** print DOM and pixels on the final trunk: 15 and 49 tasks, colour and ink. Page counts unchanged (A4/Letter 1/1 and 2/2). |
| Rent evidence | `node scripts/review-evidence.cjs rent-split-calculator` regenerated on the final trunk (`.local/review/rent-split-calculator/`, git-ignored): 40 files, 16 PDFs, same page counts. Screenshots show the new money grid. |
| Currency select | Measured in Chromium, Firefox and WebKit at 320, 375, 414, 640, 641, 768, 900, 1024, 1280 and 1440 px. It needed 236–248 px and got 120–186 px before; now every select shows its full label, with no overflow. The new reflow test fails on the old CSS. |
| Minification | Legacy root scripts and all W02 parity files are untouched (tested). Module graphs are identical before and after for every tool (tested). A syntax error fails the build. |

### Budgets (gzip, rehearsal build, minified)

| Page | JS excluding cores | JS including cores |
| --- | --- | --- |
| Rent | 25,640 / 40,960 (was 40,766) | 41,083 / 71,680 (was 59,061) |
| Household chores checklist | 18,281 / 40,960 (was 28,181) | 27,798 / 71,680 (was 39,105) |
| C-3 representative money | 14,373 | 20,260 (line 59,392) |
| C-3 representative household | 13,757 | 23,115 |
| C-3 representative Batch 2 money | 14,557 | **35,238** (was 60,301 unminified with all catalogues) |

The Batch 2 figure matches Codex's independent measurement to the byte.

## 3. Changes and why

**D-2.** Details are in `lib/build/minify.cjs`.

- A file is kept as written when minifying would not shrink it. That only
  happens for pure re-export index files, because esbuild rewrites
  `export … from` as an import plus an export.
- esbuild declares an optional postinstall script. Rather than relax the
  "installs never run package scripts" rule (A11), `.npmrc` now sets
  `ignore-scripts=true`, which enforces the rule for every install (local,
  CI, Vercel). esbuild works without the script. The skeleton test pins
  this, and both the Linux and Windows binaries are in the lockfile.
- `EQUALIZE_NO_MINIFY=1` turns minification off for local debugging only.
- **Defect found and fixed before commit:** Eleventy's `dir.output` ignores
  `--output`, so a first draft minified `_site` instead of the folder being
  built (the e2e and evidence builds use `--output`). Found by measuring a
  rehearsal build; the hook uses `directories.output`.

**Currency select** (minor visual decision, delegated). The money grid
gave the select a fixed 7.5rem on mobile and about 186 px on desktop.

- The currency column is now `max-content`, so it fits "New Zealand dollar
  (NZD)", the longest label.
- On desktop the amount field narrows from 372 to about 304 px.
- At 481–768 px the period field takes its own row. At 480 px and under,
  the three fields stack.
- It is still a grid, so R2 alignment holds.
- The dev gallery now shows the real money grid. That is the framework's own
  test surface.

**CR-6.**

- `nav.appSection.household` holds Codex's approved copy, the default for
  non-money tool and guide pages. `appVariant` in front matter overrides it,
  and the validator rejects unknown values.
- `inlineToolCard(item, { title, text, action })` takes contextual wording,
  autoescaped, and keeps the tool's H1 in the accessible name.
- Codex's checklist output is unchanged.
- **Migration note for Codex** (its paths):
  - `household-chores-checklist.11tydata.cjs` can be deleted; the default now
    supplies the same copy.
  - The hand-written card in its `guide.njk` can become
    `inlineToolCard(checklist, { title: "Try it with your weekly shop", text: …, action: "Build your chores checklist" })`.
  - The macro's `aria-label` is "Try the {H1}", and the link carries a hidden
    ": {H1}" suffix. Both differ slightly from the hand-written card. Accept
    them or raise a CR.

**CR-5.**

- Codex asked to keep the split even though D-2 alone passed. That is right:
  it removes all three catalogues from money pages (a further 9,323 B gzip
  with cores).
- The adapter switch and the strengthened test follow Codex's
  specification. The test now asserts the calculations entry, no
  compatibility index and no catalogue file in the money graph.

**Integration helpers.**

- `review-evidence.cjs` takes `EQUALIZE_EVIDENCE_PORT` and stops clearly if
  the port is taken. Ports 4190 and 4191 were held by the previous session's
  founder-review servers (still running, not started here, left alone).
- Test and evidence builds clear `EQUALIZE_NO_MINIFY`.

## 4. Approved reference implementations

Git tree and blob ids at this tag. They are identical to the founder-approved
commits, so the references are byte-for-byte what was reviewed.

| Reference | Paths | Approved at | Tree / blob id (unchanged at the tag) |
| --- | --- | --- | --- |
| **Money: rent split calculator** (Claude) | `src/tools/rent-split-calculator/` | `e7f3cc3` | `780af04c35c4da59fa6eeffca9d629c9af0ee3ed` |
| | `tests/e2e/tools/rent-split-calculator.spec.cjs` | `e7f3cc3` | `b941b8d17680bae34bbfd4a000f066fed18ab037` |
| | `tests/e2e/tools/rent-split-calculator.scenarios.cjs` | `e7f3cc3` | `5cc7ed7f638c7f6a99a8bc1cdba8021397772127` |
| **Household: chores checklist** (Codex) | `src/tools/household-chores-checklist/` | `637ad9e` | `4c26e8c193aa7c9ef0ace7e275ab79ffc4db4971` |
| | `tests/e2e/tools/household-chores-checklist.spec.cjs` | `637ad9e` | `8812f95baa0d7935691af24569928014af3ffbb0` |

To verify: `git rev-parse w05-wave2-base:<path>`.

The framework under the references changed after approval in three ways:

- minification: no behaviour change, the same 330 e2e results;
- the currency grid layout: requested;
- CR-6 defaults: no output change for either reference.

Household print is byte-identical (§2). Use the W04 PNGs and Codex's
Direction B printout as the print benchmarks, as before.

## 5. Change requests

| CR | State |
| --- | --- |
| CR-2, CR-3, CR-4 | Settled or done (Wave 1) |
| **CR-5** (Claude → Codex) | **Done.** Codex `ae557fc` and `2b018c0`; adapter switch by Claude. The C-3 todo is gone, and both C-3 tests are hard. |
| **CR-6** (Codex → Claude) | **Done** (`dc9b1a6`). Codex to migrate its two page-local copies when convenient (§3). |
| Ownership widening (I-6) | Done (`d4ba2e2`). **For Codex's cross-review.** It only widens Codex's own paths. |
| **Next number** | **CR-7.** The coordinator allocates numbers for both sets of teams. |

## 6. Ready for parallel development

- **One base:** tag `w05-wave2-base`. Teams branch from its SHA (worktree
  commands in both briefs). Codex merges this tag, not the moving trunk,
  into any ongoing work.
- **Ten teams, non-overlapping paths:** five money teams on `w07/<slug>`
  (ports 4410–4452), five household teams on `w06/<slug>` (4510–4552). All
  twenty ports were free at this checkpoint, except the two old review
  servers on 4190 and 4191, which are outside both ranges.
- **Scoped ownership check** proves a team touched no shared file. The
  integrator merges one team at a time, each verified as in §2.
- **Machine load:** ten concurrent three-engine suites would saturate one
  machine. Teams develop against their own spec and run the full suite once
  at `--workers=2`. The integrator runs combined suites at `--workers=4`.

## 7. Outstanding (does not block local parallel work)

As in the session handover §8:

- Linux CI on the combined trunk (needs an approved push);
- the protected Preview hash check (founder);
- NVDA and VoiceOver;
- Firefox and Safari print dialogs;
- physical A4 and Letter samples;
- real Safari on macOS and iOS;
- analytics approval;
- Apple price verification;
- the release commit.

esbuild's Linux binary is locked but has only run on Windows here. The
first CI run is where it is proven on Linux.

## 8. Decisions for the founder

| # | Decision | Recommendation |
| --- | --- | --- |
| D-4 | Authorise the ten parallel tool teams from `w05-wave2-base`: five money teams (this brief) and five household teams (Codex's) | Authorise. Consider dispatching in two waves of five if machine load in the first hour shows contention. |
| D-5 | Approve a push of `w05/framework` and the tag `w05-wave2-base` for Linux CI and a protected Preview | Recommended before or alongside D-4, so the minifier and the combined trunk are proven on Linux before ten teams build on it. |
