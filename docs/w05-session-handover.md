# W05 — Session handover (21 December 2026, updated at the F2 checkpoint)

For a fresh Claude session on equalizeapp.com. **Phase 1 is complete at
framework checkpoint F2** ([`w05-f2-framework-checkpoint.md`](w05-f2-framework-checkpoint.md)).
Read this, then the documents it links to. **Do not start Wave 1** (real tool
pages) until the remaining exit criteria are met and the founder approves.

## 1. Standing rules (founder instructions, repeated across W02–W05)

- **Local commits only.** No push, merge to `main`, deploy, Preview promotion,
  or Vercel or GitHub settings change without explicit founder approval for
  that step. Production and any production merge are **not** authorised.
- **Codex worktrees are read-only to Claude.** Read Codex work with
  `git log` and `git show` only. One Codex worktree sits inside this
  repository (`.local/batch2-foundations`), so **never run `git clean -x` or
  `-X`** here.
- Protected Vercel Previews are verified **only** by the founder pasting a
  read-only script (`scripts/make-preview-check.cjs` and friends) into a
  signed-in browser. Never seek bypass tokens or secrets.
- No new analytics or tracking. No CSP weakening. Keep the existing privacy
  controls.
- Each work package ends at a local checkpoint commit with a `docs/` record.
- Untracked `debug.log` and `prototypes/w04-print-v2/w04.zip` are not ours.
  Leave them alone.

## 2. Where everything is

| Ref | Commit | State |
| --- | --- | --- |
| Production / `origin/main` | `2d1c504` (per the 20 Dec readiness report; confirm with `git fetch` before any release work) | Live site. W02/W03 not merged. |
| `w02/production-baseline` | `4f24a43` | Pushed. The parity reference. |
| `w03/eleventy-parity` | `107a6ed` | `origin` has `b3e2f2b`. Two **local** commits close the Preview verification. |
| `w04/design-proposal` | `fb2455a` | Local. |
| `w05/framework-plan` | `8a282b6` | Local. Plan, contract, decision review. |
| **`w05/framework`** | **`f6ba85d`** on `origin` (F2 tag `371f7a4`, plus the Preview check update and a reflow fix); the Preview record commit is local | **Pushed 21 Dec (authorised). Phase 1 branch. Claude's working branch.** |
| tag `w05-f1` | `aae9b1b` | Local annotated tag: first shared framework checkpoint. |
| tag `w05-f2` | F2 record commit | Local annotated tag: Phase 1 completion checkpoint. Codex branches tool interfaces from it. |
| `w06/core-integration` | `8b5ccba` | **Codex.** Merged into `w05/framework` at step 6 (`25c85aa`). |

Worktrees: the main repository (`w05/framework`);
`../equalize-core-integration` (Codex, `w06/core-integration`);
`../equalize-financial-core`; `../equalize-household-core`;
`.local/batch2-foundations` (Codex).

## 3. Decisions in force

Everything is in [`w05-phase1-decision-review.md`](w05-phase1-decision-review.md) §0,
which wins over the plan. In short:

- Phase 1 authorised.
- **B1:** the financial core lives in `src/js/core/money/`.
- **B2:** strict parity against Git history where available, plus the
  checked-in manifest for clean and shallow checkouts.
- **B3:** C-3 split decided by measurement at step 6.
- **B4:** C-4 is adapter-owned.
- **B5:** C-2 uses a message fallback, plus a Claude test that every core
  error code has copy.
- **P1–P6:** CSV with a byte-order mark; preview pages only on Previews;
  release by merging to `main`, never by promoting a Preview; no comparison
  pages naming competitors; first release after wave 2; **basic CI before the
  first public release**.
- **D1:** daily cleaning routines happen every day (wording fix, no core
  change).
- **D2:** Mental Load goes in Household organisation.
- **D3:** "Food & shopping" (Codex has applied it).
- **SEO:** keep the approved amendments, **including supporting guides
  alongside the first four tools**. The guide layout and the first guides come
  before the first public release.
- **Printables:** Direction B plus four refinements:
  1. simpler repeated week heading on the chore chart;
  2. symbol legend kept on continuation pages;
  3. simpler explanatory wording that keeps accurate privacy disclosures,
     including when percentages are included;
  4. spare space on long checklist pages used for writing space.
  The two cleaning formats are offered independently, with the monthly
  overview selected by default.

Design sources: [`w04-founder-decisions.md`](w04-founder-decisions.md), and
[`w04-p03-printable-refinement.md`](w04-p03-printable-refinement.md) (approved,
as amended). Plan: [`w05-phase1-framework-plan.md`](w05-phase1-framework-plan.md).
Ownership: [`w05-parallel-development-contract.md`](w05-parallel-development-contract.md)
and Codex's `docs/w06-integration-contract.md`.

## 4. Framework status (Phase 1 steps 1–10 done)

Details: [`w05-f1-framework-checkpoint.md`](w05-f1-framework-checkpoint.md)
(steps 1–2), [`w05-f2-framework-checkpoint.md`](w05-f2-framework-checkpoint.md)
(steps 3–10) and [`w05-phase1-build-log.md`](w05-phase1-build-log.md).

- **Parity:** unchanged from F1. The 36 W02 files must be byte-identical; new
  files only under `/tools/`, `/css/`, `/js/` and `/guides/`; `/dev/` absent.
  Regenerate `tests/fixtures/parity-manifest.json` **only** from history with
  `scripts/make-parity-manifest.cjs`.
- **Built:** tokens and content CSS; `base`, `hub`, `tool` and `guide`
  layouts (`layoutBuilt` true for tool, hub and guide); form and result macros;
  `ui/` modules; adapters over Codex's cores; CSV, copy and print; discovery,
  JSON-LD and sitemap; guide validation.
- **Reference tool:** `src/dev/tools/fixture-split/` (every state, CSV, copy,
  print). **Copy-me folder:** `src/tools/_template/` (never built).
  **Gallery:** `/dev/`, dev builds only.
- **Tests:**
  - `npm test` cleans `_site/`, builds, runs `tests/**/*.test.{cjs,mjs}`.
  - `npm run test:e2e` (`scripts/build-e2e.cjs`) builds `_site/` and
    `_site-dev/`, serves both with the `vercel.json` headers, and runs
    Playwright in Chromium, Firefox and WebKit plus a serial `lab` project.
    Browsers live in `%LOCALAPPDATA%\ms-playwright`; if missing, run
    `npx playwright install chromium firefox webkit`.
  - The e2e dev server drops only the CSP's `upgrade-insecure-requests`
    (WebKit upgrades loopback); a smoke test proves it is the only difference.
- **CI:** `.github/workflows/ci.yml` has a Node job and an e2e job (SHA-pinned,
  read-only, no secrets). It has never run, because nothing is pushed.
- **Last verified at F2:**

  | Checkout | Node tests | e2e | Reference |
  | --- | --- | --- | --- |
  | Main checkout (CRLF) | 307/307 | 152 passed, 13 skipped | Git |
  | Fresh full clone | 307/307 | | Git |
  | LF shallow clone | 307/307 | 152 passed, 13 skipped | Manifest |

## 5. Codex integration

- `w06/core-integration` (`8b5ccba`) was merged at step 6 (`25c85aa`), with a
  merge commit; no Codex commit was rewritten. Codex paths have not been
  edited by Claude.
- **CR-1** (CRLF in the CI test) is fixed in `4afb35c`. Tell Codex when next
  in contact.
- **Contract handoff (§5):** framework SHA **F2** = tag `w05-f2`. Codex branches
  its household tool interfaces from it. The F2 record §4 lists what Codex
  needs (template, `runCore`, messages, identity note, e2e spec location).

## 6. Phase 1 exit criteria and what comes next

Steps 3–10 (including 8b) are done; see the F2 record §1.

| Exit criterion (plan §16) | Status |
| --- | --- |
| All tests green; 36 files byte-identical | Met |
| Founder reviews the gallery and fixture locally | Waiting (F2 record §5 has the command) |
| Framework Preview passes the extended check (`.mjs` MIME, no CSP violations) | Waiting for approval to push `w05/framework` |
| C-1…C-6 implemented or scheduled | Met |

Next, only with founder approval: push `w05/framework` for CI and a Preview,
then the Preview check; after the founder's review, **Wave 1** (the first four
tools and their guides) can be authorised.

## 7. Outstanding verification (none blocks local work; all block Wave 1 release)

| Item | Needs |
| --- | --- |
| Linux CI | **Done:** green at `f6ba85d` after one reflow fix ([`w05-f2-preview-verification.md`](w05-f2-preview-verification.md)) |
| Framework Preview on Vercel: extended check, `.mjs` MIME under nosniff, CSP console, no browser download in the build log | Preview exists (protected); the founder runs `.local/preview-check.js` |
| NVDA and VoiceOver (iOS) pass on the gallery and fixture | A person with the devices |
| Firefox and Safari print preview; real Safari on macOS and iOS | Manual, each wave |
| Founder review of the gallery, fixture and the decisions in the F2 record §5 | Founder |
| Apple price verification, scheduled 22 Dec | Founder. It blocks the pricing gate (W02), not the framework. |
| W02/W03 production release (device checks, W02 §8 step 6) | Separate approval. Not authorised. |
| Codex: Linux CI, Firefox, WebKit, Safari, device checks for the cores | Codex |

## 8. Resuming

```
git status                     # expect only debug.log and w04.zip untracked
git log --oneline -3           # w05/framework: F2 record (tag w05-f2), 320e6f5, cfbcbe4
git log --oneline -1 w06/core-integration   # 8b5ccba unless Codex moved on
npm ci && npm test             # expect 307/307 (reference source: git)
npm run test:e2e               # expect 152 passed, 13 skipped
```

Phase 1 is complete. Do not start Wave 1 without the founder's approval.
