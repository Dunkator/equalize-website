# W05 — Session handover (21 December 2026, before a Windows restart)

For a fresh Claude session continuing Phase 1 on equalizeapp.com. Read this,
then the documents it links to. **Do not start Wave 1** (real tool pages)
until Phase 1 exit criteria are met and the founder approves.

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
| **`w05/framework`** | **`4afb35c`** (this handover adds one commit on top) | **Local. Phase 1 branch. Claude's working branch.** |
| tag `w05-f1` | `aae9b1b` | Local annotated tag: first shared framework checkpoint. |
| `w06/core-integration` | `8b5ccba` | **Codex.** Cores moved onto F1; ready for step 6. Not merged. |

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

## 4. Framework status (steps 1–2 done)

Details: [`w05-f1-framework-checkpoint.md`](w05-f1-framework-checkpoint.md).

- **Parity:** `tests/parity.test.cjs` and `tests/helpers/reference.cjs`. The
  36 W02 files must be byte-identical. New files are allowed only under
  `/tools/`, `/css/`, `/js/` and `/guides/`, and `/dev/` must be absent. The
  manifest is `tests/fixtures/parity-manifest.json`; regenerate it **only**
  from history with `scripts/make-parity-manifest.cjs`.
  `EQUALIZE_PARITY_SOURCE=git|manifest` forces a mode.
- **Content system:**
  - `src/_data/contentSchema.js` holds the types; every `layoutBuilt` is
    **false**, so nothing can be previewed or released yet.
  - `lib/content/validate.cjs` validates all content at build time.
  - `lib/content/release.cjs` gates release state through an Eleventy
    preprocessor in `eleventy.config.cjs`.
  - `src/_data/build.js`: `EQUALIZE_PREVIEW=1` and `EQUALIZE_DEV=1` work
    locally and are ignored on Vercel.
  - `src/_data/categories.js` holds the four categories.
  - Layout skeletons: `src/_includes/layouts/{base,tool,hub}.njk`.
- **Passthrough:** `src/css/**/*.css`, `src/js/**/*.{js,mjs}` and
  `src/tools/[!_]*/**/*.{js,mjs,css}`.
- **Tests:**
  - `npm test` cleans `_site/`, builds, then runs `tests/**/*.test.{cjs,mjs}`.
  - `npm run test:e2e` runs Playwright 1.66.1 with axe 4.14.1, Chromium only.
    Chromium is installed in `%LOCALAPPDATA%\ms-playwright`; run
    `npx playwright install chromium` if it's missing.
  - The framework suites are in `tests/framework/` and use
    `tests/helpers/framework.cjs`.
- **CI:** `.github/workflows/ci.yml` (Node suite only, SHA-pinned, read-only).
  It has never run, because nothing is pushed.
- **Last verified at `4afb35c`:**

  | Checkout | Node tests | Reference |
  | --- | --- | --- |
  | Main checkout | 92/92 | Git |
  | CRLF (`autocrlf=true`) clone | 92/92 | Git |
  | LF shallow clone | 92/92 | Manifest |

  e2e: 3/3 in Chromium.

## 5. Codex integration

- **`w06/core-integration` (`8b5ccba`)**, based on `w05-f1`:
  - moves household (`9f0b93a`), money (`ef58052`) and Batch 2 (`efca7f6`)
    to `src/js/core/{household,money,batch2}/`, with tests in
    `tests/core/...`, and applies D3;
  - changes only those paths plus `docs/w06-*.md`.
  - Codex reports 230/230 Node tests (138 core + 92 F1), with and without Git,
    plus e2e 3/3.
  - Core gzip total: 34,898 bytes (household 10,853, money 7,307, Batch 2
    16,738).
  - Its record is `docs/w06-core-integration.md` on that branch.
- **CR-1** (Codex → Claude: the CI test failed on CRLF checkouts) is **fixed
  in `4afb35c`**. Tell Codex when next in contact.
- **Step 6 (Claude):**
  1. merge `w06/core-integration` into `w05/framework` with a merge commit,
     never rewriting Codex commits;
  2. re-run every suite, in a normal checkout and a shallow clone;
  3. measure C-3 with real page graphs;
  4. add the C-2 test that every core `fail('CODE', …)` has tool copy.
- Contract handoff after step 10: framework SHA **F2** → Codex branches its
  household tool interfaces from F2 (contract §5).

## 6. Remaining Phase 1 tasks (plan §16; amendments in bold)

| Step | Work |
| --- | --- |
| 3 | `src/css/tokens.css` (tokens, category accents, the 8-hue palette), `content.css` for the W04 §5 components, `:where()` resets only. Check class collisions with `styles.css`. |
| 4 | Layouts and partials: `base`, `hub`, `tool` (regions A–J), header content with "Get the app", footer from released categories, app section, privacy and noscript notices, the **app-bridge copy bank** (W04 §2.5) wired into the validator's `bridgeKeys`. Flip `layoutBuilt` for tool and hub. **Add the end-to-end gating test** (dev fixture under `src/dev/`, built with `EQUALIZE_DEV=1` and `EQUALIZE_PREVIEW=1`). |
| 5 | §8 macros and `ui/` modules: controller and state machine, errors (path → `f-…` id), announce, repeatable rows, confirm, unsaved guard, money field, identity, today, dom, tool-events (disabled, `ENABLED = false`). |
| 6 | Merge Codex's cores (§5 above), adapter base, `runCore`, money formatting, Batch 2 factory, `csv.js` (byte-order mark, P1), `copy.js`, **C-2 test, C-3 measurement**. |
| 7 | Print layer: `print.css` from the approved P03 system **with Direction B and the four refinements**, primitives (including the month grid), renderer, ink mode, footer generation, **cleaning formats as independent options (overview default)**. |
| 8 | Discovery and SEO: collections, related logic, breadcrumbs, canonical, `jsonLd` filter (escaping), sitemap extension (inactive until release), hub layout on fixtures. |
| 8b | **Guide layout** (W04 §8 template) and the guide schema flip, before the first public release (not Phase 4). The `/guides/` prefix is already allowed. |
| 9 | `src/tools/_template/`, dev-only gallery, fixture tool (allocation through the money core). |
| 10 | Full verification: Firefox and WebKit projects, keyboard and screen-reader pass (NVDA, VoiceOver iOS), Firefox and Safari print, **extend `scripts/make-preview-check.cjs`** (§14.4: `.mjs` MIME, dev absent, 36 files, headers). **Add the Playwright suites to CI before the first public release.** |

**Exit criteria (plan §16):**

- all tests green, with the 36 files byte-identical;
- the founder reviews the gallery and fixture locally
  (`EQUALIZE_DEV=1 npm run preview`);
- a framework Preview passes the extended check, with correct `.mjs` MIME and
  no CSP violations;
- C-1…C-6 implemented or scheduled.

## 7. Outstanding verification (none blocks continuing local work)

| Item | Needs |
| --- | --- |
| Linux CI has never run | Founder approval to push `w05/framework` |
| Framework Preview on Vercel: `.mjs` MIME under nosniff, CSP console, no browser download in the build log | Approval to push, then a founder browser check (step 10) |
| Firefox, WebKit and Safari functional runs and print checks; NVDA and VoiceOver | Step 10 |
| Founder review of the gallery and fixture | Step 9/10 |
| Apple price verification, scheduled 22 Dec | Founder. It blocks the pricing gate (W02), not the framework. |
| W02/W03 production release (device checks, W02 §8 step 6) | Separate approval. Not authorised. |
| Codex: Linux CI, Firefox, WebKit, Safari, device checks for the cores | Codex, with step 10 |

## 8. Resuming

```
git status                     # expect only debug.log and w04.zip untracked
git log --oneline -3           # w05/framework: handover commit, 4afb35c, aae9b1b
git log --oneline -1 w06/core-integration   # 8b5ccba unless Codex moved on
npm ci && npm test             # expect 92/92 (reference source: git)
npm run test:e2e               # expect 3/3 (Chromium)
```

Then start **step 3** on `w05/framework`. Wave 1 stays out of scope.
