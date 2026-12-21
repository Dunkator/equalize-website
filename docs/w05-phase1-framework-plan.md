# W05 — Phase 1 framework implementation plan

Status: **approved 21 December 2026; in implementation on `w05/framework`.** Founder amendments are in [`w05-phase1-decision-review.md`](w05-phase1-decision-review.md) §0 and win over this plan: the B2 parity manifest, CI before the first release, "Food & shopping", guides before the first release, and the printable refinements. This plan turns the approved W04
design ([`w04-founder-decisions.md`](w04-founder-decisions.md), which
overrides [`w04-design-system-ia.md`](w04-design-system-ia.md)) and the tool
specifications into a build plan:

- Batch 1: W06-P01 on `w06/household-core`;
- Batch 2: W06-P04 and W06-P05 on `w06/batch2-foundations`.

Where this plan and those documents differ, they win, unless a difference is
listed as a decision in §17.

Readiness, gates and founder actions are in
[`w05-readiness-report.md`](w05-readiness-report.md). Ownership is in
[`w05-parallel-development-contract.md`](w05-parallel-development-contract.md).

---

## 0. Summary

Phase 1 builds a **content framework**, not just a tool template:

- **Each page registers itself.** Every tool, guide, comparison or product
  page declares its own metadata in front matter. Hubs, related links,
  breadcrumbs, canonicals, JSON-LD, the sitemap and footer counts are all
  derived at build time. Adding a page never edits a central list or another
  owner's files.
- **Release state is data.** `draft`, `preview` and `released` decide whether
  a page exists, is noindex, or appears in hubs and the sitemap. Unreleased
  tools never render publicly.
- **Quality gates are tests.** Unique intent, metadata, links, structured
  data, accessibility, privacy, CSP, performance budgets and print limits
  fail the build rather than relying on review alone.
- **Cores stay Codex's.** Tools call the three cores through thin adapters.
  The framework formats and renders but never calculates.
- **Existing pages don't change in Phase 1.** The 36 W03 files stay
  byte-identical. New files may appear only under approved prefixes.

---

## 1. Scope, entry criteria and non-goals

**Entry criteria:**

- W03 Preview verified;
- the parallel contract approved, after reconciliation with Codex's
  recommendation;
- explicit founder approval to start Phase 1.

Printable approval is needed before step 7 (§16), not before Phase 1 starts.

**In scope:**

- layouts (base, hub, tool);
- component macros and `ui/` modules;
- tokens, content and print CSS;
- the content schema and validator;
- discovery, sitemap and structured-data generation (exercised on fixtures,
  so nothing is published);
- adapter infrastructure;
- CSV, copy and print infrastructure;
- the disabled tool-events interface;
- the Node + Playwright + axe test suites;
- the relaxed parity gate;
- a dev-only gallery and a fixture tool.

**Not in Phase 1:**

- any real tool page (wave 1 is Phase 2);
- guide, comparison or product layouts (the schema reserves them, see §7).
  **Amended:** the guide layout and the first guides now come before the
  first public release (P3), not in Phase 4;
- hub search;
- category pages;
- OG image generation;
- header and footer changes on existing pages;
- homepage changes;
- `vercel.json` changes;
- any analytics.

---

## 2. Architecture

```
front matter (one page = one registration)
      │
      ▼
eleventy.config.cjs ── validateContent() ── fails the build on schema/intent errors
      │
      ├─ collections: releasedTools, releasedGuides, … (filtered by release state)
      ├─ computed data: canonical, breadcrumbs, jsonLd, related, robots
      │
      ▼
layouts (base → hub | tool | [guide | comparison | product: later])
      │  component macros (Nunjucks)        static, crawlable HTML (education, FAQs, links)
      ▼
_site/  +  js/ui/*  +  tools/<slug>/tool.js  ──imports──▶  js/core/{money,household,batch2}  (Codex)
                                  │
                                  └── adapters: envelope → fields / result model / print model / CSV rows
```

### 2.1 Content types

| Type | Layout | JSON-LD | Phase | Purpose |
| --- | --- | --- | --- | --- |
| `tool` | `tool.njk` | BreadcrumbList, WebApplication | P1 (fixtures), P2 (real) | One distinct task intent |
| `hub` | `hub.njk` | BreadcrumbList | P1 (fixture), P2 (`/tools/`) | Crawlable index of released items |
| `guide` | `guide.njk` | BreadcrumbList, Article | P4 | "How should we think about this?" |
| `comparison` | `guide.njk` variant | BreadcrumbList, Article | Later | Method A vs method B (neutral) |
| `product` | `product.njk` | BreadcrumbList (+ app markup only once claims and prices are verified) | Later | One app capability, one intent |
| `legal`, `home`, `campaign` | existing | — | — | Unchanged. Campaign `/v/` pages stay noindex and outside this system |

Phase 1 implements the schema for all types. A type whose layout isn't built
yet cannot be set to `preview` or `released`; the validator fails closed.

### 2.2 Release states

| `release.status` | Built in production? | Built on a protected Preview? | robots | Hub / related / sitemap / footer |
| --- | --- | --- | --- | --- |
| `draft` | No | No | — | No |
| `preview` | **No** | Yes (`VERCEL_ENV=preview`, set by Vercel) | `noindex` | No |
| `released` | Yes | Yes | index | Yes |

Local builds behave like production unless `EQUALIZE_PREVIEW=1` is set.
Previews already send `X-Robots-Tag: noindex`, so preview pages carry two
noindex signals. See decision P3 (§17) on never promoting a Preview to
production.

---

## 3. Structure and build

```
src/
  _data/
    site.js               (exists) canonical origin
    build.js              ★ { production, preview } from env; no secrets
    categories.js         ★ 4 categories: id, name, order, description, icon, accent tokens, bridge key
    contentSchema.js      ★ field rules per content type (used by the validator and tests)
    nav.js                ★ header/footer items for new pages (existing pages untouched until P3)
  _includes/
    layouts/  base.njk ★  hub.njk ★  tool.njk ★  legal.njk (exists, unchanged)
    components/  ★ one macro file per component (field.njk, money-field.njk, repeatable-rows.njk,
                   error-summary.njk, result-panel.njk, export-bar.njk, tool-card.njk, breadcrumb.njk, …)
    partials/    ★ header-content.njk, footer-content.njk, app-section.njk, noscript.njk, privacy-notice.njk
    print/       ★ print primitives as <template> markup (brand bar, title block, section head, …)
  css/   tokens.css ★  content.css ★  print.css ★
  js/
    ui/        ★ framework behaviour (Claude): controller, form-state, errors, announce, repeatable-rows,
                 confirm, unsaved-guard, money-field, csv, copy, print, print-mode, identity, today,
                 dom (safe text rendering), tool-events (disabled)
    adapters/  ★ shared adapter base (Claude): envelope handling, path→field mapping, money formatting
    core/      ★ money/ household/ batch2/  (Codex: moved from the prototypes, not copied; `money` per decision B1)
  tools/
    index.njk             ★ /tools/ hub (P2)
    _template/            ★ copy-me folder (never built: permalink false)
    <slug>/ index.njk  tool.js  messages.js  print-model.js  [tool-print.css]
  dev/                    ★ gallery + fixture tool; built only with EQUALIZE_DEV=1, never on Vercel
tests/
  *.test.cjs              existing + new framework tests (Node)
  core/<core>/            ★ core tests, moved by Codex (outside src/ so they are never served)
  e2e/framework/          ★ Playwright: shell, components, gallery, fixture tool
  e2e/tools/<slug>.spec.js★ one per tool, owned by the tool owner
playwright.config.cjs     ★
```

**Build changes** (`eleventy.config.cjs`, Claude):

- Add passthrough globs for `src/css/**`, `src/js/**` and
  `src/tools/**/*.{js,mjs,css}`. Globs mean a new tool never edits the
  config.
- Add the `validateContent` step (§4.3), the collections (§5), the computed
  data (§6) and the filters (`jsonLd`, `absoluteUrl`, `isoDate`,
  `displayDate`).
- Keep `templateFormats: ['njk']` in P1. Markdown for guides is a P4
  decision; markdown-it already ships inside Eleventy, so it needs no new
  dependency.
- **Module files under `nosniff`:** our modules use `.js`. The cores are
  `.mjs`. The P1 Preview check (§14.4) verifies that Vercel serves `.mjs` with
  a JavaScript MIME type. If it doesn't, Codex renames on the move (contract
  §5).
- **Browser baseline:** current evergreen browsers (ES modules, BigInt,
  `<dialog>`, `Intl`). Without module support, visitors see the no-JS state,
  which is a complete static page.

---

## 4. Tool registration and metadata

### 4.1 Schema (tool)

```yaml
---
layout: layouts/tool.njk
permalink: /tools/household-bills-calculator/
type: tool
release: { status: preview }             # draft | preview | released
seo:
  title: "Household Bills Calculator: Weekly, Monthly & Annual Costs | Equalize"   # approved, verbatim
  description: "Add recurring household bills to estimate average weekly and monthly costs and an annualised total."
  h1: "Household Bills Calculator"
  primaryIntent: "household bills calculator"    # unique across ALL content types
editorial:
  published: 2027-01-15                  # set on first release
  reviewed: 2027-01-15                   # visible "Last reviewed", Article/WebApplication dateModified, sitemap lastmod
  reviewedBy: "Equalize team"
tool:
  id: household-bills                    # stable, used by tool-events enum and test fixtures
  category: money                        # money | chores | shopping | organisation
  icon: receipt
  question: "What do our bills cost per week, month and year?"
  capabilities: [print, csv, copy]       # print | csv | copy | blank-template | rotation (displayed as labels)
  kind: calculator                       # internal only, never displayed (W04 2.3)
  owner: claude                          # claude | codex (documentation and the ownership check; not rendered)
  core: batch2                           # financial | household | batch2 (budget and import checks)
  related: [monthly-bill-tracker, split-bills-by-income, first-apartment-checklist]
  guides: []
  bridge: household-bills                # key into the approved bridge copy bank
  csvFilename: household-bills.csv
hub: { order: 40 }
---
```

### 4.2 The twelve registered tools

The title column is shortened. Full titles come verbatim from the specs.

| id | URL | Category | Owner (interface) | Core | Spec |
| --- | --- | --- | --- | --- | --- |
| rent-split | `/tools/rent-split-calculator/` | Money & bills | Claude | financial | B1 C1 |
| bill-split | `/tools/split-bills-by-income/` | Money & bills | Claude | financial | B1 C2 |
| expense-split | `/tools/shared-expense-splitter/` | Money & bills | Claude | financial | B1 C3 |
| household-bills | `/tools/household-bills-calculator/` | Money & bills | Claude | batch2 + financial | B2 C3 |
| bill-tracker | `/tools/monthly-bill-tracker/` | Money & bills | Claude | batch2 + financial + household dates | B2 C2 |
| grocery-budget | `/tools/grocery-budget-calculator/` | Shopping & groceries | Claude | batch2 + financial | B2 C1 |
| chores-checklist | `/tools/household-chores-checklist/` | Chores & cleaning | Codex | household | B1 C6 |
| cleaning-schedule | `/tools/cleaning-schedule-generator/` | Chores & cleaning | Codex | household | B1 C5 |
| chore-chart | `/tools/chore-chart-generator/` | Chores & cleaning | Codex | household | B1 C4 |
| mental-load | `/tools/mental-load-checklist/` | Chores & cleaning *(founder may choose Household organisation)* | Codex | household + batch2 catalogue | B2 C4 |
| shopping-list | `/tools/printable-shopping-list/` | Shopping & groceries | Codex | household + batch2 catalogue | B2 C5 |
| first-apartment | `/tools/first-apartment-checklist/` | Household organisation | Codex | household + batch2 catalogue | B2 C6 |

Category is a discovery facet; owner is a work boundary. The grocery budget
calculator is a financial interface (Claude) shown under Shopping & groceries.

The `tool-events.js` enum (W04 §4) grows from six to twelve ids. It stays
disabled.

### 4.3 Build-time validation (fails the build)

- Required fields present for the type; `permalink` equals
  `/tools/<slug>/` (lowercase, hyphens, trailing slash).
- `tool.id`, `seo.title`, `seo.description`, `seo.h1`, canonical and
  `seo.primaryIntent` are **unique across all content** (intent is compared
  after lowercasing and collapsing whitespace).
- **Length:**
  - title over 60 characters is a warning; over 70 fails;
  - description outside 110–165 characters fails.
  - Approved Batch 2 titles at 63–67 characters only warn.
- `category` exists; `related` and `guides` ids exist as registered content
  (they may be unreleased, see §5); `bridge` key exists in the copy bank.
- `editorial.reviewed` is required for `released`, is a real date and is
  not in the future. `published` ≤ `reviewed`.
- A `released` tool needs the static education regions (method, worked
  example, FAQs). The tool layout checks the region slots aren't empty.
- **No generated public pages:** any template using Eleventy `pagination`
  must set `release.status` other than `released`, or be on an allowlist
  (currently empty). This is the guard against automatically generated
  low-value pages.

---

## 5. Automatic hub, sitemap, related content and footer

| Output | Source | Rule |
| --- | --- | --- |
| `/tools/` hub | `collections.releasedTools` grouped by `categories.js` order, then `hub.order` | Only categories with ≥1 released tool render (sections, jump chips, counts). No "coming soon". Search slot reserved; built at ≥12 released tools (W04 2.3). |
| Related tools | front matter `related`, filtered to released | Editorial order first. If fewer than `min(2, released − 1)` remain, top up from released tools in the same category, then adjacent categories, by `hub.order`. Deterministic; the result is tested. |
| Related guides | `guides`, filtered to released | Section omitted when empty. |
| Breadcrumbs | permalink + type | `Home › Free tools › <h1>`; the guide trail in P4. |
| Footer columns (new pages, P1; all pages, P3) | released categories + `nav.js` | Category links point to hub anchors (`/tools/#money`). The Guides column appears only when ≥1 guide is released. |
| Homepage band | `releasedTools` featured flags (P3) | Reuses the tool-card macro. |
| `sitemap.xml` | the existing `sitemapEntries` filter, extended: released content contributes `{ loc: canonical, lastmod: editorial.reviewed }` | **Phase 1–2 produce no released tools, so `sitemap.xml` stays byte-identical** (parity-pinned). It changes at the first release (P3), in a reviewed, re-baselined commit. |

**Descriptive internal links:**

- Anchor text is the target's H1 or its `question`.
- A test rejects "click here", "read more", "learn more" and "here" as the
  whole link text on new pages.

---

## 6. Canonicals, metadata and structured data

- **Canonical:** `site.url + permalink` (apex, https, trailing slash). The
  tests require the canonical, `og:url`, the sitemap `loc` and the
  BreadcrumbList's last `item` to be identical. Preview pages also emit a
  canonical (to their future URL) with `noindex`.
- **Head (base layout):**
  - `lang="en-GB"` (A12);
  - title, description, canonical, robots;
  - `og:title/description/url/type`; `og:image` is added only when A13 images
    exist;
  - no keywords meta.
- **JSON-LD:**
  - one `jsonLd` filter builds every block from the same front matter as the
    visible page;
  - serialised with `<`, `>`, `&`, U+2028 and U+2029 escaped as `\uXXXX`, so
    content can never close the `<script>` element;
  - `type="application/ld+json"` is a data block that CSP `script-src` does
    not execute, so **no CSP change** is needed (confirmed on the P1 Preview:
    no console violations).

| Type | Fields | Not used |
| --- | --- | --- |
| BreadcrumbList | every non-home page, matching the visible breadcrumb | — |
| WebApplication (tools) | `name` = H1, `url`, `description`, `applicationCategory` (`FinanceApplication` for money tools, `LifestyleApplication` otherwise), `operatingSystem: "Any"`, `browserRequirements: "Requires JavaScript"`, `isAccessibleForFree: true`, `inLanguage: "en-GB"`, `dateModified` = reviewed date, `publisher` Organization | ratings, reviews, `offers`. No rich result is expected without ratings, and app ratings must not be reused. |
| Article (guides, comparisons: later) | `headline` = H1, `datePublished`, `dateModified` = visible "Last reviewed", `author`/`publisher` Organization "Equalize", `mainEntityOfPage` | invented authors or quotes |
| Organization + WebSite (homepage) | Phase 3, because it changes the homepage | — |
| App markup (product pages) | Only after claims are verified. `offers` only while the pricing gate reports PASS. | ratings |
| FAQPage, HowTo, Review, AggregateRating | — | **never** (FAQ content stays on the page, but no markup is relied on) |

**Tests:**

- every JSON-LD block parses, and its `@type` is in the allowlist;
- `name`/`headline` equals the H1;
- `dateModified` equals the visible `<time datetime>` and the sitemap
  `lastmod`;
- no JSON-LD on preview or draft pages that are absent in production.

---

## 7. SEO acquisition programme: page types and guardrails

The framework supports continuous publishing of interconnected tools, guides,
comparisons and product pages while preventing thin or duplicate pages.

**Interconnection model:**

- tool ↔ its 1–2 guides;
- guide → 1–2 inline tool cards and related guides;
- comparison → the tool that applies each method;
- product page → the related free tools (useful first) and the app section;
- hubs list everything released.

All links are generated from front-matter ids, so every edge has a test.

**Guardrails, enforced where possible:**

1. **One page, one intent.** `seo.primaryIntent` is unique across types
   (§4.3), so a guide cannot target a tool's intent and a product page cannot
   target a tool's intent.
2. **No audience or country variants** (for couples, roommates, UK, US) and
   no category pages until a category has ≥6 released tools *and* unique
   introductory copy (W04 3.6). Audience language belongs in examples and
   FAQs.
3. **No generated public pages** (§4.3 pagination guard). Every released page
   is written and reviewed individually.
4. **Substance requirements by type:**
   - tools need method, worked example and FAQs;
   - guides need key points, ≥1 worked example or comparison table, sources
     for any statistic, and a reviewed date;
   - comparisons need a neutral framing (no "fairest") and both methods
     worked through with the same numbers;
   - product pages need verified app claims only.
   Checked by required regions plus the editorial checklist.
5. **Editorial dates are honest.** "Last reviewed" changes only when content
   is materially reviewed. The date is visible, in JSON-LD and in the sitemap.
   A test keeps the three in agreement.
6. **Crawlable and server-rendered.** All education, FAQs, links and hub
   content are static HTML. JavaScript only reveals the workspace. A test
   checks the no-JS HTML contains the H1, method, worked example and FAQs.
7. **Competitor comparisons** (for example Equalize vs a named app) are **not
   enabled**: decision P4 (§17).
8. **No new measurement.** SEO success is judged from Search Console (an
   existing, external tool) and, if the founder chooses, Vercel's existing
   cookieless pageviews. No new tracking, no RUM, no Speed Insights.

---

## 8. Accessible form controls and error handling

**Macros** (Claude), all rendering native elements:

- `step` (fieldset + numbered legend);
- `field`: text, number, select, date;
- `moneyField`: amount + visible currency select (W04 2.4), `inputmode="decimal"`;
- `radioCards`;
- `checkboxList`;
- `repeatableRows`: stable ids, add focuses the new row, contextual remove
  labels, confirmation when references exist, no drag;
- `moreOptions` (native `<details>`);
- `actionBar`;
- `errorSummary`;
- `resultPanel`: H2 `tabindex="-1"`, status live region, stale banner, result
  nav ("↑ Edit your entries", "Breakdown", "Print or download");
- `confirmDialog` (native `<dialog>`).

**Conventions:**

- **Field ids:** a core error `path` maps to `f-<path>`, with `.`, `[` and `]`
  replaced by `-` (`tasks[2].title` → `f-tasks-2-title`). One function in
  `ui/errors.js`. Every input id rendered by a tool must be reachable from a
  path the core can emit; per-tool tests check this.
- **Validation:**
  1. Cheap client checks first (required, format), so several problems
     surface together.
  2. Then the core, which returns the first error.
  3. The summary lists each issue as a link to its field.
  4. Inline message under each field, `aria-invalid`, `aria-describedby`.
  5. Focus moves to the summary.
  6. Entries are never cleared.
- **Messages:** `messages.js` per tool maps `code` (plus an optional path
  pattern) to approved copy. It falls back to the core's message. A test
  requires copy for every code the core declares (contract request C-2).
- **State machine** (`ui/controller.js`):
  `empty → editing → result ⇄ stale`.
  - Exports (print, CSV, copy) are enabled only in `result`.
  - Edits to fields marked `data-affects-result` move to `stale`.
  - Status-only changes (checklist ticks, tracker paid marks, display
    filters) update the current result in place (B2 B, B1 B).
- **Announcements:** one polite announcement per action ("Result ready: …"),
  never per keystroke. Copy and export outcomes are announced; status
  messages never steal focus.
- **Unsaved work (A10):** `beforeunload` is armed only after substantive
  input or a result, and disarmed after Start over.
- **No-JS:** the workspace is `hidden` in the static HTML and revealed by JS;
  the noscript notice and static education remain. A test checks this.
- **Text safety:** user text is rendered with `textContent` only.
  `innerHTML`, `outerHTML`, `insertAdjacentHTML` and `document.write` are
  banned in `ui/`, `adapters/` and `tools/` (static test). Literal HTML-like
  labels are a fixture (B2 X01).

---

## 9. Financial and household calculation adapters

The adapter is the only layer that touches both the DOM model and a core.

```
read form → plain input record (money as decimal strings, explicit today, stable id + creationIndex)
          → core call → envelope
             ok:false → errors.show(map(path → field), messages)
             ok:true  → resultModel (display strings) + printModel (semantic snapshot) + csvRows (typed)
```

**Shared infrastructure** (Claude, `src/js/adapters/` + `ui/`):

- `runCore(fn, input)`: version check (`financial-core/1`, `household-core/1`,
  `batch2-foundations/1`); turns unexpected exceptions into a generic "Something
  went wrong" message with entries kept, never a partial result.
- `formatMoney(minor, currency)`: always through the financial core; plus
  `csvAmount` (ungrouped, ISO code in its own column).
- `identity.js`: stable ids and `creationIndex`, delegated to the household
  core's `createIdentityState`/`allocateIdentity`.
- `today.js`: the local calendar date as `YYYY-MM-DD`, with no UTC shift.
  Passed explicitly to cores.
- **Currency:**
  - the default comes from the page language, then `navigator.language`
    (`en-US` → USD), never IP;
  - the list comes from the core (contract request C-1);
  - changing currency asks for confirmation, then clears money and tracker
    marks but keeps structure.
- `batch2.js`: builds the Batch 2 factory once per page from the two core
  namespaces (`createBatch2Foundations({ financial, household })`).

**Financial tool adapters** (Claude; one folder each):

| Tool | Core calls | Adapter-owned behaviour |
| --- | --- | --- |
| Rent split | `splitRent` | Method switching keeps inputs and invalidates the result; raw incomes are excluded from print and CSV by default |
| Split bills by income | `compareBills` | Income percentages off by default in print and CSV (W04-P03 §4.2) |
| Shared expense splitter | `settleExpenses` | Two CSVs (balances, transfers); ledger threshold and "summary only" option in the print model |
| Household bills calculator | `calculateAnnualisedBills` | Estimate caveat and factors in result, print and CSV |
| Grocery budget | `calculateGroceryBudget` | Period and mode change confirmations; utilisation bar capped visually with the full value in text |
| Monthly bill tracker | `generateBillOccurrences` (selected month + look-ahead months) | **In-memory** paid-mark map keyed by `billId@date` + amount + currency; reconciliation after valid regeneration; next-upcoming; agenda and calendar views. Pure reconcile/next functions requested from Codex (C-4) so the B05/B06 fixtures are core-tested |

**Household tool adapters** (Codex; one folder each): checklist, cleaning
schedule, chore chart, mental load (stage map), shopping list (quantity and
category semantics), first apartment (status, priority, profile). They are
built on the same `ui/` modules and adapter base, with no private copies of
shared behaviour.

---

## 10. Printable and ink-saving adapters

### 10.1 Pipeline

```
valid result ──▶ printModel (tool-owned, semantic: ids, order, labels, figures as display strings, status words)
              ──▶ shared print renderer (ui/print.js): clones <template> primitives, fills with textContent
              ──▶ [data-print-root] (hidden on screen)  +  css/print.css (+ optional tools/<slug>/tool-print.css)
```

- The print root is (re)built on the **Print** button and on `beforeprint`,
  so Ctrl+P also prints the current result.
- If the result is stale or absent, the print root contains only a short
  notice ("This result is out of date. Recalculate before printing.").
  Browsers cannot block Ctrl+P, so the stale state still never prints old
  figures.
- The exception is the shopping list's **blank template**, which prints
  without a result (B2 C5).

### 10.2 Shared print primitives (Claude)

From W04 §3 and W04-P03 §2, common to both directions:

- brand bar; title block (with optional household name); section head with
  icon tile;
- summary card; person cards (member colours + names);
- `table.t` (repeating `thead`, total printed once, rows unbroken);
- note; endnote ("Entries were processed in your browser.");
- tick box and write-in lines;
- **month grid**, used by both the bill tracker (Claude) and the cleaning
  overview (Codex);
- continuation running title; the 8-hue palette with strong/mid/line/tint
  roles.

### 10.3 Modes and options

- Ink-saving is a radio pair beside Print. It sets `data-mode="ink"` on
  `<html>`, held in memory only.
  - In ink mode: no fills, neutral hues, greyscale logo (a real greyscale
    asset, P03 §7.6), patterns instead of colour.
  - Colour mode uses `print-color-adjust: exact`. Both modes stay meaningful
    with background graphics off.
- Per-tool options are print-model inputs, not CSS tricks:
  - bills: income percentages (off);
  - settlement: summary only;
  - cleaning: overview, detailed or both;
  - mental load: generic labels or entered names (generic by default);
  - shopping and first apartment: current ticks or statuses vs unmarked;
  - shopping: blank template.

### 10.4 Page furniture

- Paper is never forced (A4 or Letter).
- Portrait or landscape through named pages (chore chart, and the cleaning
  schedule if approved).
- Footer via `@page` margin boxes: clean tool URL, "Made with Equalize's free
  <tool>", "Page X of Y".
  - Custom properties don't reach margin boxes, so each tool page gets a tiny
    inline `@page` style generated at build time from front matter (static,
    no user data; `style-src` already allows it).
  - Because Firefox and Safari support is unverified, the in-flow endnote
    always carries the URL as well.
- Footer logo: a correctly sized asset, not the prototype's SVG wrapper.

### 10.5 What never prints

Header, nav, form controls, app bridge, app section, store badges, prices,
trial or subscription text, query strings, remote images. Tests enforce this
(§14).

### 10.6 Dependency on founder approval

| Built in P1 regardless | Waits for W04-P03 approval |
| --- | --- |
| Pipeline, print root, modes, primitives, palette tokens, footer, continuation, tests on the fixture tool | Final values that differ between the approved §3 and the P03 proposal (margins, palette roles, hues 7–8); Direction A or B (chore chart, **checklist**); cleaning as two landscape printouts; settlement thresholds |

The checklist ships in wave 1, so **its direction must be approved before
wave 1's print work**.

---

## 11. Safe CSV exports

`ui/csv.js` (Claude) is the only CSV writer. Each tool supplies a typed column
spec, not strings:

```js
export const columns = [
  { key: 'member', type: 'text' }, { key: 'method', type: 'enum' },
  { key: 'contribution', type: 'decimal' }, { key: 'currency', type: 'currency' },
];
```

| Rule | Implementation |
| --- | --- |
| Formula injection | **Text** cells whose first character is `=`, `+`, `-`, `@`, tab or CR (and the full-width `＝ ＋ － ＠`) get a leading `'`. **Decimal, integer and date** cells are validated (`^-?\d+(\.\d+)?$`, `^\d{4}-\d{2}-\d{2}$`) and emitted raw, so negative differences stay numbers. Enum and currency values come from fixed lists. |
| Quoting | RFC 4180: quote cells containing `,`, `"`, CR or LF; double embedded quotes; CRLF line ends |
| Encoding | UTF-8. A byte-order mark is decision P1 (recommended, so Excel shows `£` and accents correctly). |
| Amounts | Ungrouped, full precision for the currency (JPY 0, KWD 3), ISO code column |
| Dates | ISO `YYYY-MM-DD` |
| Filenames | Generic, from front matter (`rent-split.csv`). Never household data. |
| Columns | Exactly the approved columns per spec (B1 "Print/export"; B2 C1–C6), not application state |
| Delivery | `Blob` + `a[download]`, object URL revoked afterwards. On failure a read-only text area shows the CSV for manual copy (W06-P01 F12). |
| Stale | Disabled unless the result is current |
| Special cases | Settlement: two files (balances, transfers). Bill tracker, valid empty month: header + one explanatory row, as the spec requires. Shopping blank template: no CSV. |

Tests: malicious-label fixtures for every leading character, Unicode and
emoji labels, JPY and KWD precision, and the column order per tool.

---

## 12. Mobile responsiveness

- Breakpoints: 480 / 768 / 1024 (existing), 640 for table-to-card switches
  only, 1100 for the guide rail (P4).
- Containers: page 1160, tool 880, prose 720 (W04 10.4).
- **Below 640 px:**
  - member, bill, expense and task rows become labelled cards;
  - result tables become stacked definition cards in the same DOM order;
  - primary buttons are full width and 48 px tall;
  - the amount and currency share one row, with the period below.
- No sticky bars (WCAG 2.4.11). After an action, focus moves to the result
  heading or error summary.
- **Wide content:**
  - the chore grid and bill calendar scroll inside a labelled, focusable
    region;
  - the agenda list is always present and is the primary mobile view.
- Targets ≥44×44 px for primary controls; nothing under 24×24 px.
- **Playwright matrix:**
  - widths 320, 375, 768, 1024 and 1280;
  - `html { font-size: 200% }`;
  - WCAG 1.4.12 text-spacing overrides;
  - 1280 px at 400% zoom (equivalent to 320 px).
  - Assert no page-level horizontal overflow and no clipped focus.

---

## 13. Performance budgets

Enforced by a Node test over `_site/` (gzip sizes measured with built-in
`zlib`; the module graph is read by following static `import` statements from
each tool's entry). A budget breach fails `npm test`.

| Asset | Budget (gzip) | Note |
| --- | --- | --- |
| Tool page HTML | ≤ 35 KB | Education content is inline and static |
| `tokens.css` + `content.css` | ≤ 18 KB | Render-blocking; shared and cacheable |
| `print.css` + tool print CSS | ≤ 14 KB | `media="print"`: not render-blocking |
| Tool JS excluding cores (`ui/`, adapters, `tool.js`, messages) | ≤ 40 KB | W04 §12 |
| Tool JS including core modules imported | ≤ 70 KB | Needs split entry points (C-3): money-only pages must not load catalogues |
| Third-party origins | 0 new | Only the existing Google Fonts and Vercel analytics |
| Images on tool pages | 0 required | Icons are inline SVG |

- **Loading:**
  - one `<script type="module">` (deferred by default);
  - `<link rel="modulepreload">` for the core graph to avoid import
    waterfalls;
  - fonts drop weight 300 on new pages.
- **Lab targets** (Playwright, mobile emulation with CPU throttling via CDP):
  - CLS < 0.1;
  - LCP < 2.5 s;
  - a calculation for the spec's largest fixture (for example 100 bills, 200
    expenses, 12 chores × 4 weeks) completes in < 100 ms;
  - these are smoke checks, not field data.
- **Field data:** none is collected (no new tracking).

---

## 14. Testing

### 14.1 Node (fast; `npm test`, no browser)

All existing tests stay. The parity test is relaxed, not removed (§16 step 1).
New tests:

- content schema and validator, including unique intent and metadata lengths;
- the no-pagination guard;
- release gating: a production build contains no `preview` or `draft` page,
  and a Preview-mode build marks them noindex and leaves them out of hubs and
  the sitemap;
- canonical = `og:url` = sitemap `loc` = breadcrumb item;
- JSON-LD: parse, allowlist and agreement with visible content;
- internal links resolve, and descriptive link text;
- related-links rules, and hub categories hidden when empty;
- required regions and their order on tool pages (`data-region`);
- workspace `hidden` in static HTML;
- **CSP:**
  - no inline scripts or handlers on new pages (except JSON-LD);
  - `vercel.json` headers unchanged;
- **Privacy static scan of `ui/`, `adapters/`, `tools/` and `core/`:**
  - no `localStorage`, `sessionStorage`, `indexedDB`, `document.cookie`,
    `fetch`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `EventSource` or
    `navigator.clipboard.read*`;
  - `clipboard.writeText` only in `ui/copy.js`;
  - no `innerHTML`-family APIs;
- `tool-events.js` has `ENABLED = false`, makes no network calls, and its
  enums contain only the registered ids;
- the store-placement allowlist in `analytics.js` is unchanged;
- class-collision check against `styles.css`;
- performance budgets (§13);
- CSV writer unit tests (§11);
- lockfile guard (existing).

### 14.2 Playwright + axe-core (`npm run test:e2e`)

Dev dependencies under A11: `@playwright/test` and `@axe-core/playwright`,
pinned exactly. After install, run `npm prune`; the W03 lockfile guard must
still pass. Browsers are installed locally with `npx playwright install` and
are never committed.

| Suite | Checks |
| --- | --- |
| axe | Every new page, in empty, error, result and stale states, at 320 and 1280 px; WCAG 2.2 AA tags; zero violations |
| Keyboard | Full flows without a mouse: add/remove rows (focus lands correctly), error summary links move focus to fields, result heading receives focus, dialog traps and returns focus, Escape behaviour |
| Contrast states | Every button variant (`a` and `button`) in default, hover, focus-visible, active and disabled states ≥ 4.5:1 (W04 2.2) |
| Reflow | §12 matrix; no horizontal overflow; focus not obscured |
| No-JS | `javaScriptEnabled: false`: H1, method, example and FAQs visible; no visible form controls |
| Privacy (runtime) | Record every request during a full tool session: none after page load except existing analytics, and none containing entered values. Storage, cookies and IndexedDB unchanged. `location.href` and `document.title` unchanged after calculating. |
| Export | CSV download content and filename; copy fallback path; exports disabled when stale |
| Print | `page.pdf()` in A4 and Letter, colour and ink modes, and with `print-color-adjust: economy` forced. Page-count ceilings counted from the PDF, footer URL present, no promotional text or badge in print media, minimum text size via computed styles in print emulation. |
| Browsers | Chromium, Firefox, WebKit for functional and axe suites; PDF in Chromium only (manual Firefox and Safari print check each wave) |

### 14.3 Ownership of tests

- Framework suites: Claude.
- `tests/e2e/tools/<slug>.spec.js`: the tool's owner.
- Core tests: Codex.

Both agents run `npm test` and `npm run test:e2e` before every checkpoint.
There is no CI today (decision P6).

### 14.4 Preview checks added by Phase 1

`scripts/make-preview-check.cjs` gains new rows (still same-origin `GET`s):

- `.mjs` and `.js` modules are served with a JavaScript MIME type;
- fixture and gallery pages are absent;
- the 36 W02 files are still byte-identical;
- headers are unchanged;
- (from P2) tool pages carry `noindex` while in `preview`.

---

## 15. Privacy, security and analytics preservation

Unchanged, and kept that way by tests:

- CSP and all security headers;
- `analytics.js` and its `hero/final/campaign` allowlist;
- `/join/`, `/challenge/`, `/v/`;
- the `.well-known` files;
- `store-links.js`;
- legal text;
- the privacy opt-out inline script (its hash is in the CSP);
- the pricing data and gate;
- `robots.txt`.

New pages:

- **No new tracking.**
  - `data-placement="tool-bridge"` and `"tool-end"` stay outside the
    allowlist.
  - `tool-events.js` is a disabled interface. Enabling it needs founder
    approval and a Privacy Policy update first.
- **Memory-only.**
  - No storage, no network calls carrying entries, no household data in URLs,
    titles, metadata, JSON-LD, filenames or errors.
  - The approved privacy notice appears in every workspace.
  - Refresh and close warnings follow A10.
- **Store badges on tool pages** open in a new tab with `rel="noopener"` and
  visually hidden "(opens in a new tab)" text (A9). The hub and homepage keep
  same-tab links.
- **XSS:** `textContent` only; JSON-LD escaping (§6); no user input in
  attributes except form `value`.
- **Supply chain:**
  - only the A11 dev dependencies, pinned, with lockfile and prune;
  - nothing new is shipped to browsers except our own files and Codex's
    cores.

---

## 16. Phase 1 work breakdown

Branch `w05/framework` (Claude) from the approved base. Local commits; a
checkpoint after each group.

| # | Step | Deliverable | Changes the 36 files? |
| --- | --- | --- | --- |
| 1 | **Tests first** | Parity relaxed to "36 files byte-identical; new files only under `/tools/`, `/css/`, `/js/`; `/dev/` absent from production builds" (W04 §6). Content-schema, CSP, privacy-scan, JSON-LD, budget and link test scaffolds. Playwright + axe installed (`npm prune`; lockfile guard green). | No |
| 2 | **Skeleton + core location** | Directory tree (§3), passthrough globs, `build.js`, `categories.js`, `contentSchema.js`, validator, empty layouts. **Framework SHA F1 → Codex starts the core move** (contract §5). | No |
| 3 | **Tokens and content CSS** | `tokens.css` (existing, ★ tokens, category accents, 8-hue palette), `content.css` for the W04 §5 component list; `:where()` link resets only | No |
| 4 | **Layouts and partials** | `base`, `hub`, `tool` (regions A–J), header-content with "Get the app", footer-content from released categories, app section, privacy and noscript notices | No |
| 5 | **Form and result components + `ui/` modules** | §8 macros; controller and state machine; errors; announce; repeatable rows; confirm; unsaved guard; money field; identity; today; dom; tool-events (disabled) | No |
| 6 | **Adapters + exports** | Adapter base, `runCore`, money formatting, Batch 2 factory; `csv.js`, `copy.js`. Integrates Codex's moved cores (merge of Codex's branch at the checkpoint). | No |
| 7 | **Print layer** | `print.css` port of the approved print system (P03 values if approved), primitives, print renderer, ink mode, footer generation | No |
| 8 | **Discovery + SEO** | Collections, related logic, breadcrumbs, canonical, `jsonLd`, sitemap extension (inactive until release), hub layout on fixtures | No |
| 9 | **Template, gallery, fixture tool** | `src/tools/_template/`; dev-only gallery; fixture tool (allocation via the financial core) exercising every state, CSV, copy and print | No |
| 10 | **Verification** | `npm test` and `npm run test:e2e` green; manual keyboard and screen-reader pass (NVDA + VoiceOver iOS) on the gallery and fixture; Firefox and Safari print check; Preview check extended (§14.4) | No |

**Exit criteria:**

- all tests green; the 36 files byte-identical;
- gallery and fixture reviewed by the founder locally (`npm run preview`
  with `EQUALIZE_DEV=1`);
- Preview of the framework branch passes the extended check, with no CSP
  violations and correct `.mjs` MIME;
- the contract's interface list (C-1 … C-6) is agreed and implemented or
  scheduled.

**Scaling to 20–30 tools** is built in:

- per-tool folders with no central list;
- the intent registry;
- per-page budgets;
- hub search at ≥12;
- category pages only when justified;
- test runtime grows linearly (one Playwright spec per tool, run in parallel
  workers).

---

## 17. Decisions requested

| # | Decision | Recommendation |
| --- | --- | --- |
| P1 | CSV files start with a UTF-8 byte-order mark | **Yes.** Excel otherwise misreads `£` and accented names. The spec's "UTF-8" still holds. |
| P2 | Tool pages in `preview` state are built only on protected Vercel Previews (noindex), never in production | **Yes.** Real review on Vercel without public exposure. |
| P3 | Production releases happen by merging to `main`, **never** by promoting a Preview deployment | **Yes.** W02's 17 Dec launch was a promotion. If a promotion reuses the Preview build output, `preview`-state pages could reach production. Merging to `main` builds in production mode. |
| P4 | Competitor comparison pages (Equalize vs a named app) | **Not now.** Only with sourced, dated facts, legal review and founder approval. Neutral method comparisons (equal vs income-based) are fine as guides. |
| P5 | First public release (P3 integration) after wave 2, with four tools in two categories | **Yes.** Matches the W04 homepage band of four tools. Waves 3–6 then release individually. |
| P6 | GitHub Actions CI (Node + Playwright, no secrets) | **Later, optional.** Until then both agents run both suites locally before each checkpoint. |

---

## 18. Risks

| Risk | Mitigation |
| --- | --- |
| Print approval slips | Print infrastructure is direction-independent (§10.6); only wave 1's checklist print waits |
| Codex's recommendation differs from this plan | Reconciliation table in the contract §9. Ownership is path-based, so most differences are local. |
| Batch 2 money pages load catalogue bytes | Split entry points (C-3) plus a budget test |
| Playwright install affects the Vercel build | Dev-only and pinned; check the Vercel build log for browser downloads and build time on the first framework Preview. If browsers download, stop and resolve in repository config (no Vercel setting changes). |
| `.mjs` MIME under `nosniff` | Verified on the first Preview; rename on the move if needed |
| Thin or duplicate SEO pages as volume grows | Unique-intent test, no-pagination guard, substance requirements, category-page threshold |
| Drafts leak to production | P2 + P3 decisions; production-mode test; Preview-only flag uses Vercel's built-in `VERCEL_ENV` (no settings change) |
| Shared-file conflicts | Path ownership (contract §3), passthrough globs, generated discovery |
