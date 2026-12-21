# W05 F2 — Phase 1 framework completion checkpoint (21 December 2026)

Status: **checkpoint, local only.** Branch `w05/framework`, tag **`w05-f2`**
(the commit carrying this record). It covers Phase 1 steps 3–10 of
[`w05-phase1-framework-plan.md`](w05-phase1-framework-plan.md) §16, as amended
by [`w05-phase1-decision-review.md`](w05-phase1-decision-review.md) §0 and the
[session handover](w05-session-handover.md). Step-by-step detail is in
[`w05-phase1-build-log.md`](w05-phase1-build-log.md).

Nothing is merged or deployed. The 36 served W02 files are unchanged.
**Wave 1 (real tool pages) has not started** and waits for founder approval.

> **Update, 21 Dec 2026:** F2 provisionally accepted; `w05/framework` and the
> tag were pushed. CI found one reflow issue on Linux, fixed in `f6ba85d`; CI
> is now green and a protected Preview exists. See
> [`w05-f2-preview-verification.md`](w05-f2-preview-verification.md).

## 1. What F2 contains

| Step | Commit | Content |
| --- | --- | --- |
| 3 | `ab1c598` | `tokens.css` (tokens, category accents, the 8-hue palette) and `content.css` for the W04 §5 components; no class collisions with `styles.css`. |
| 4 | `4d78ff4` | Layouts and partials (`base`, `hub`, `tool` regions A–J), header and footer, app section, privacy and noscript notices, the app-bridge copy bank, end-to-end release gating on dev fixtures. |
| 5 | `9960de9` | Form and result macros; `ui/` modules (controller and state machine, errors, announce, repeatable rows, confirm, unsaved guard, money field, identity, today, dom, tool events disabled). |
| 6 | `25c85aa`, `d787fa6` | **Codex's approved cores merged** (`w06/core-integration` at `8b5ccba`, merge commit, no Codex commit rewritten). Adapters (`runCore`, money formatting, core messages, Batch 2 factory), CSV with byte-order mark, copy. C-2 test (every core code has copy); C-3 measured: no split needed now. |
| 7 | `3d1b5f1` | Print layer: Direction B primitives with the four refinements, the month grid, renderer, ink mode, generated footer marks; cleaning formats as independent options (overview default) on the fixture. |
| 8 | `da9137e` | Discovery and SEO: collections, related links, breadcrumbs, canonicals, JSON-LD, sitemap (inactive until release); visible Last reviewed date matching the structured data and sitemap. |
| 8b | `f4018ed` | Guide layout and guide validation, before the first public release (SEO decision). |
| 9 | `cfbcbe4` | `src/tools/_template/` (copy-me tool), the dev gallery at `/dev/`, and the fixture tool wired end to end through the money core. |
| 10 | `320e6f5` | Playwright suites in Chromium, Firefox and WebKit; Preview check rows (plan §14.4); CI e2e job. |

## 2. Evidence

| Check | Result |
| --- | --- |
| `npm test`, main checkout (Windows, CRLF, Git history) | **307/307**, reference source `git` |
| `npm run test:e2e`, main checkout | **152 passed, 13 skipped**, green on two consecutive full runs |
| Fresh full clone (`autocrlf=true`), `npm ci && npm test` | **307/307**, reference source `git` |
| Shallow clone (`--depth 1`, `autocrlf=false`, LF), `npm ci && npm test` | **307/307**, reference source `manifest` |
| Same shallow clone, `npm run test:e2e` | **152 passed, 13 skipped** |
| Ownership (`scripts/check-ownership.cjs`) | Every file changed since F1 by Claude is Claude's; Codex paths changed only through the step 6 merge |
| 36 W02 files | Byte-identical (parity test, both reference sources) |
| Budgets (gzip, plan §13) | Fixture page HTML, screen CSS (≤ 18 KB), print CSS (4.5 KB of 14 KB) and JS graphs within budget; the money graph never loads Batch 2 |

The 13 skips are by design: PDF, contrast and CDP-based checks run in Chromium
only, and WebKit skips the Tab-order test (Safari tabs to buttons only with
Full Keyboard Access). The lab timing checks run last, alone, in their own
Chromium project.

## 3. Exit criteria (plan §16)

| Criterion | Status |
| --- | --- |
| All tests green; the 36 files byte-identical | **Met** (§2) |
| Founder reviews the gallery and fixture locally | **Waiting for the founder** (§5) |
| A framework Preview passes the extended check, with correct `.mjs` MIME and no CSP violations | **Waiting for approval to push** `w05/framework`, then the founder's browser check (§6) |
| C-1…C-6 implemented or scheduled | **Met.** C-1 used by the currency select. C-2 by message fallback plus the all-codes test (B5). C-3 measured, no split now; re-measure at wave 3 (B3). C-4 adapter-owned (B4). C-5 done by Codex and merged. C-6: models stay in Codex's adapters; Q3 answered by D3, §7.4 by D1. |

## 4. Codex handoff (contract §5)

- **F2 is tag `w05-f2`.** Codex branches its household tool interfaces from it.
- Start from `src/tools/_template/` (see its README). The working reference is
  `src/dev/tools/fixture-split/`. Tools call cores only through `runCore`
  (`src/js/adapters/run-core.js`) and render text only.
- Tool copy: `messages.js` per tool; the shared bank is
  `src/js/adapters/core-messages.js`. `tests/framework/adapters.test.cjs` fails
  if a new core error code has no copy.
- `js/ui/identity.js` takes `allocateIdentity` from the household core's public
  index, so every tool graph includes that index. If wave 3 budgets get tight,
  a narrower public entry from Codex would help; the framework will not import
  core internals.
- Tool e2e specs go in `tests/e2e/tools/<slug>.spec.cjs` (owner: the tool's
  owner); `tests/e2e/helpers/site.cjs` has the shared helpers.
- **CR-1** (CRLF in the CI test) was fixed in `4afb35c`.

## 5. For the founder: local review

Review the gallery and fixture before Wave 1 (PowerShell):

```
$env:EQUALIZE_DEV='1'; $env:EQUALIZE_PREVIEW='1'; npm run preview
```

Open `http://127.0.0.1:4173/dev/`. Afterwards, close the server, clear the two
variables (`Remove-Item Env:EQUALIZE_DEV, Env:EQUALIZE_PREVIEW`) and run
`npm test`, which rebuilds `_site/` from empty.

Decisions taken inside the approved design, for confirmation (details in the
build log):

| Area | Decision |
| --- | --- |
| Currency | Labels like "British pound (GBP)"; symbols £, US$, €, CA$, A$, NZ$, ₹, JP¥ and code-style units for SGD, ZAR and KWD; negatives with a hyphen (`-£5.00`). The default currency follows the page and browser language, never location. |
| CSV | Header cells are formula-guarded like data cells. |
| Print | Each tool keeps its print layout in `print-model.js`. The endnote carries the page address. With several documents in one print, Chromium shows one running title (a browser limit). |
| Tool pages | "Last reviewed" sits at the end of the education section. |
| Guides | Byline "Equalize team"; related heading "Try the tool"; the contents list includes Questions and Sources. |
| Stale results | Marked by the banner and a dashed outline instead of fading. Fading failed the 4.5:1 text contrast check. |
| Template | The copy-me tool is an equal split, so a fresh copy builds and calculates. |
| Analytics | Tool events stay disabled (`ENABLED = false`); no new tracking. Turning any on would be a separate decision. |
| Copy | Error and status wording comes from the shared bank and the fixture. Real tools need their own copy confirmed in Wave 1. |

## 6. Outstanding verification

| Item | Needs |
| --- | --- |
| Linux CI (Node and e2e jobs) has never run | Approval to push `w05/framework` |
| Framework Preview: the extended check (`node scripts/make-preview-check.cjs 4f24a43 > .local/preview-check.js`), `.mjs` MIME under nosniff, CSP console clean, no browser download in the build log | Approval to push, then the founder pastes the script in a signed-in browser |
| Screen-reader pass: NVDA (Windows) and VoiceOver (iOS) on the gallery and fixture | A person with the devices (cannot be automated) |
| Firefox and Safari print preview of the fixture (colour and ink) | Manual, each wave (Playwright prints PDFs in Chromium only) |
| Real Safari on macOS and iOS | Manual: Playwright's WebKit is close to Safari, not the same |
| Apple price verification (22 Dec) | Founder. It blocks the W02 pricing gate, not the framework. |
| W02/W03 production release | Separate approval. Not authorised. |

A dry run of the Preview check against the local production build passed
every new row. Three existing rows fail locally by design: the `/index.html`
redirect (it goes to https, which cannot connect locally), Vercel analytics
(no `/_vercel` endpoints locally), and 34/36 byte-identical, because this
Windows checkout has CRLF line endings in `analytics.js` and `v/index.html`.
Normalised to LF, both match the reviewed manifest, and Vercel builds from LF.

## 7. Not in F2

- Wave 1 tool pages, the public `/tools/` hub page and the first guides. The
  hub layout is built and tested on `/dev/tools/`.
- Any push, merge, deployment, Preview promotion or settings change.
