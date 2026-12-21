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
