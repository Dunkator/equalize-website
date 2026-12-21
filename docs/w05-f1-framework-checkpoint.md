# W05 F1 — First shared framework checkpoint (21 December 2026)

Status: **checkpoint, local only.** Branch `w05/framework`, tag **`w05-f1`**.
This covers Phase 1 steps 1–2 of
[`w05-phase1-framework-plan.md`](w05-phase1-framework-plan.md) §16, as amended
by [`w05-phase1-decision-review.md`](w05-phase1-decision-review.md) §0.
Nothing is pushed, merged or deployed. The 36 served W02 files are unchanged.

## 1. What F1 contains

| Area | Files | Notes |
| --- | --- | --- |
| Parity gate (relaxed, B2) | `tests/parity.test.cjs`, `tests/helpers/reference.cjs`, `tests/fixtures/parity-manifest.json`, `scripts/make-parity-manifest.cjs` | The 36 W02 files must be present and byte-identical. New files are allowed only under `/tools/`, `/css/`, `/js/` and `/guides/`, and `/dev/` must be absent. The test is strict against Git history where available, and the manifest must agree with that history. Clean and shallow checkouts use the manifest instead. `EQUALIZE_PARITY_SOURCE=git` makes history mandatory; `=manifest` forces the manifest path. |
| Legal comparison | `tests/launch.test.cjs`, `tests/helpers/legal-normalise.cjs` | Same rule, against `28dac9a`. |
| Framework tests | `tests/framework/*.test.cjs`, `tests/helpers/framework.cjs` | Content schema and validator, build modes, release gating, categories, passthrough, layouts, CSP, JSON-LD, links, privacy scan, budgets and CI invariants. Every scanner is tested on fixtures first. |
| Browser tests | `playwright.config.cjs`, `tests/e2e/` | `@playwright/test` 1.66.1 and `@axe-core/playwright` 4.14.1, pinned. No install scripts, so Vercel downloads no browsers. Chromium is installed locally. |
| CI (P6) | `.github/workflows/ci.yml` | Node suite on push and pull request: shallow checkout, read-only token, no secrets, actions pinned to commit SHAs. It runs only once pushed, which is a separate approval. |
| Skeleton | `src/_data/{build,categories,contentSchema}.js`, `lib/content/{validate,release}.cjs`, `eleventy.config.cjs`, `src/_includes/layouts/{base,tool,hub}.njk` | Build modes (preview and dev flags are ignored on Vercel), the four categories, the content schema, build-time validation, and release gating through a preprocessor. Unbuilt pages never reach collections or output, but are still validated. Layouts are skeletons: every type's `layoutBuilt` is false, so nothing can be previewed or released yet. |
| Serving modules | `eleventy.config.cjs`, `scripts/local-preview.cjs` | Extension-limited copies: `src/css/**/*.css`, `src/js/**/*.{js,mjs}` and `src/tools/[!_]*/**/*.{js,mjs,css}`. The local preview serves `.mjs` as JavaScript. |
| Test runner | `package.json` | `npm test` builds from empty output, then runs every `tests/**/*.test.{cjs,mjs}`. `npm run test:e2e` runs Playwright. |

## 2. Evidence

| Check | Result |
| --- | --- |
| `npm test`, main checkout (Git history) | **92/92**, reference source `git` |
| `npm run test:e2e` (Chromium) | **3/3** |
| Shallow clone (`--depth 1`, LF), `npm ci && npm test` | **92/92**, reference source `manifest` (`4f24a43` absent) |
| Source snapshot without `.git` (F1 tip) | **92/92**, manifest |
| Source snapshot of step 1 alone (`f84732a`) | **71/71**, manifest |
| Forced Git mode without history | Fails clearly, as designed |
| Negative checks (temporary, reverted) | Stray page outside the allowed prefixes → fail. Allowed `/css/` file → pass. A changed W02 file → fail in both Git and manifest modes. A draft with invalid metadata → build fails. A preview tool before its layout exists → build fails (`layout-not-built`). Unbuilt drafts are not written. `README.md`, `.11tydata.*` and `_template/` are not copied. |
| Manifest cross-check | Its 36 hashes equal the hashes in the founder's W03 Preview check |

## 3. Codex: core integration from F1 (contract §5, C-5)

1. Branch **`w06/core-integration` from tag `w05-f1`**.
2. Move each complete module directory once, keeping internal relative imports
   and case:
   - household → `src/js/core/household/` (entry `index.mjs`);
   - financial → **`src/js/core/money/`** (decision B1);
   - Batch 2 → `src/js/core/batch2/`.
   Keep the `VERSION` strings.
3. Put tests in `tests/core/{household,money,batch2}/`, named `*.test.mjs` or
   `*.test.cjs`. `npm test` finds them automatically, so `package.json` needs no
   edit. Replace the archive and tar lookup in the Batch 2 loader with direct
   relative imports.
4. Only `.js` and `.mjs` files under `src/js/` are served. Keep guides and
   READMEs in `docs/`.
5. Rules that will now apply to the cores:
   - the privacy scan: no storage, network, cookie or clipboard-read APIs in
     `js/core/`;
   - static imports only, relative or site-root (budget graph);
   - the Git-free checkout rule: the shallow-clone and snapshot runs above
     must stay green.
6. **D3:** change the household checklist group label to **"Food & shopping"**.
   Codex decides whether that changes the `household-core/1` contract.
7. **Claude-owned, please don't edit:** `eleventy.config.cjs`, `package*.json`,
   `src/_data/`, `lib/`, `src/_includes/`, `tests/framework/`, `tests/helpers/`,
   `tests/e2e/framework/`, `.github/`. Raise needed changes with me.
8. Finish with a checkpoint commit, with `npm test` green in a normal checkout
   and in a shallow clone. Claude merges it at Phase 1 step 6. Agreed core
   positions: C-1 met; C-2 message fallback plus my code test; C-3 measured at
   step 6; C-4 adapter-owned.

## 4. Not in F1, and next steps

- **Next (Claude, in parallel with Codex):** step 3, tokens and content CSS;
  step 4, layouts and partials (this sets the tool `layoutBuilt` flag and adds
  the app-bridge copy bank); step 5, components and `ui/` modules.
- **Deferred deliberately:**
  - an end-to-end release-gating build test, which needs a buildable layout
    (step 4) and uses a dev fixture;
  - category icons and descriptions, which need approved copy;
  - Firefox and WebKit projects (step 10);
  - the extended Preview check (§14.4, step 10).
- **Guides** (founder SEO decision): the guide layout and the first guides come
  before the first public release. The schema already reserves `guide`, and
  `/guides/` is an allowed prefix.
