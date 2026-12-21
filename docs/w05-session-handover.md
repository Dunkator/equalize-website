# W05 — Session handover (21 December 2026, Wave 1 review checkpoint)

For a fresh Claude session on equalizeapp.com. **Wave 1 is built and at its
review checkpoint.**

- **Claude:** the rent split calculator, its guide and the hubs, on
  `w05/wave1-rent-split` (record:
  [`w05-wave1-checkpoint.md`](w05-wave1-checkpoint.md)).
- **Codex:** the household chores checklist and its guide, on
  `w06/wave1-household`. **The founder has approved it**
  ([`w06-wave1-household-approval.md`](w06-wave1-household-approval.md)).
- **Local combined integration is authorised** (§6). It has not been done
  yet.

Read this, then the documents it links to. Previous handover state (Phase 1,
Wave 1 base) is in this file's Git history at `cc44963`.

## 1. Standing rules (founder instructions, repeated across W02–W05)

- **Local commits only.** No push, merge to `main`, deploy, Preview
  promotion, or Vercel or GitHub settings change without explicit founder
  approval for that step. Production and any production merge are **not**
  authorised.
- **Codex worktrees are read-only to Claude.** Read Codex work with `git log`
  and `git show` only. Two Codex worktrees sit inside this repository:
  - `.local/batch2-foundations`;
  - `.local/wave1-household`.

  So **never run `git clean -x` or `-X`** here.
- **Combined testing goes in disposable worktrees** in the session
  scratchpad: detached, merged with `--no-commit`, never committed.
  - Link `node_modules` with a directory junction.
  - Delete **only the junction** (`(Get-Item …\node_modules).Delete()`)
    before `git worktree remove --force`, so the real `node_modules` is never
    touched.
- Protected Vercel Previews are verified **only** by the founder pasting a
  read-only script (`scripts/make-preview-check.cjs` and friends) into a
  signed-in browser. Never seek bypass tokens or secrets.
- No new analytics or tracking. No CSP weakening. Keep the existing privacy
  controls.
- Each work package ends at a local checkpoint commit with a `docs/` record.
- Untracked `debug.log` and `prototypes/w04-print-v2/w04.zip` are not ours.
  Leave them alone.

The one-off approval to push `w05/framework` (21 Dec, for CI and the Preview)
is used up. Any further push needs a new approval.

## 2. Where everything is

| Ref | Commit | State |
| --- | --- | --- |
| Production / `origin/main` | `2d1c504` (last production deployment 17 Dec) | Live site. W02/W03 not merged. |
| `w02/production-baseline` | `4f24a43` | Pushed. The parity reference. |
| `w03/eleventy-parity` | `107a6ed` | `origin` has `b3e2f2b`. |
| `w04/design-proposal` | `fb2455a` | Local. |
| `w05/framework` (trunk) | `cc44963` = tag **`w05-wave1-base`**; **`origin` has `f6ba85d`** | Unchanged since the base. Integration moves it (§6). |
| **`w05/wave1-rent-split`** | **`6a9a834`** (this handover adds one commit) | **Claude, Wave 1. Local.** |
| **`w06/wave1-household`** | **`637ad9e`** | **Codex, Wave 1, founder-approved. Local.** |
| `w06/core-integration` | `8b5ccba` | Codex. Merged into the trunk at Phase 1 step 6. |
| tags `w05-f1`, `w05-f2`, `w05-wave1-base` | `aae9b1b`, `371f7a4`, `cc44963` | Preserve. |

Commits on `w05/wave1-rent-split` (from `w05-wave1-base`):

| Commit | Content |
| --- | --- |
| `a6df60f` | Framework: R1–R3, release rehearsal, tool passthrough gated by release status, print v1.1, `/tools/` and `/guides/` hubs, CR-3, CR-4, `scripts/review-evidence.cjs` |
| `9e32dda` | Rent split calculator and the how-to-split-rent guide (`preview`) |
| `e7f3cc3` | Fixes from the independent review (currency symbol on new rows, errors inside More options, Start over currency, wording) |
| `6a9a834` | [`w05-wave1-checkpoint.md`](w05-wave1-checkpoint.md) and [`w05-tool-playbook.md`](w05-tool-playbook.md) |

Worktrees:

| Worktree | Branch | Owner |
| --- | --- | --- |
| this repository | `w05/wave1-rent-split` | Claude |
| `../equalize-core-integration` | | Codex |
| `../equalize-financial-core` | | Codex |
| `../equalize-household-core` | | Codex |
| `.local/batch2-foundations` | | Codex |
| `.local/wave1-household` | `w06/wave1-household` | Codex |

## 3. Decisions in force

Phase 1 decisions: [`w05-phase1-decision-review.md`](w05-phase1-decision-review.md)
§0 and [`w05-phase1-approval.md`](w05-phase1-approval.md). In short:

- **B1–B5:**
  - the financial core lives in `src/js/core/money/`;
  - parity is checked against Git history and the manifest;
  - C-3 is decided by measurement;
  - C-4 is adapter-owned;
  - C-2 uses a message fallback.
- **P1–P6:**
  - CSV with a byte-order mark;
  - preview pages only on Previews;
  - release by merging to `main`;
  - no competitor comparison pages;
  - first public release after wave 2;
  - basic CI before that release.
- **Fifteen framework design decisions** (approved). **Analytics stays
  disabled** during development.
- **Wave 1 refinements:** R1–R4. Implemented for rent; see the checkpoint
  §1.
- **Printables:** Direction B as amended. Codex's approved household
  printout is the household quality benchmark.

**Added at the Wave 1 checkpoint (21 December 2026):**

- **Household chores checklist, guide and printout: approved by the
  founder.** Codex's extended search description (CR-2) stands.
- **Local combined integration: authorised** (§6).
- **Guides live beside their tool** as `src/tools/<slug>/guide.njk`, with an
  explicit `/guides/<id>/` permalink. That's the Codex convention; rent
  adopted it. `src/guides/` holds only the guides hub.

## 4. Verification at this checkpoint

| Check | Result |
| --- | --- |
| `npm test` (rent branch) | 317 tests: 316 pass, 0 fail, **1 todo** (CR-5) |
| `npm run test:e2e` (rent branch) | 283 passed, 0 failed, 23 engine skips |
| Rent e2e spec | 131 passed (Chromium, Firefox, WebKit) |
| Rent fixtures through the page | All approved R1–R7 and F1–F3 amounts; F4–F8, F11, F13 and F15 behaviours |
| Ownership | Rent branch: all 44 changed files Claude's. Household `637ad9e`: all 11 Codex's. |
| Independent review (sub-agent) | No blocking defects. All six findings fixed with tests. |
| **Trial combined integration** (rent `e7f3cc3` + household `637ad9e`, disposable) | Clean merge (no shared paths). `npm test` 316/0/1 todo. **e2e 330 passed, 0 failed with `--workers=4`.** |
| Approved household printout on the combined tree | **Byte-identical** to Codex's branch: DOM and pixels; 15 and 49 tasks; colour and ink; same page counts |
| Budgets (rent, gzip) | JS excluding cores **40,604 / 40,960 B** (tight; see D-2). HTML 10.0 / 35 KB. JS with cores 58.9 / 70 KB. Print CSS 5.1 / 14 KB. |

**Known test-load behaviour:** Codex's Firefox axe journey times out at 10
workers. It passes alone and at 4. Record full runs with
`npm run test:e2e -- --workers=4`.

## 5. Open decisions and change requests

| # | Item | Recommendation | State |
| --- | --- | --- | --- |
| **D-1** | Approve the rent split calculator, guide, printout and hubs | Approve, after reviewing the evidence (§9) | **Founder reviewing** |
| **D-2** | JS budget headroom: **proposed build-time minification** | See §5.1 | **Proposed; awaiting decision** |
| D-3 | Local combined integration | | **Authorised** (§6) |
| **CR-5** | Claude → Codex: **split the Batch 2 entry points (C-3).** The representative Batch 2 page graph is 60,223 B against its 59,392 B headroom line. | Codex, before wave 3 | Open. A visible todo in `tests/framework/privacy-budgets.test.cjs`; remove the todo with the split. |
| **CR-6** | Codex → Claude: **front-matter options for an inline tool card's contextual wording and a household variant of the app section.** These replace page-local `<slug>.11tydata.cjs` copy before more teams duplicate it. | Claude, framework, before Wave 2 | Accepted; not started |
| CR-2, CR-3, CR-4 | Description length; card wording; e2e ports | | Settled by the founder; done in `a6df60f`; done in `a6df60f` |
| Next CR number | **CR-7** | | Both agents once used CR-2. Check both agents' records before numbering. |

### 5.1 Proposed JavaScript minification (D-2)

Tool pages ship unminified ES modules. The 40 KB budget for tool JS excluding
cores is mostly taken by shared framework modules (about 27.7 KB for a money
tool). Rent, the largest tool, sits 356 B under the limit, and Wave 1's review
fixes briefly took it over (the rehearsal test caught it).

**Proposal:**

- **What:** minify each copied module at build time with one new pinned dev
  dependency (esbuild `transform`). No bundling, so the module graph, CSP,
  privacy scans and per-file caching stay as they are.
- **Gain:** about a third off every page's JS. Source files keep their
  comments, which double as the parallel teams' documentation.
- **Approval needed:** a new dev dependency changes the approved pinned set
  (A11).
- **Tests:** budget tests then measure the minified output.
- **Timing:** before Wave 2, as part of the framework work.
- **Alternative:** raise the tool JS budget to 48 KB with no build change.
  It's simpler, but costs every visitor bytes.

## 6. Authorised local integration (next session)

Authorised by the founder on 21 December 2026, **local only**. Pushing for
CI and a protected Preview needs a separate approval. Nothing here authorises
a merge to `main`, a deployment or analytics.

1. Re-verify both tips and their common ancestor (`w05-wave1-base`):
   ```
   node scripts/check-ownership.cjs w05-wave1-base w05/wave1-rent-split --owner claude
   node scripts/check-ownership.cjs w05-wave1-base w06/wave1-household --owner codex
   ```
2. Fast-forward `w05/framework` to `w05/wave1-rent-split`.
3. Merge `w06/wave1-household` into `w05/framework` **with a merge commit**.
   Never rebase, squash or amend Codex's commits. The trial merge was clean.
4. On the merged trunk:
   - run `npm test` and `npm run test:e2e -- --workers=4`;
   - run `node scripts/review-evidence.cjs rent-split-calculator`;
   - check both hubs, canonical URLs, metadata, sitemap and contextual links
     in a rehearsal build (`EQUALIZE_REHEARSE=1`);
   - confirm production excludes both preview tools (automated in
     `tests/framework/rehearsal.test.cjs`);
   - recheck the household print matrix (it was byte-identical in the
     trial).
5. Record an integration checkpoint in `docs/`, and tag it (suggested
   `w05-wave1-integrated`). Tell Codex to merge the trunk into its work.
6. Then ask the founder for approval to push for CI and a protected Preview.

## 7. Revised parallel development strategy

**Wave 1 was a reference implementation and framework validation exercise.**
The remaining ten tools will be built by **parallel agent teams**. Do not
start them until the founder authorises it.

- **Base:** every team starts from one tagged, integrated trunk commit (after
  §6 and the pre-Wave-2 framework work below), in its own worktree.
- **One team per tool:** a unique slug, spec, `docs/` record and e2e port
  pair (`EQUALIZE_E2E_PORT`; the port and the next one must be free).
- **Owned paths only** (`docs/w05-tool-playbook.md` §1):
  - `src/tools/<slug>/**`, with the guide beside the tool;
  - `tests/e2e/tools/<slug>.*`;
  - a unique `docs/` file.

  Shared files are never edited by a tool team. Shared needs go to the
  framework owner (Claude) as numbered change requests.
- **References:**
  - money tools follow rent (`docs/w05-tool-playbook.md`);
  - household tools follow Codex's chores checklist and the Direction B
    benchmark (`docs/w06-wave1-household-approval.md`).
- **Roles:**
  - **Claude:** framework owner and integrator.
  - **Codex:** core owner. Codex also builds the household tools or
    supervises their teams, as the contract assigns.
- **Done means:** the contract §8 definition of done, the release rehearsal
  test, `scripts/review-evidence.cjs` evidence, an ownership check, and a
  cross-review by the other agent.
- **Integration:** one merge commit per team branch into the trunk, each
  verified as in §6.
- **Pre-Wave-2 framework work (Claude):**
  - CR-6;
  - D-2 if approved;
  - widen the ownership map's Codex test patterns from `<slug>.spec.cjs` to
    `<slug>.*` (a contract change, agreed with Codex);
  - an optional polish pass for the truncated currency select at 375 px.
- **Before wave 3:** CR-5 (Codex).

## 8. Outstanding release verification (does not block local work)

| Item | Needs |
| --- | --- |
| Protected Preview **hash check** (`scripts/make-preview-check.cjs`), pasted by the founder | Founder, on each Preview before release |
| NVDA (Windows) and VoiceOver (iOS), including a single error-summary announcement | A person with the devices |
| Manual print in Firefox and Safari dialogs; physical A4 and US Letter samples, colour and ink | Manual, each wave |
| Real Safari on macOS and iOS | Manual |
| Linux CI on the combined trunk | After an approved push |
| Analytics reviewed and approved | Founder, before the first public release |
| Apple price verification | Founder (W02 pricing gate) |
| Release commit (`released`, genuine publication dates, updated preview-only assertions) | Integrator, after founder approval; first public release after wave 2 (P5) |
| W02/W03 production release | Separate approval. Not authorised. |

## 9. Local review (founder)

Evidence is git-ignored under `.local/review/`:

- `rent-split-calculator/index.md`: 40 files (screenshots, 16 PDFs,
  print views);
- `wave1-combined/`: both hubs with both tools;
- `site-combined/`: a release-rehearsal build of the combined tree;
- `index.html`: the gallery.

To serve them again (PowerShell, from the repository root):

```
$env:EQUALIZE_SITE_ROOT='.local/review/site-combined'; $env:EQUALIZE_E2E_PLAIN_HTTP='1'
node scripts/local-preview.cjs 4190       # site, with production headers
Remove-Item Env:EQUALIZE_SITE_ROOT, Env:EQUALIZE_E2E_PLAIN_HTTP
```

Site at `http://127.0.0.1:4190/` (`/tools/rent-split-calculator/`,
`/guides/how-to-split-rent/`, `/tools/`, `/guides/`). The gallery is a static
page: open `.local/review/index.html` directly, or serve the folder with any
local static server. To regenerate the rent evidence on any branch:
`node scripts/review-evidence.cjs rent-split-calculator`.

## 10. Resuming

```
git status                     # expect only debug.log and w04.zip untracked
git branch --show-current      # w05/wave1-rent-split
git log --oneline -1 w06/wave1-household    # 637ad9e unless Codex moved on
git log --oneline -1 origin/w05/framework   # f6ba85d (until the next approved push)
npm ci && npm test             # expect 316 pass, 0 fail, 1 todo (CR-5)
npm run test:e2e -- --workers=4
```

Then carry out §6 (authorised). Do not start further tool implementation, and
do not push, merge to `main` or deploy, without the founder's approval.
