# W05 — Session handover (21 December 2026, Phase 1 approved; Wave 1 base)

For a fresh Claude session on equalizeapp.com. **Phase 1 is approved** for
progression to Wave 1 development
([`w05-phase1-approval.md`](w05-phase1-approval.md)). The common base for
Claude and Codex is the local tag **`w05-wave1-base`** (§5). Read this, then
the documents it links to. Wave 1 implementation starts in the new session;
nothing was built for it in this one.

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

The one-off approval to push `w05/framework` (21 Dec, for CI and the Preview)
is used up. Any further push needs a new approval.

## 2. Where everything is

| Ref | Commit | State |
| --- | --- | --- |
| Production / `origin/main` | `2d1c504` (checked 21 Dec: last production deployment 17 Dec) | Live site. W02/W03 not merged. |
| `w02/production-baseline` | `4f24a43` | Pushed. The parity reference. |
| `w03/eleventy-parity` | `107a6ed` | `origin` has `b3e2f2b`. Two local commits close the Preview verification. |
| `w04/design-proposal` | `fb2455a` | Local. |
| `w05/framework-plan` | `8a282b6` | Local. Plan, contract, decision review. |
| **`w05/framework`** | local head = tag **`w05-wave1-base`**; **`origin` has `f6ba85d`** | **Trunk and Claude's working branch.** Commits after `f6ba85d` change only `docs/`. |
| tag `w05-f1` | `aae9b1b` | Local. First shared framework checkpoint. |
| tag `w05-f2` | `371f7a4` | Pushed. Phase 1 completion checkpoint (before the CI reflow fix). |
| tag **`w05-wave1-base`** | the handover commit | **Local. Common base for Wave 1 (Claude and Codex).** Code identical to `f6ba85d`. |
| `w06/core-integration` | `8b5ccba` | Codex. Merged into the trunk at step 6 (`25c85aa`). |

Worktrees (they share this repository's refs, so local tags are visible to
Codex): the main repository (`w05/framework`);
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

**Added 21 December 2026** ([`w05-phase1-approval.md`](w05-phase1-approval.md)):

- **Phase 1 approved** for progression to Wave 1 development.
- **The 15 framework design decisions are approved**, subject to the planned
  accessibility checks. They are listed in
  [`w05-f2-preview-verification.md`](w05-f2-preview-verification.md) §5.
- **Analytics stays disabled during development.** Privacy-preserving
  analytics is reviewed and approved before the first public release.
- **Wave 1 refinements**, without another framework review cycle:
  - R1: editable default participant names, where the approved specs permit;
  - R2: better currency and amount field alignment;
  - R3: validation errors identify the affected participant;
  - R4: worked examples show exact monetary reconciliation and deterministic
    remainder distribution.

## 4. Framework status (Phase 1 complete and approved)

Records: [`w05-f1-framework-checkpoint.md`](w05-f1-framework-checkpoint.md)
(steps 1–2), [`w05-f2-framework-checkpoint.md`](w05-f2-framework-checkpoint.md)
(steps 3–10), [`w05-f2-preview-verification.md`](w05-f2-preview-verification.md)
(push, CI, Preview, the Preview check), [`w05-phase1-approval.md`](w05-phase1-approval.md)
(review and approval) and [`w05-phase1-build-log.md`](w05-phase1-build-log.md).

- **Parity:** the 36 W02 files must be byte-identical; new files only under
  `/tools/`, `/css/`, `/js/` and `/guides/`; `/dev/` absent. Regenerate
  `tests/fixtures/parity-manifest.json` **only** from history with
  `scripts/make-parity-manifest.cjs`.
- **Built:** tokens and content CSS; `base`, `hub`, `tool` and `guide`
  layouts; form and result macros; `ui/` modules; adapters over Codex's cores;
  CSV, copy and print; discovery, JSON-LD and sitemap; guide validation.
- **Start a tool from** `src/tools/_template/` (README inside). The working
  reference is `src/dev/tools/fixture-split/`. The gallery is `/dev/`.
- **Tests:**
  - `npm test` cleans `_site/`, builds and runs `tests/**/*.test.{cjs,mjs}`.
  - `npm run test:e2e` builds `_site/` and `_site-dev/` and runs Playwright in
    Chromium, Firefox and WebKit, then the serial `lab` project. Browsers live
    in `%LOCALAPPDATA%\ms-playwright` (`npx playwright install chromium
    firefox webkit` if missing).
  - Tool e2e specs go in `tests/e2e/tools/<slug>.spec.cjs`.
- **CI:** green at `f6ba85d` (run 50835546088: Node pass; e2e 152 passed,
  13 skipped). Failures appear as public check annotations (the `github`
  reporter), because job logs need a signed-in GitHub account and `gh` is not
  signed in here.
- **Last verified (21 Dec, at the handover):** `npm test` 307/307 (reference
  source `git`); `npm run test:e2e` 152 passed, 13 skipped (Chromium, Firefox, WebKit, lab). A first
  attempt stalled in local WebKit (a click waiting for "stable" past the 30 s
  timeout, then no progress); stopped and rerun clean. If it recurs, stop the
  run and rerun before suspecting the code.

**Reviewing the gallery locally:**

```
$env:EQUALIZE_DEV='1'; $env:EQUALIZE_PREVIEW='1'; npm run preview
```

Open `http://127.0.0.1:4173/dev/`. Afterwards stop the server, run
`Remove-Item Env:EQUALIZE_DEV, Env:EQUALIZE_PREVIEW`, then `npm test` (it
rebuilds `_site/` in production mode).

## 5. Wave 1 base and parallel work

- **Common base: tag `w05-wave1-base`.** It is the trunk commit that carries
  this handover. Its code equals `f6ba85d` (pushed; CI-green; the Preview
  and the independent review used it). The commits after `f6ba85d` change only
  `docs/`.
- **Claude** builds on the trunk `w05/framework` from the tag.
- **Codex** branches `w06/wave1-household` (or one branch per tool) from the
  tag in its own worktree.
- **Wave 1 (contract §5):** rent split (Claude) and chores checklist (Codex),
  with their supporting guides. No shared files are touched; framework fixes go
  through change requests (contract §7) and land on the trunk. Codex merges the
  trunk in.
- **Integration:** merge commits only; never rebase, squash or amend Codex
  commits. Before each merge: `npm test`, `npm run test:e2e` and
  `node scripts/check-ownership.cjs <base> <head> --owner <claude|codex>` green.
- Tell Codex: CR-1 (CRLF in the CI test) was fixed in `4afb35c`; the base tag;
  and the identity note in the F2 record §4.

## 6. What comes next

1. New session: start Wave 1 from `w05-wave1-base` (rent split on the trunk),
   applying R1–R4 (§3).
2. Wave checkpoint: integrate Codex's branch, run every suite, record it,
   then ask the founder for approval to push (CI and Preview).
3. First public release after wave 2 (P5), only after §7 is complete and the
   founder approves a merge to `main`.

## 7. Outstanding release verification (does not block local Wave 1 work)

| Item | Needs |
| --- | --- |
| Protected Preview **hash check**: `node scripts/make-preview-check.cjs 4f24a43 <framework-commit> > .local/preview-check.js`, pasted by the founder in a signed-in browser; record the console table | Founder, on each Preview before release. The current script (for `f6ba85d`) was prepared; its table is not yet recorded. |
| NVDA (Windows) and VoiceOver (iOS) on the gallery, sample tool and each released tool; confirms that the error summary is announced once (decision 13) | A person with the devices |
| Manual print checks in Firefox and Safari (colour and ink-saving) | Manual, each wave |
| Real Safari on macOS and iOS | Manual |
| Analytics: privacy-preserving analytics reviewed and approved | Founder, before the first public release |
| Apple price verification | Founder (W02 pricing gate) |
| W02/W03 production release | Separate approval. Not authorised. |
| Codex: Linux CI, Firefox, WebKit, Safari and device checks for the cores | Codex |

## 8. Resuming

```
git status                     # expect only debug.log and w04.zip untracked
git describe --tags            # w05-wave1-base
git log --oneline -1 origin/w05/framework   # f6ba85d (until the next approved push)
git log --oneline -1 w06/core-integration   # 8b5ccba unless Codex moved on
npm ci && npm test             # expect 307/307 (reference source: git)
npm run test:e2e               # expect 152 passed, 13 skipped
```

Then start Wave 1. No push, merge or deployment without the founder's approval.
