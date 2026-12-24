# W05 — Session handover (21 December 2026, updated common base with the calendar)

**Superseded on 24 December 2026.** Start with [`mac-development-handover.md`](mac-development-handover.md). This file is history.

For a fresh Claude session on equalizeapp.com.

**Latest, late night 21 December 2026:** Codex's household refinement (feac2c2), the household D-9 promotion, matched app screens, E-1/E-2, CR-17 and CR-18 are integrated locally at ffae34b (pushes held by the founder). Read [`w07-refinement-integration.md`](w07-refinement-integration.md) and the updated [`w07-release-readiness.md`](w07-release-readiness.md); review PDFs are in `.local/output/pdf/`. Next CR: CR-19.

**Earlier that night: all twelve tools are integrated.**
The money wave (D-7 approved) and Codex's five household tools are on
`w05/framework`, pushed at 61558ee for Linux CI and a protected Preview.
Start with [`w07-release-readiness.md`](w07-release-readiness.md) (status,
verification, gallery, promotional copy, open decisions D-8, D-9, E-1 to
E-3, manual checks) and [`w07-household-integration.md`](w07-household-integration.md)
(cross-review, CR-11/12/14 fixes, requests to Codex). Browser tests now
render in production Inter (CR-14). Development-branch pushes within the
integration scope are authorised; merge to `main`, Preview promotion and
deployment are not. The next CR number is CR-17. Everything below is history.

**Update, later on 21 December 2026.** The founder approved three decisions:

- D-4: the ten teams;
- D-5: push the trunk and tag;
- D-6: the shared calendar.

The calendar is built, and the common base for every tool team is now tag
**`w05-parallel-base-3`** (the Linux fix commit after the calendar). Read
[`w05-parallel-base-2.md`](w05-parallel-base-2.md) first. It holds:

- the calendar contract;
- the machine-resource lock;
- the push and CI record.

The five money teams work in `.local/<slug>` on `w07/<slug>`. Their
progress and the integration state are in the consolidated checkpoint
record, `docs/w07-money-wave-checkpoint.md`, when it exists. The text below
describes the previous base and remains accurate history.

**Wave 1 is integrated, the pre-Wave-2 framework work is done, Codex's CR-5
is approved and integrated, and the playbook covers all ten teams.** The
previous common base was tag **`w05-parallel-base`** (`f58534d`).

Read this, then [`w05-parallel-base.md`](w05-parallel-base.md), then
[`w05-wave2-readiness.md`](w05-wave2-readiness.md) for the detail. The
previous handover (the Wave 1 review checkpoint) is in this file's Git
history at `1fb62c9`.

## 1. Standing rules (founder instructions, repeated across W02–W05)

- **Local commits only.** No push, merge to `main`, deploy, Preview
  promotion, or Vercel or GitHub settings change without explicit founder
  approval for that step. Production and any production merge are **not**
  authorised.
- **No further tool implementation** until the founder authorises the
  parallel teams (D-4).
- **Codex worktrees are read-only to Claude.** Read Codex work with
  `git log` and `git show` only. Three Codex worktrees sit inside this
  repository:
  - `.local/batch2-foundations`;
  - `.local/wave1-household`;
  - `.local/cr5-batch2`.

  So **never run `git clean -x` or `-X`** here. Team worktrees will also
  live in `.local/<slug>`.
- **Combined testing goes in disposable worktrees** in the session
  scratchpad: detached, never committed.
  - Link `node_modules` with a directory junction.
  - Delete **only the junction** (`(Get-Item …\node_modules).Delete()`)
    before `git worktree remove --force`.
- Protected Vercel Previews are verified **only** by the founder pasting a
  read-only script (`scripts/make-preview-check.cjs` and friends) into a
  signed-in browser. Never seek bypass tokens or secrets.
- No new analytics or tracking. No CSP weakening. Keep the existing privacy
  controls. **Installs never run package scripts** (`.npmrc`
  `ignore-scripts=true`).
- Each work package ends at a local checkpoint commit with a `docs/` record.
- Untracked `debug.log` and `prototypes/w04-print-v2/w04.zip` are not ours.
  Leave them alone.
- Two review servers from an earlier session hold ports 4190 and 4191. This
  session did not start them, so it leaves them running. Use other ports
  (`EQUALIZE_EVIDENCE_PORT`).

## 2. Where everything is

| Ref | Commit | State |
| --- | --- | --- |
| Production / `origin/main` | `2d1c504` | Live site. W02/W03 not merged. |
| **`w05/framework`** (trunk) | tag **`w05-parallel-base`**; **`origin` has `f6ba85d`** | Final common base. Local. |
| tag `w05-wave2-base` | `aaf2ab5` | Readiness checkpoint; superseded as a base |
| tag `w05-wave1-integrated` | `dbbba69` | Wave 1 combined integration (rent + household) |
| `w05/wave1-rent-split` | `1fb62c9` | Merged into the trunk (fast-forward) |
| `w06/wave1-household` | `637ad9e` | Merged (`1425056`) |
| `w06/cr5-batch2-entry-points` | `20d250a` | Codex CR-5; merged (`009b06c`) |
| tags `w05-f1`, `w05-f2`, `w05-wave1-base` | `aae9b1b`, `371f7a4`, `cc44963` | Preserve |

**Trunk commits since `w05-wave1-base`:**

| Commit | Content |
| --- | --- |
| `1fb62c9` and earlier | Rent, fast-forwarded (`a6df60f`, `9e32dda`, `e7f3cc3`, `6a9a834`, `1fb62c9`) |
| `1425056` | Merge: Codex's household checklist |
| `532a67d` | Configurable evidence port |
| `dbbba69` | Integration record; tag `w05-wave1-integrated` |
| `fc2d977` | D-2 minification |
| `79c8577` | Currency select fix |
| `dc9b1a6` | CR-6 |
| `d4ba2e2` | Ownership for parallel teams |
| `009b06c` | Merge: Codex's CR-5 |
| `7865792` | CR-5 adapter switch |
| `aaf2ab5` | Readiness record, playbook, financial briefs; tag `w05-wave2-base` |
| this commit | CR-5 approval record, playbook with Codex's household briefs, final base record; tag `w05-parallel-base` |

## 3. Decisions in force

- Phase 1:
  - [`w05-phase1-decision-review.md`](w05-phase1-decision-review.md) §0;
  - [`w05-phase1-approval.md`](w05-phase1-approval.md);
  - the fifteen framework decisions;
  - analytics disabled in development.
- **CR-5 (21 Dec):** Codex's implementation approved by the founder; integrated at `20d250a`.
- **D-1 (21 Dec):** rent calculator, guide, printables, tools hub and guides
  hub approved after independent founder browser review.
- **D-2 (21 Dec):** build-time minification approved and done (esbuild
  0.28.2, transform only).
- **D-3:** local integration authorised and done.
- **Codex's household checklist** and Direction B printout are approved
  (household benchmark).
- **Guides live beside their tool** (`src/tools/<slug>/guide.njk`, with an
  explicit `/guides/<id>/` permalink).
- Routine technical and minor visual decisions within the approved specs
  are delegated to Claude. Used here for the currency-grid layout and the
  CR-6 design.

## 4. Verification at this checkpoint

Details in [`w05-wave2-readiness.md`](w05-wave2-readiness.md) §2:

- `npm test`: 326 pass, 0 fail, 0 todo.
- e2e `--workers=4`: 333 passed, 0 failed, 27 engine skips.
- Ownership: all three branches clean.
- Rehearsal: correct.
- Household print: byte-identical to Codex's approved commit.
- Rent evidence: regenerated.
- Currency select: measured in three engines at ten widths.
- Rent JS excluding cores is 25,640 / 40,960 B gzip. The Batch 2 money graph
  is 35,238 B with cores.

## 5. Open decisions and change requests

| # | Item | Recommendation | State |
| --- | --- | --- | --- |
| **D-4** | Authorise ten parallel tool teams | Authorise. Five money teams ([`w07-financial-team-briefs.md`](w07-financial-team-briefs.md)) and five household teams ([`w06-household-agent-briefs.md`](w06-household-agent-briefs.md)). | **Approved 21 Dec**; base is now `w05-parallel-base-3` |
| **D-5** | Push `w05/framework` and `w05-parallel-base` for Linux CI and a protected Preview | Recommended before or with D-4: it proves esbuild and the combined trunk on Linux | **Approved 21 Dec**; pushed with `w05-parallel-base-2` and `-3` |
| **D-6** | Shared screen month calendar (cleaning, bill tracker, chore chart weekly grid); deferred in W04 §5 | Approve one shared component, built while teams start (`w05-parallel-base.md` §4) | **Approved and built**: `calendarView`, `js/ui/calendar.js` |
| CR-5 | Batch 2 entry points | | **Done; approved by the founder** |
| CR-6 | App variant and card wording | Codex to migrate its two page-local copies (readiness §3) | **Done** |
| Ownership widening | `tests/e2e/tools/<slug>.*` for Codex | | Done; for Codex's cross-review |
| Next CR number | **CR-7** | The coordinator allocates for both team sets | |

## 6. When D-4 is authorised

1. Give every team the tag `w05-parallel-base` and its full SHA
   (`git rev-parse w05-parallel-base^{commit}`). The rules are in playbook §11.
2. Create worktrees and assign ports as in the two briefs:
   - money: `w07/<slug>` in `.local/<slug>`, ports 4410–4452;
   - household: `w06/<slug>`, ports 4510–4552.
3. Each team works only in its own paths and stops at its local checkpoint.
   It must pass:
   ```
   node scripts/check-ownership.cjs w05-parallel-base HEAD --owner <owner> --tool <slug>
   ```
4. The integrator merges one team at a time with a merge commit. Each merge
   is verified with:
   - the full Node and e2e suites at `--workers=4`;
   - rehearsal and budgets;
   - evidence;
   - the other agent's cross-review.

   Batch 2 money tools integrate in the P04 order: household bills, grocery,
   bill tracker.

## 7. Outstanding release verification (does not block local work)

| Item | Needs |
| --- | --- |
| Protected Preview **hash check** (`scripts/make-preview-check.cjs`), pasted by the founder | Founder, on each Preview before release |
| NVDA (Windows) and VoiceOver (iOS), including a single error-summary announcement | A person with the devices |
| Manual print in Firefox and Safari dialogs; physical A4 and US Letter samples, colour and ink | Manual, each wave |
| Real Safari on macOS and iOS | Manual |
| Linux CI on the combined trunk (and esbuild on Linux) | After an approved push (D-5) |
| Analytics reviewed and approved | Founder, before the first public release |
| Apple price verification | Founder (W02 pricing gate) |
| Release commit (`released`, genuine publication dates, updated preview-only assertions) | Integrator, after founder approval; first public release after wave 2 (P5) |
| W02/W03 production release | Separate approval. Not authorised. |

## 8. Resuming

```
git status                     # expect only debug.log and w04.zip untracked
git branch --show-current      # w05/framework
git describe --tags            # w05-parallel-base (until new commits)
git log --oneline -3 --all --author-date-order   # look for new Codex branches
npm ci && npm test             # expect 326 pass, 0 fail, 0 todo
npm run test:e2e -- --workers=4                  # expect 333 passed
```

Rent evidence: `EQUALIZE_EVIDENCE_PORT=4291 node scripts/review-evidence.cjs rent-split-calculator`
(output in `.local/review/rent-split-calculator/`).
