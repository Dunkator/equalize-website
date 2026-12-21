# W05 — Phase 1 build log (steps 3–10)

Running record of the Phase 1 framework steps after F1, one entry per local
checkpoint commit on `w05/framework`. It continues
[`w05-f1-framework-checkpoint.md`](w05-f1-framework-checkpoint.md) (steps 1–2)
and follows [`w05-session-handover.md`](w05-session-handover.md). The plan is
[`w05-phase1-framework-plan.md`](w05-phase1-framework-plan.md), as amended by
[`w05-phase1-decision-review.md`](w05-phase1-decision-review.md) §0.

Nothing here is pushed, merged or deployed. The 36 W02 files stay
byte-identical throughout.

## Step 3 — tokens and content CSS

| File | Content |
| --- | --- |
| `src/css/tokens.css` | Custom properties on `:root` only: the existing brand tokens (mirroring `styles.css`, checked by test), the W04 ★ tokens (text-body, border-strong, status colours, spacing, containers), disabled-control colours, the four category accents, the approved 8-hue household palette (W04-P03 §2.2, Direction B) and print ink. |
| `src/css/content.css` | The W04 §5 component set for new pages: reset, buttons, header, breadcrumb, page header, notices, workspace and form controls, radio cards, repeatable rows, more options, action bar, error summary, callouts, result panel, tiles, data table (stacks below 640 px), transfer and agenda lists, export bar with print options, app bridge, app section, education, FAQs, key points, cards, chips, hub, inline tool card, guide layout, confirm dialog, footer. |
| `tests/framework/css.test.cjs`, `tests/helpers/css.cjs` | Token contrast (every text pairing ≥ 4.5:1, palette strong hues ≥ 5.6:1 on white), brand tokens mirror `styles.css`, category accents match `categories.js`, class collisions with `styles.css`, zero-specificity link resets, no raw colours outside tokens, no sticky bars, button targets and state contrast. |

Decisions taken inside the approved design:

- **Disabled buttons** use `--disabled-text #4B5563` on `#F3F4F6` (6.9:1) with a
  dashed border. The board's `#6B7280` gives only 4.39:1, below the W04 §2.2
  requirement that disabled states also reach 4.5:1.
- **Class names:** the shared set is `.btn`, `.btn-primary`, `.btn-outline`,
  `.btn-white`, `.container`, `.eyebrow` and `.store-badge(s)`. The board's
  `.step` and `.faq` collide with homepage classes, so new pages use `.wstep`
  and `.faqs`. The collision test also caught `.is-open` (homepage menu).
- **Size:** `tokens.css` + `content.css` = 8.6 KB gzip (budget 18 KB).

Evidence: `npm test` 102/102.

## Step 4 — layouts and partials

| File | Content |
| --- | --- |
| `src/_includes/layouts/base.njk` | Document shell: en-GB, title, description, canonical (`site.url` + permalink), noindex unless released (and always under `/dev/`), Open Graph without an image (A13 deferred), Inter 400–800 (300 dropped), `tokens.css` + `content.css`, JSON-LD data blocks (released pages only), one module script, skip link, header, footer. Discovery data is computed once here. |
| `src/_includes/layouts/tool.njk` | Regions A–I in the W04 order, with `data-region` markers: breadcrumb, header (category eyebrow, H1, lede, promise strip), noscript notice, workspace form (hidden until JS; privacy notice; error summary slot), result (heading focus target, status, stale banner, result nav, summary/breakdown/method blocks, "Things to check"), export bar (from `tool.capabilities`; ink-saving radio pair; print formats and options from `tool.print`), app bridge (from the copy bank, inside the hidden result), static education (method, example, FAQs), related tools and guides, app section, print root, confirm dialog, polite announcer. |
| `src/_includes/layouts/hub.njk` | Breadcrumb, eyebrow, H1, lede, promise strip, jump chips with counts (only with two or more categories), reserved search slot, a section per category with a released tool, guide list for a guides hub, app section (same-tab badges). |
| `src/_includes/partials/` | `site-header.njk` (Features · Free tools · [Guides] · Pricing · FAQ, then "Get the app" → `#get-equalize`; menu button hidden until JS), `site-footer.njk` (generated Free tools and Guides columns), `app-section.njk`, `breadcrumb.njk`. |
| `src/_includes/components/cards.njk` | Tool card, guide card, inline tool card (stretched link, capability tags only). |
| `src/_data/bridge.js` | The approved app-bridge copy bank (W04 §2.5, six tools), wired into the validator's `bridgeKeys`. |
| `src/_data/nav.js`, `icons.js`, `categories.js` | Header and footer content, app-section copy (homepage claims), approved notices; the inline icon set; category icons and the board's intros for Money and Chores. |
| `lib/content/discovery.cjs` | Released tools and guides, categories with released tools, hub lookup, related-tools rule (plan §5), breadcrumbs, canonical, escaped JSON-LD (BreadcrumbList, WebApplication, Article), sitemap entries, display dates. |
| `lib/content/regions.cjs` | Build-time region check: order, required regions, hidden workspace, non-empty method/example/FAQs on released tools. A failure stops the build. |
| `src/sitemap.njk` | Extended: released content adds `{ loc, lastmod: editorial.reviewed }`. Nothing is released, so production output is byte-identical (parity). |
| `src/js/ui/site.js`, `src/css/print.css` | Header menu (W02 behaviour); print placeholder until step 7. |
| `src/dev/tools/` | Dev fixtures: a hub, two released tools (Money, Chores), one preview and one draft tool. |
| Tests | `gating-build.test.cjs` (separate dev + Preview and Vercel-Preview builds: drafts never written; preview pages noindex, no JSON-LD and absent from hub, related lists, footer and sitemap; Vercel ignores `EQUALIZE_DEV`; scanners, canonical/og:url/sitemap/breadcrumb agreement, H1 = JSON-LD name, dateModified = lastmod, new-tab badges), `discovery.test.cjs` (related rules, ordering, hub choice, breadcrumbs, JSON-LD escaping, regions). Schema and skeleton tests updated. |

Schema: `tool` and `hub` now have `layoutBuilt: true`; `tool.icon` is required
and must exist; hubs declare `hub.lists` (`tools` or `guides`); print formats
need ids, labels, two or more entries and a default; typed pages may not set
front-matter `layout` or `sitemap`.

Decisions taken inside the approved design (for founder review at the
checkpoint):

- **Pages extend their layout** (`{% extends "layouts/tool.njk" %}` with named
  blocks) instead of setting front-matter `layout`. This gives tool owners
  clear slots (workspace, result, breakdown, method, example, FAQs) and lets the
  layout own every region's position. The validator enforces it.
- **No `role="alert"` on the error summary.** Focus moves to the summary when it
  appears; adding `role="alert"` makes screen readers announce it twice. To be
  confirmed in the NVDA/VoiceOver pass (step 10).
- **Framework pages do not load `analytics.js`.** Adding even the existing
  cookieless pageviews to new pages is the founder's choice (plan §7.8), so it
  stays off until decided before the first release.
- **Header section state:** "Free tools" carries `aria-current="page"` on the
  hub and `aria-current="true"` on tool pages (in the section, not the page).
- **Board copy reused:** category intros for Money and Chores, app-section
  headings and points, notices. Shopping and Organisation intros need approved
  copy before their first release; they render only when present.

Evidence: `npm test` 125/125 (production build: no framework page, 36 files
byte-identical, sitemap unchanged).

## Step 5 — form and result components, `ui/` modules

| File | Content |
| --- | --- |
| `src/_includes/components/form.njk` | Macros (plan §8): `step` (fieldset + numbered legend), `field` (text, number, date), `selectField`, `moneyField` (amount + currency unit, `inputmode="decimal"`), `currencySelect` (visible, never in "More options"), `radioCards`, `checkboxList`, `repeatableRows` (template with `{i}`/`{n}`), `moreOptions` (`<details>`), `actionBar`, `tiles`, `dataTable` (caption, scoped headings, stacks below 640 px), `transferList`, `agendaList`, `callout`, `workedExample`, `faqs`/`faq`. Ids follow core paths (`f-<path>`); household fields are `autocomplete="off"`. |
| `src/js/ui/dom.js` | Text-only DOM building (`h`, `append`, `clear`), icon cloning from the page's `<template id="ui-icons">`, focus helper. |
| `src/js/ui/errors.js` | `pathToId`, nearest-ancestor field lookup, error summary with links that focus the field, inline messages with `aria-invalid` and `aria-describedby`. |
| `src/js/ui/controller.js` | The state machine `empty → editing → result ⇄ stale` (pure `transition`), exports enabled only in `result`, stale banner and dimmed result, focus to "Your result", one announcement per action, unexpected exceptions become a generic message with entries kept, confirmed Start over, `refresh()` for status-only changes. |
| `src/js/ui/repeatable-rows.js` | Template rows re-numbered on every change (ids, labels, descriptions match core paths), stable identity from `allocate()`, Add focuses the new row, contextual Remove labels, confirmation when something references the row, focus moves sensibly after removal, row limit. |
| `src/js/ui/confirm.js`, `unsaved-guard.js`, `money-field.js`, `announce.js`, `today.js` | Native `<dialog>` confirm (Cancel first, Escape cancels, focus returns); leave warning armed only with meaningful work (A10); currency unit display and confirmed currency change that clears amounts but keeps structure; polite announcer; local date without UTC shift. |
| `src/js/ui/tool-events.js` | Disabled interface (`ENABLED = false`), twelve registered tool ids, five event names, no calls. |
| `src/js/package.json`, `src/dev/package.json` | `"type": "module"` so Node tests import the browser modules cleanly (not served). |
| `tests/framework/ui.test.cjs` | Path → id mapping, the state machine, local dates, tool-events disabled with exact enums and no calls, the analytics placement allowlist unchanged, static relative imports only. |

The privacy scanner caught a comment in `dom.js` that named the banned
HTML-parsing APIs; the comment was reworded and the scanner left strict.

Evidence: `npm test` 131/131.

## Step 6 — Codex core integration, adapters and exports

### Merge of Codex's approved core branch

| Item | Result |
| --- | --- |
| Pre-merge ownership check (contract §3) | `075e062`: `scripts/check-ownership.cjs` with `scripts/ownership.json`. `w05-f1..w06/core-integration --owner codex`: all 52 files Codex's. `w05-f1..w05/framework --owner claude`: all 53 files Claude's. |
| Merge | `25c85aa`, `git merge --no-ff w06/core-integration` (Codex `8b5ccba`). Merge commit only: no rebase, squash or amend of Codex commits. Codex paths (`src/js/core/**`, `tests/core/**`, `docs/w06-*`) are not edited by Claude. |
| Core versions | Unchanged: `financial-core/1`, `household-core/1`, `batch2-foundations/1`. |
| Suites after the merge | `npm test` 271/271 (133 framework + 138 core); `npm run test:e2e` 3/3; shallow LF clone (`--depth 1`, `autocrlf=false`) `npm ci && npm test` 271/271 with the parity manifest as the reference source. |

### Adapters and exports

| File | Content |
| --- | --- |
| `src/js/adapters/run-core.js` | `runCore(fn, args, { version })`: the envelope passes through when well formed and at the expected version; an exception, wrong version or malformed envelope becomes one generic failure (entries kept, no partial result). `issuesFrom` maps issues to `{ path, message }` for `ui/errors.js`; `warningsFrom` for non-blocking warnings. |
| `src/js/adapters/core-messages.js` | Shared plain-English copy for every core error code (B5). Lookup: tool `messages.js` (by code, optionally by path pattern) → shared bank → core text → generic. Codes a correct page cannot produce (types, identifiers, internal records) map to the generic message. Also warning copy (`INCOMPLETE_ESTIMATES`, `TIME_GUIDE_EXCEEDED`) and cleaning placement reasons (`MONTH_END_CLAMP`, `PREFERRED_WEEKDAY`). |
| `src/js/adapters/money.js` | `formatMoney` (core digits + grouping + unit: `£1,234.50`, `JP¥1,234,567`, `KWD 1.250`), `csvAmount` (core digits, ungrouped), `parseAmount`, `currencies()` from `currencyPrecision` (C-1), `currencyUnit`, `currencyName`, `defaultCurrencyFor` (core `defaultCurrency`, GBP fallback, never IP). Units and names are fixed so screen, print and CSV agree on every browser. |
| `src/js/adapters/batch2.js` | `batch2()`: one `createBatch2Foundations({ financial, household })` per page. |
| `src/js/ui/identity.js` | `createIdentity()`: ids and zero-based `creationIndex` from the household core's sequence; `allocator(kind)` plugs into `repeatable-rows.js`. Never reset, so ids are never reused. |
| `src/js/ui/csv.js` | The only CSV writer (plan §11): typed columns (`text`, `enum`, `decimal`, `integer`, `date`, `currency`), formula guard on text cells and headers, numbers and dates validated and written raw, RFC 4180 quoting, CRLF, BOM (P1), generic slug filenames, Blob + revoked object URL, manual-copy fallback. Invalid values throw: a bad file is never produced. |
| `src/js/ui/copy.js` | Copy summary (the only `clipboard.writeText`), the shared manual-copy fallback and export status messages. |
| `src/_data/currencies.js` | The currency select's options, from the adapter (so templates never duplicate the allowlist). |
| `src/js/ui/errors.js`, `controller.js` | The generic message is now one constant (`UNEXPECTED`) shared by the controller and `runCore`. |

### C-2: every core code has copy

`tests/framework/adapters.test.cjs` collects codes from the core sources:
`fail('CODE', …)`, both `unique()` styles, `coreValue(…, 'CODE')` overrides,
the household `unique()` default, and `warnings.push({ code })`. It found 66
error codes and 2 warning codes; every one has shared copy, and the bank has
no entries for codes no core emits. Every core message (84 texts) is run
through `messageFor` and checked for jargon ("BigInt", "Expected", "record"
and similar) and full sentences. A collector self-test proves each pattern.

### C-3: page-weight measurement (decision B3)

Representative page graphs from the real shared modules (all `ui/` modules a
tool uses, the adapters and the cores), gzip level 9, summed per file:

| Page type | Shared JS (excl. cores) | Including cores | Budget |
| --- | --- | --- | --- |
| Money tool | 18.7 KB | 25.9 KB | 40 / 70 KB |
| Household tool | 17.6 KB | 28.3 KB | 40 / 70 KB |
| Batch 2 money tool | 19.1 KB | 53.4 KB | 40 / 70 KB |

Cores alone: money 7.3 KB, household 10.7 KB, Batch 2 index 16.5 KB (6.3 KB
without catalogues). The catalogues are 9.8 KB of the Batch 2 figure
(shopping 3.8, apartment 2.9, mental load 1.6, shared 1.5).

**Decision under B3: no split now.** A Batch 2 money page is within budget
with about 16 KB left for `print.js` (step 7) and the tool's own code. A new
budget test keeps each representative graph at least 12 KB under budget and
checks that money and household pages never load Batch 2 modules. If the first
Batch 2 money tool (wave 3) goes over, Codex's split entry points are requested
then (contract C-3).

### Decisions taken inside the approved design

- **Currency labels** read "British pound (GBP)"; the unit beside amounts is
  the en-GB symbol (`£`, `US$`, `€`, `CA$`, `A$`, `NZ$`, `₹`, `JP¥`) or the ISO
  code where en-GB has no symbol (SGD, ZAR, KWD). For founder confirmation.
- **Negative amounts** display as `-£5.00` (hyphen-minus, read as "minus").
- **CSV header cells** get the same formula guard as text cells.
- **CSV fallback** shows the text without the byte-order mark.

Evidence: `npm test` 289/289.

## Step 7 — print layer

Built from the approved W04-P03 system (Direction B, with the four
refinements), as plan §10 describes.

| File | Content |
| --- | --- |
| `src/css/print.css` | Shared primitives only, ported from `prototypes/w04-print-v2/print.css`: page rules (portrait 13/13/16 mm, `@page landscape` 10/12/14 mm, paper never forced), footer margin-box typography, "only the print root prints", palette roles from the 8-hue tokens, category accents, ink-saving, masthead, sections with icon tiles, summary card, person cards and badges, `table.p-t` (headings repeat, total once, rows unbroken), note, endnote, write-in lines, tick boxes, the **month grid** and the stale notice. Every class is `p-` prefixed, so print styles cannot touch screen classes. 4.5 KB gzip (budget 14 KB with `tool-print.css`). |
| `src/_includes/partials/print-primitives.njk` | `<template id="print-primitives">` shells with `data-slot` holes, plus the print icon set. On tool pages with the print capability only. The masthead descriptor (`tool.print.descriptor`, default "Free household tools") and the endnote address are static. |
| `src/js/ui/print.js` | The renderer. Builders `p.doc`, `mast`, `section`, `summary`, `people`, `person`, `who`, `table`, `note`, `endnote`, `lines`, `checkbox`, `month` fill shells with `textContent` only. `createPrint({ build, getState, blankTemplate })` rebuilds the root on Print and on `beforeprint`; a stale result, no result, or no format selected prints only a notice; ink mode sets `<html data-mode="ink">` in memory; formats and options come from the export bar. The running title and ink footer logo are a generated `@page` style; every character except letters, digits and spaces is CSS-escaped. |
| `scripts/make-print-assets.cjs`, `src/css/print/` | A **real greyscale** masthead logo (`logo-ink-128.png`, luminance + alpha) and footer marks (`mark.svg`, `mark-ink.svg`) that embed the official 64 px PNG at a fixed 15 px size, because a page-margin box cannot size an image. Generated with Node only (PNG decode and encode, no packages) and deterministic: a test regenerates the files and compares them byte for byte. Served under `/css/`, a prefix the parity rule allows. Closes P03 §7 limits 6 and 7. |
| `eleventy.config.cjs` | Footer `@bottom-left` now shows the mark and "Equalize"; passthrough copies `src/css/**/*.{css,png,svg}`. |
| `lib/content/validate.cjs` | Optional `tool.print.descriptor` (short text). |
| `src/dev/tools/fixture-rota` | Two independent print formats, "Monthly overview" (default) and "Detailed schedule", to exercise the cleaning pattern. |
| `tests/framework/print.test.cjs` | Assets match the generator; print.css budget, prefix, print-root rule, page rules, ink mode, borders-only meaning; every primitive and slot that print.js uses exists in the partial; no prices or store links in print; the CSS-string escaping cannot be broken out of; notice rules (stale, empty, no format, blank template); the build-time footer; the built dev page. |

**Cleaning formats** are independent checkboxes with the monthly overview
checked by default. `build(model, choices)` receives `choices.formats` in
front-matter order. If none is checked, Print asks the person to choose, and
Ctrl+P prints a notice.

**Browser check (Chromium, A4 PDF, rasterised for review).** Sample printout
on the fixture page: masthead with accent segment, summary card, person cards
in palette hues, a 40-row table that repeats its headings and prints the total
once on page 2, note, write-in lines, endnote, then a landscape month grid with
weekend tint and round, square and ticked boxes. The footer (logo, address,
"Page X of Y") and running title ("Shared cost · continued") appear on the
right pages. Ink mode: no fills, grey logo in the header and footer. HTML in
user text prints literally. No console errors.

Decisions and limits for founder review:

- **Running title across several documents.** Chromium cannot select "the
  first page of a named page", so in a printout with two documents (for
  example the cleaning overview plus the detailed schedule) the running title
  also shows at the top of the second document's first page. Tools use a
  collection-level running title ("Cleaning schedule · March 2027") that
  reads correctly there.
- **Tool layouts stay with their tools.** The chore-chart week (refinements
  1 and 2), checklist area cards and spare-space writing lines (refinement 4),
  cleaning trackers and settlement registers go in each tool's
  `tool-print.css` in its wave, built from these primitives. Refinement 3
  (simpler explanatory and privacy wording) is per-tool copy, reviewed with
  each tool.
- **Ink patterns for bars** (hatched, dotted, lined) belong to the tool
  layouts that draw bars (share bar, workload). The shared month grid
  carries meaning through shapes and text.
- **The in-flow endnote always carries the tool address** as well as the
  privacy line, in case margin boxes do not print (Firefox and Safari are
  checked in step 10).

Evidence: `npm test` 298/298.

## Step 8 — discovery and SEO

Most of step 8 was built with the layouts in step 4. This step audited it
against plan §5–6:

| Item (plan) | Where | Test |
| --- | --- | --- |
| Collections `releasedTools`, `releasedGuides`; hub grouped by category order then `hub.order`; empty categories hidden | `lib/content/discovery.cjs`, `layouts/hub.njk` | `discovery.test.cjs`, `gating-build.test.cjs` |
| Related tools: editorial order, released only, deterministic top-up to `min(2, released − 1)` | `relatedTools` | both |
| Related guides omitted when empty; footer Guides column only with a released guide | `layouts/tool.njk`, `partials/site-footer.njk` | `gating-build.test.cjs` |
| Breadcrumbs `Home › Free tools › <h1>`; middle crumb links only when its hub is built | `breadcrumbs` | `discovery.test.cjs` |
| Canonical = `og:url` = sitemap `loc` = last BreadcrumbList item | `base.njk`, `jsonLdBlocks`, `contentSitemapEntries` | `gating-build.test.cjs` |
| JSON-LD escaped (`<`, `>`, `&`, U+2028, U+2029), allowlisted types, released pages only, no CSP change | `jsonLdText`, `jsonLdBlocks` | `discovery.test.cjs`, `pages.test.cjs` |
| Sitemap extension, inactive until release (production `sitemap.xml` byte-identical) | `src/sitemap.njk` | parity, `gating-build.test.cjs` |
| Descriptive link text | link scanner | `pages.test.cjs` |

**Added:** a visible "Last reviewed <date>" line at the end of the education
region on tool pages (`<time datetime>` from `editorial.reviewed`), because
plan §4 and §6 require `dateModified` to equal a visible date. The test now
checks the visible date = JSON-LD `dateModified` = sitemap `lastmod`. For
founder review: placement and wording ("Last reviewed 21 December 2026",
small muted text after the FAQs).

Evidence: `npm test` 298/298.

## Step 8b — guide layout

Built to W04 §8 and plan §7 (founder SEO decision: the guide layout and the
first guides come before the first public release).

| File | Content |
| --- | --- |
| `src/_includes/layouts/guide.njk` | Breadcrumb → category eyebrow → H1 → lede → meta line ("By the Equalize team · Last reviewed <time> · N min read") → "On this page" (collapsed `<details>` on mobile, sticky right rail at 1100 px and up, shown only with two or more entries) → Key points (front matter) → body → Questions (only when the `faqs` block has content) → Sources → related tools ("Try the tool") and guides → app section (same tab, placement `guide-end`). Pages fill `body` and optionally `faqs`. |
| `lib/content/guide.cjs` | `guideBody`: stable, unique H2 ids from their text (author ids kept; layout ids never reused), contents list, reading time at 200 words a minute. `guideIssues`: the build-time substance check. |
| `eleventy.config.cjs` | Filters `guideBody`, `guidesByIds`, `toolById`; the `guide-regions` transform fails the build when a guide breaks a rule. |
| `lib/content/validate.cjs`, `src/_data/contentSchema.js` | Guide `layoutBuilt: true`; required `guide.category` and `guide.keyPoints`. Rules: known category; 3 to 5 key points; related guides registered and not itself; sources need a title and an https URL if linked; **a released guide needs at least one released tool** (W04 §3.5). Comparisons stay disabled (P4). |
| `components/cards.njk` | `inlineToolCard` renders nothing for an unreleased or unknown tool, so a guide can never link to an unreleased page. |
| `src/css/content.css` | `.guide-meta` and spacing for the guide column (the rest of the guide CSS was built in step 3). |
| `src/dev/guides/` | Dev guides hub (`/dev/guides/`), a released guide (`fixture-split-guide`: two inline cards, one for a preview tool that renders nothing, a worked example, a comparison table, a repeated heading, FAQs, a source) and a preview guide (`fixture-rota-guide`). `fixture-split` lists its guide. |
| `tests/framework/guide.test.cjs` | Body processing; substance rules; the built fixtures: anatomy order, contents links resolve to unique ids (rail = mobile list), visible date = Article `dateModified` = sitemap `lastmod`, `datePublished`, inline cards only for released tools, related excludes the preview guide, app section same tab, preview guide noindex with no JSON-LD and absent from hub and sitemap, the tool links back to its guide. |

Substance rules enforced at build (plan §7 rule 4): key points 3 to 5; a
released guide needs a worked example or comparison table in the body; at most
two inline tool cards; the visible Last reviewed date; region order. Sources
for statistics and neutral framing stay on the editorial checklist (they
cannot be detected reliably).

Checked in Chromium at 1280 and 375 px: rail beside the column on desktop,
collapsed contents list under the lede on mobile.

Decisions for founder review:

- **Byline** uses `editorial.reviewedBy`, default "Equalize team" (D13).
- **Related heading** reads "Try the tool" (or "Try the tools and related
  guides"), matching W04's "useful first" principle.
- **The contents list** includes Questions and Sources when present.

Evidence: `npm test` 302/302.

## Step 9 — template, gallery, fixture tool

| File | Content |
| --- | --- |
| `src/dev/tools/fixture-split/` | The reference tool, wired end to end through the money core: currency select beside the total (default from the page and browser language, never IP), equal or weighted method, repeatable people rows (2 to 20, creation-order ids from `identity.js`), client checks then `parseMoney` and `allocateEqual` or `allocateWeighted` through `runCore`, core paths mapped to fields, tiles, a stacking breakdown table with a total row, the method sentence, CSV (typed columns), copy, and print through `print-model.js`. `messages.js` holds only the copy the shared bank lacks. |
| `src/tools/_template/` | Copy-me folder: `index.njk` (commented front matter that passes the build validator as a draft, the same blocks as the fixture), `tool.js`, `messages.js`, `print-model.js` and `README.md` (the steps from W04 §14.2 and the rules the tests enforce). A trimmed copy of the fixture (equal split only). Never built or copied. |
| `src/dev/index.njk` | Dev gallery at `/dev/` (noindex, no structured data, not in the sitemap): links to every fixture, then static renderings of every shared component and state from the real macros: notices, steps, fields, money and currency, radio cards, checkboxes, More options, the error summary and a field in error, a row card, the action bar, result status, the stale banner, tiles (four hues), the data table (with a name that looks like HTML), transfers, agenda, the three callouts, the export bar with a disabled button, the app bridge, key points, a worked example, the inline tool card, FAQs, buttons and cards. |
| `src/_includes/layouts/tool.njk` | The CSV button carries `data-filename` from `tool.csvFilename`. |
| `src/css/content.css` | Fieldset reset for `fieldset.field`; `.row-card__fields`; `.result__method`; stacked groups inside a step keep the grid gap; empty cells are hidden in a stacked table, so a total row shows once. |
| `tests/helpers/framework.cjs` | The privacy scan now also covers `src/dev/`. |
| `tests/framework/reference.test.cjs` | Template: validates as a draft with every required field, has the fixture's blocks, imports only files that exist, calls the core through `runCore`, never appears in production or dev output. Gallery: dev only, noindex, no JSON-LD, not in the sitemap, CSP-clean, links resolve, ids unique, every component on show. Fixture: the built page carries the form, exports and print root; its module graph resolves, includes messages and print model, never loads Batch 2, and fits the §13 budgets. |

Checked in Chromium (scripted, dev build): empty submit → three errors with
focus on the summary; a result with focus on its heading and exports enabled;
an edit marks it stale and disables exports; Add a person focuses the new name;
client errors for weight and duplicate names together; the core's
`ZERO_WEIGHTS` lands on the people list; CSV
`\ufeffPerson,Method,Weight,Share,Currency\r\n…` as `shared-cost.csv`; copy;
`beforeprint` builds the print root; the stale print notice; a currency change
with amounts asks first, clears them and updates the unit (JP¥); Start over
asks first and resets to two empty rows. The fixture prints on one A4 page.
Gallery and fixture checked at 1280 and 375 px.

Notes for founder review:

- **Every tool graph includes the household core's index** because
  `js/ui/identity.js` takes `allocateIdentity` from Codex's public API (one
  source of truth for creation order). This is inside the C-3 measurement and
  the budgets. If wave 3 pages get tight, Codex could expose a narrower entry;
  the framework will not import core internals.
- **Per-tool `print-model.js`** holds the print layout (plan §3 folder shape);
  the fixture was split the same way.
- **The template's sample tool** is an equal split, so a copy builds and
  calculates before it is changed.

Evidence: `npm test` 307/307.

## Step 10 — verification

| File | Content |
| --- | --- |
| `scripts/build-e2e.cjs`, `package.json` | `npm run test:e2e` builds the production site (`_site/`) and a dev + Preview site (`_site-dev/`, ignored by Git and Vercel), each from empty output, then runs Playwright. |
| `scripts/local-preview.cjs` | `EQUALIZE_SITE_ROOT` serves another build folder. For the e2e dev server only (`EQUALIZE_E2E_PLAIN_HTTP=1`), the CSP's `upgrade-insecure-requests` is dropped: WebKit applies it even to plain-HTTP loopback, so no script or style could load. Every other directive and header is served exactly as `vercel.json` sets it, and a smoke test proves that is the only difference. Production, `vercel.json` and review use are unchanged. |
| `playwright.config.cjs` | Two local servers (production and dev); Chromium, Firefox and WebKit projects; a `lab` project (Chromium) that runs the timing checks last and alone. Locale en-GB, Europe/London. |
| `tests/e2e/helpers/site.cjs` | Dev URLs, the fixture states (empty, error, result, stale, dialog), hermetic runs (Google Fonts aborted, so system fonts: a stricter reflow test). |
| `tests/e2e/framework/*.spec.cjs` | axe (every dev page and every fixture state, 320 and 1280 px, WCAG 2.2 AA tags); keyboard (Enter submits, error summary focus and links, add and remove rows, result focus, dialog contains focus, Escape returns it, Tab order); no-JS; runtime privacy (no request after load except same-origin static files, none carrying entered values, storage, cookies, IndexedDB, URL and title unchanged); exports (CSV bytes and filename, formula guard, copy, copy fallback, stale disables all three); print (Chromium PDF page ceilings in A4 and Letter, colour, ink and forced `print-color-adjust: economy`; only the print view shows in print media; page address present; no promotion; text ≥ 7.5 pt; stale notice); contrast (every button variant as `<button>` and `<a>`, default, hover, focus-visible, active and disabled, text ≥ 4.5:1, focus outline ≥ 3:1); reflow (320 to 1280 px, text at 200%, WCAG text-spacing overrides, no clipping, focus never covered or off screen); lab (mobile, CPU 4×: CLS < 0.1, LCP < 2.5 s, the 20-person case < 100 ms warm). |
| `src/css/content.css` | **Fix found by axe:** a stale result was faded with `opacity: 0.62`, which took its text below 4.5:1. It is now marked by the banner and a dashed warning outline; the text keeps full contrast. |
| `src/dev/index.njk` | The gallery shows every button variant as `<button>` and as `<a>`, for the contrast suite. |
| `scripts/make-preview-check.cjs` | Plan §14.4 rows: every framework module (46, 27 of them `.mjs`, listed from the framework commit) served as JavaScript with the same security headers; the dev gallery, fixtures and tool template absent; no `/dev/` in the sitemap. Existing rows unchanged (36 W02 files byte-identical, headers, redirects, noindex, analytics). |
| `.github/workflows/ci.yml` | A second job runs `npm run test:e2e` in all three engines against local builds (same pinned actions, read-only token, no secrets, no deployment URL). It runs only after a push, which needs founder approval. |

Results: `npm run test:e2e` 152 passed, 13 skipped (Chromium-only suites in
Firefox and WebKit, and WebKit Tab order: Safari tabs to buttons only with
Full Keyboard Access), green on two consecutive full runs. `npm test` 307/307.

The Preview check script was dry-run in Chromium against the local production
build: every new row passed. Three rows fail locally by design: the
`/index.html` redirect (https cannot connect locally), Vercel analytics (no
`/_vercel` locally), and 34/36 byte-identical, because this Windows checkout
has CRLF in `analytics.js` and `v/index.html`. After CRLF→LF normalisation
both hashes equal the reviewed manifest, and Vercel builds from LF. The real
check runs only on the protected Preview, from the founder's browser.
