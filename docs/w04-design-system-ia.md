# W04 — Website design system and information architecture (proposal)

> **Founder review outcome (W04 refinements):** the calm-utility direction is
> approved with refinements. Approved decisions, refinements, the print design
> system and the handover for the implementation session are recorded in
> [`docs/w04-founder-decisions.md`](w04-founder-decisions.md). Where that
> document and this proposal differ, **the founder decisions document wins**.
> Category names in this document were updated to the approved "Shopping &
> groceries" and "Household organisation".

Status: **design proposal, reviewed by the founder.** Branch `w04/design-proposal`,
based on W03 `b3e2f2b`. Contains this document and a non-served visual
prototype only. Nothing under `src/` changed, the W03 parity gate still passes,
and nothing has been pushed, merged or deployed.

Visual review board: `prototypes/w04-design/index.html` (open it directly in a
browser; it uses the real brand assets from `src/images/`).

Sources read: `docs/w02-production-baseline.md`, `docs/w03-eleventy-parity.md`,
`docs/w06-p01-batch1-approved.md` and `docs/w06-p02-household-core-review.md`
(both on `w06/household-core`), the household-core README, and the current
`src/` (templates, `styles.css`, `script.js`, `analytics.js`, `v/campaign.js`,
`vercel.json`).

---

## 0. Recommendation in one page

**Direction: "calm utility". Evolve the brand; don't redesign it.** Keep Inter,
the Equalize greens, slate text, rounded cards and the pill eyebrow. Add a
quieter second register for tools and guides: white work surfaces, firm form
boundaries, tabular figures, few shadows and no phone mock-ups. The homepage
stays app-first. Free tools become a second way in to the site. The app is
offered once a tool has done its job, never before.

The six biggest calls:

1. **Information architecture with four areas:** the app (homepage), Free tools
   (`/tools/`), Guides (`/guides/`) and Pricing (homepage anchor). Legal pages
   and contact stay in the footer.
2. **One tools hub page** grouped by household job (Money & bills, Chores &
   cleaning, Shopping & groceries, Household organisation). There are no category
   URLs and no audience or country landing pages at launch.
3. **One tool layout and one guide layout**, built from about 30 shared
   components (Nunjucks macros plus small ES modules). Each tool is one
   self-contained folder. The hub, sitemap and related links come from
   Eleventy collections, so parallel tool work never edits a central list.
4. **The app is offered in exactly three places on a tool page:** a quiet
   header button, a contextual "bridge" card that appears only after a result,
   and an app section at the end. No pop-ups, gating or pre-result prompts, and
   nothing in print.
5. **Accessibility and SEO requirements become testable checklists**
   (sections 11–12), and most items are enforced by build tests.
6. **Phased delivery:** foundation first, with no change to existing pages.
   Then the hub and the first two tools, reviewed on a Preview. Then navigation
   and the homepage band, which deliberately retires the parity gate.

Founder decisions requested are collected in **section 15**.

---

## 1. Constraints this design must honour

| Source | Constraint |
| --- | --- |
| Brief | Keep the brand identity. Polished, trustworthy, useful rather than promotional. The homepage must still communicate the app's benefits clearly. Prioritise reusable components. No redesign, merge or deploy without approval. Don't duplicate Codex's tool cores. |
| W06-P01 | Page order: breadcrumb/H1/explanation → free/no-account statement → inputs and an explicit action → result/method → print/export → examples/FAQs/links → **secondary** Equalize invitation. Simple first journey, advanced settings disclosed progressively. |
| W06-P01 | Tools are free, ungated and memory-only. No storage, URLs or analytics carrying household data. No promotion in print. Never present non-working controls when JavaScript is off. |
| W06-P01 | No near-duplicate adult/couple/roommate or UK/US pages at launch. Tool metadata must not require concurrent hand edits to central lists. |
| W06-P01 | WCAG 2.2 AA, no page-level horizontal scroll at 320 px, 200% text and 400% zoom, 44×44 px primary targets, no drag-only actions, semantic tables, never canvas-only results. |
| W06-P01 | No unverified app claims: no import, sync or recurring-rotation promises. |
| Founder amendment | **No new analytics events** until separately approved. |
| W02 | Pricing is data-driven, with `data-price` hooks and a release gate. The accessible text green is `--green-strong`. CSP is `script-src 'self'` plus one hash; do not weaken it. |
| W03 | Parity gate pins 36 byte-identical files. The first intentional content change must re-baseline or retire it in the same reviewed change. |
| W06-P02 | Household core returns `{ok:true,value,warnings}` or `{ok:false,errors:[{code,path,message}]}`. The UI adapter maps codes and paths to accessible errors and owns rendering, the stale state, CSV safety and printing. |

---

## 2. Brand audit: keep, refine, fix

**Keep (the identity):**

- Inter, with heavy display weights and tight negative tracking on headings.
- Brand green `#52B788` for decoration and icons; `--green-strong #307354` for
  text and filled buttons; `--green-deeper #2D6A4F` for hover; mint
  `#D8F3DC` for tints.
- Slate text `#1F2937` and the cool page background `#F8FAFC`.
- Generous radii (12/18/28 px), soft shadows and the pill eyebrow.
- The homepage's photographic phone mock-ups, the dark screenshot band and the
  green gradient final CTA.
- Tone: warm, plain, "fairer shared homes". Never preachy about fairness.

**Refine for content pages:**

- Paragraphs default to muted grey (`p { color: #6B7280 }`). That suits short
  marketing copy but tires the eye in long guides. Add `--text-body #374151`
  (10.3:1) for prose.
- Phone mock-ups, heavy shadows and scroll-in animations belong to marketing.
  Tools and guides use flat white cards with a 1 px border and at most
  `--shadow-sm`. **No `animate-on-scroll` on tool or guide pages**, because it
  hides content until JavaScript runs.
- Add tabular figures (`font-variant-numeric: tabular-nums`) wherever money,
  dates or counts are compared.

**Fix (found during the audit):**

- **Form-control boundaries fail WCAG 1.4.11.** `--border #E5E7EB` on white is
  1.24:1 and needs 3:1. Add `--border-strong #8A94A3` (3.07:1) for inputs,
  selects, checkboxes and radio cards. `--border` stays for dividers and card
  outlines, where the 3:1 requirement doesn't apply.
- The Google Fonts request loads weight 300, which nothing uses. Drop it from
  the request (minor, saves bytes).
- Legal pages have no working mobile menu (the hamburger is a plain link home).
  The new shared header partial fixes this for all pages in Phase 3.

---

## 3. Information architecture

### 3.1 Site map

```
/                                   Home: the app (unchanged role)
├── /#features /#pricing /#faq      homepage anchors (kept)
├── /tools/                         Free tools hub
│   ├── /tools/rent-split-calculator/
│   ├── /tools/split-bills-by-income/            (approved URL)
│   ├── /tools/shared-expense-splitter/          (approved URL)
│   ├── /tools/household-chores-checklist/
│   ├── /tools/cleaning-schedule-generator/
│   ├── /tools/chore-chart-generator/
│   └── /tools/<future-slug>/       ~22 further tools (3.4)
├── /guides/                        Guides hub
│   └── /guides/<slug>/             educational articles
├── /privacy.html /terms.html /account-deletion.html
│   /equalize-insights.html /trust.html          (unchanged)
└── /join/* /challenge/* /v/*       (unchanged, noindex, untouched)
```

### 3.2 URL rules

- Tools: `/tools/<intent-slug>/`, flat, trailing slash, lowercase, hyphens.
  The slug is the primary search intent, not a brand name. Never nest under a
  category, so a tool can move category without a redirect.
- Guides: `/guides/<slug>/`, flat, same rules.
- Existing `.html` URLs stay as they are; changing them gains nothing.
- **Trailing slash:** add explicit `vercel.json` redirects
  `/tools/:slug` → `/tools/:slug/` and `/guides/:slug` → `/guides/:slug/`.
  Do **not** turn on the global `trailingSlash` setting, because it would also
  affect the `/join`, `/challenge` and `/v` rewrites. This must be verified on a
  Preview.
- Results are never addressable. No query or fragment carries household data
  (W06-P01).

### 3.3 Taxonomy: four household jobs

Categories follow the job the visitor is doing, and each maps to an existing
app feature. That mapping is what makes the app invitation feel relevant
(section 9).

| Category | Visitor's job | App feature it bridges to (verified homepage claims only) |
| --- | --- | --- |
| **Money & bills** | "Split this fairly / who owes whom?" | Expense splitting (equal, percentage, custom); running balance; settle up |
| **Chores & cleaning** | "What needs doing, when, by whom?" | Assign chores and track completion |
| **Shopping & groceries** | "What are we eating and buying?" | One shared shopping list |
| **Household organisation** | "We're setting up or changing a shared home" | Create a household and invite your people; monthly insights |

### 3.4 Tool inventory (planning view)

The six approved Batch 1 tools plus **candidate** ideas to show that the IA
holds 25–30 tools. Candidates are **not approved**. Each needs its own W06-style
specification and a check that its what/when/who intent is distinct. No search
volumes are claimed for candidates.

| Category | Tool | Status | Intent kept distinct by |
| --- | --- | --- | --- |
| Money & bills | Rent split calculator | Approved (B1) | allocating rent by method |
| | Income-based bill splitter | Approved (B1) | equal vs proportional comparison |
| | Shared expense splitter | Approved (B1) | settling costs already paid |
| | Move-in/move-out bill pro-rata | Candidate | part-period days |
| | Household budget planner | Candidate | planning, not splitting |
| | Joint account contribution calculator | Candidate | recurring pot top-ups |
| | Deposit split calculator | Candidate | one-off deposit shares |
| | Shared subscriptions list | Candidate | inventory of recurring costs |
| | Grocery budget per person | Candidate | food spend planning |
| Chores & cleaning | Household chores checklist | Approved (B1) | **what** needs doing |
| | Cleaning schedule generator | Approved (B1) | **when** (room recurrence) |
| | Chore chart generator | Approved (B1) | **who** (ownership/rotation) |
| | Deep-clean checklist | Candidate | occasional, seasonal tasks |
| | Move-out cleaning checklist | Candidate | end-of-tenancy scope |
| | Laundry rota | Candidate | merge into chore chart unless clearly distinct |
| | Household meeting agenda | Candidate | coordination ritual |
| Shopping & groceries | Meal planner | Candidate | weekly meals |
| | Shopping list builder | Candidate | printable list from meals/staples |
| | Pantry staples checklist | Candidate | stock inventory |
| | Shared food cost splitter | Candidate | merge into expense splitter unless distinct |
| Household organisation | Moving-in checklist | Candidate | set-up tasks |
| | Utilities set-up checklist | Candidate | accounts to open/transfer |
| | Housemate agreement template | Candidate | written house rules |
| | Couples' money conversation planner | Candidate | structured discussion |
| | Moving-out checklist | Candidate | leaving tasks |
| | Household responsibilities audit | Candidate | visibility of planning work, distinct from the checklist |

That is 26 rows; two are flagged as likely merges. The IA does not depend on
the exact list.

### 3.5 Guides (educational resources)

Guides answer the "how should we think about this?" questions around each tool.
Every guide links to at least one tool, and every tool links to its one or two
guides. Suggested first set, paired with Batch 1:

- How to split rent: equal, by income or by room size (rent tool)
- Equal or proportional bills? A neutral comparison (income tool)
- Settling up shared expenses without awkwardness (settlement tool)
- Making a household chores list that covers the invisible work (checklist)
- Building a cleaning routine you'll actually keep (cleaning)
- Rotating chores: fixed owners, rotation and exceptions (chore chart)

### 3.6 SEO landing pages: policy

- **At launch,** the landing pages *are* the tool pages, plus pillar guides.
  Each targets one distinct intent. The hub's category sections serve broad
  queries.
- **No** audience variants (for couples, roommates, families) and **no** UK/US
  variants at launch (W06-P01). Audience language belongs inside pages, as
  examples and FAQs.
- **Category pages** (for example `/tools/money/`) only when a category has six
  or more released tools *and* unique introductory content. Otherwise they are
  thin duplicates of the hub.
- Re-evaluate audience pages only with Search Console evidence and a content
  plan that makes each one substantively different.

### 3.7 Internal linking model (hub and spoke)

```
Homepage ──"Free tools" band──▶ /tools/ hub ──▶ tool page ◀──▶ its guide(s)
   ▲                               ▲              │  ▲
   └──── app section / header ─────┴── related tools (2–3, same or adjacent job)
```

Rules (testable): every tool links to the hub, two or three related tools and
at least one guide once guides exist. Every guide links to at least one tool
and the guides hub. Breadcrumbs on every non-home page. The footer lists
categories, not every tool.

---

## 4. Navigation

### 4.1 Header (all pages, one shared partial)

```
Desktop ≥ 1024:  [logo] Equalize   Features  Free tools  Guides  Pricing  FAQ        [ CTA ]
Tablet 769–1023: [logo] Equalize   Free tools  Guides  Pricing                        [ CTA ]
Mobile ≤ 768:    [logo] Equalize                                              [ Menu ☰ ]
```

- Five items. "How it works" moves to the homepage body and the footer; it is
  the weakest item and the bar needs room for Free tools and Guides.
- **No mega menu at launch.** With 25–30 tools the hub page does the job
  better, and a mega menu adds JavaScript, focus management and accessibility
  risk. Reconsider once there is real usage data.
- Current section indicated with `aria-current="page"` plus a visible
  underline, not colour alone.
- **CTA label by page type:**
  - Homepage, pricing and campaign pages: "Start free trial" (unchanged).
  - Tools and guides: **"Get the app"**. It's quieter and accurate, and it
    doesn't put a trial in front of someone who came for a calculator.
- **CTA target on tool pages:** an in-page link to the page's own
  `#get-equalize` app section, **not** `/#download`. Leaving the page would
  silently destroy memory-only work.

### 4.2 Mobile menu

Reuse the W02 accessible menu: a `<button>` that is `hidden` until JavaScript
runs, `aria-expanded`, Escape to close, focus returns to the button, and it
closes when focus leaves. Apply it to every page, including legal pages, which
currently only have a "back to home" link. Items are full-width, 48 px tall, in
the same order as desktop, with the CTA last.

### 4.3 Footer

Five columns on desktop, two on tablet, one on mobile:

| Equalize (brand, tagline, email) | Free tools | Guides | Product | Legal |
| --- | --- | --- | --- | --- |
| | Money & bills · Chores & cleaning · Shopping & groceries · Household organisation · All tools | All guides · (up to 4 pillar guides) | Features · How it works · Pricing · FAQ | (unchanged 5 links) |

Category links point to hub anchors (`/tools/#money`). The footer is generated
from `_data/toolCategories.js`, so it never needs editing when a tool is added.

### 4.4 Breadcrumbs

`Home › Free tools › Rent split calculator` and `Home › Guides › <title>`.
Use a `<nav aria-label="Breadcrumb">` with an ordered list and
`aria-current="page"` on the last item, plus matching `BreadcrumbList` JSON-LD.
On mobile the full trail wraps; it is never truncated.

---

## 5. Homepage evolution

The homepage remains the app's sales page. Changes are additive and small.

| # | Current section | Proposal |
| --- | --- | --- |
| 1 | Hero | **Keep** message, badges and trial copy. Optional: one quiet text link under the hero note, "Not ready for an app? Try our free household tools →" (decision D4). |
| 2 | Problem | Keep. |
| 3 | How it works | Keep. |
| 4 | Pricing | Keep content, data hooks and release gate. Optional: move it after Features/Screenshots so benefits come before price (D3). |
| 5 | Features | Keep. |
| 6 | Screenshots | Keep. |
| 7 | — | **New: "Free tools for shared homes" band.** |
| 8 | FAQ | Keep, plus one new question: "Are the free tools really free?" ("Yes. No account and no trial. Your entries stay in your browser.") |
| 9 | Final CTA | Keep. |

**The tools band** (white background, between Screenshots and FAQ):

- Eyebrow "Free tools". H2 "Useful on day one, even without the app." One
  sentence: "Calculators, checklists and schedules for shared homes. Free, no
  account, and your entries stay in your browser."
- Four featured tool cards, then a "See all free tools" button
  (`btn-outline`). Batch 1 covers only two categories, so the band starts with
  the four strongest Batch 1 tools and moves to one per category once all four
  categories have released tools.
- Cards are the shared `toolCard` component, so the band looks and behaves
  exactly like the hub.
- It costs no extra JavaScript and uses no analytics placement.

**Not changed:** the pricing template and `data-price` hooks, the transitional
notice, store badges and their `data-placement` values (hero/final), FAQ markup
or legal-text tests.

---

## 6. Tools hub (`/tools/`)

**Purpose:** let a visitor recognise their problem in seconds and land on the
right tool, and give search engines one crawlable, well-linked index.

**Layout (top to bottom):**

1. Breadcrumb, eyebrow "Free tools", H1 "Free tools for shared households", a
   lede and a **promise strip**: `Free` · `No account` · `Entries stay in your
   browser` · `Print or download results`.
2. **Jump links:** one chip per category that has released tools (plain anchor
   links, which work without JavaScript), each showing its tool count. They wrap
   on mobile; there is no horizontal scroll.
3. **Category sections,** only for categories with released tools (Batch 1
   launches with Money & bills and Chores & cleaning). Each has an H2, a
   one-sentence description and a grid of tool cards (3 columns desktop, 2
   tablet, 1 mobile).
4. **Guides strip:** three guide cards and a link to `/guides/`.
5. **App section** (the shared `appSection` component): what Equalize does
   day-to-day, with the store badges.

**Tool card anatomy:** category icon · **tool name** (an H3 holding the link;
the whole card is clickable through a stretched link, keeping one tab stop) ·
the question it answers ("How should we split the rent?") · meta tags
(`Calculator` · `Printable` · `CSV`). There's no "new" badge and no ratings.

**Unreleased tools are not listed.** "Coming soon" cards are thin content and
broken promises.

**Later (more than 20 tools):** a progressive-enhancement filter box. The full
list stays in the HTML, JavaScript only hides non-matches, and the result count
is announced politely.

---

## 7. Tool page template

The same shell for all three tool kinds: **calculator** (money), **generator**
(schedules and charts) and **builder** (checklists). Only the input and result
components differ.

### 7.1 Anatomy (W06-P01 order)

| Region | Content | Notes |
| --- | --- | --- |
| A. Breadcrumb | Home › Free tools › Tool | |
| B. Header | Category eyebrow, **H1 = primary intent**, one or two-sentence lede, promise strip | No CTA here except the header button |
| C. Workspace | `noscript` notice → privacy notice → **error summary slot** → numbered steps (each a `<fieldset>` with `<legend>`) → "More options" disclosure → action bar (**Calculate** / Generate / Build; Start over) | Card, white, max 880 px |
| D. Result | H2 "Your result" (focus target) → one-line status (polite live region) → summary tiles → table (desktop) / cards (mobile) → "How this was worked out" disclosure (method, assumptions, rounding) → warnings | Hidden until first result; marked stale on relevant edits |
| E. Export bar | Print / Save as PDF · Download CSV · Copy summary (financial) · Copy link to this tool · work-loss reminder | Disabled while stale (W06-P01 F5) |
| F. App bridge | One contextual card, shown **only after a result** | Never in print |
| G. Education | How it works, worked example, method notes, FAQs (native `<details>`) | Static HTML, indexable, works without JavaScript |
| H. Related | Two or three related tools, one or two guides | From front matter |
| I. App section | `#get-equalize`: benefits plus store badges | Target of the header "Get the app" |
| J. Footer | Shared | |

### 7.2 States

| State | What the visitor sees | Implementation |
| --- | --- | --- |
| No JavaScript | Education, FAQs and links. In place of the form: "This tool runs in your browser and needs JavaScript. The method and worked examples below explain how to do it by hand." | Workspace controls are rendered `hidden` and revealed by JavaScript, so no dead controls are shown (W06-P01 F13) |
| Empty | Simple defaults from the spec (for example two generic members) and advanced options closed | |
| Error | Focusable **error summary** at the top of the workspace listing every problem as a link to its field; inline messages under fields; entries kept | Core `{ok:false, errors:[{code,path}]}` → field id via `path`; message chosen by `code` from the tool's copy table |
| Result | Result region revealed; focus moves to its H2; brief live announcement ("Result ready: 3 contributions totalling £1,200.00") | Announce once per action, never per keystroke |
| Stale | Banner on the result: "Your entries have changed. Recalculate to update this result." Result dimmed but readable; export disabled | Any relevant input change flips the state |
| Export failure | Inline status: "Couldn't copy. Select the text below and copy it manually." Inputs and result kept | W06-P01 F12 |
| Leaving with work | Static reminder: "Download or print your result before closing this page." Optional browser leave warning when the draft has changes | D7 |

### 7.3 Desktop and mobile

- **Desktop (≥ 1024):** a single main column (workspace and result, max
  880 px). Paired short fields sit in a two-column grid. Results use semantic
  tables with repeated headings. Education uses the reading measure (720 px)
  with an "On this page" list.
- **Tablet:** the same layout, narrower.
- **Mobile (≤ 640):** one column. Member, room, bill and expense rows become
  labelled cards. Results become stacked "definition" cards (each value labelled
  in text, the same DOM order as the table rows). Action buttons are full width
  and 48 px tall.
- **No sticky action bars.** They obscure focused fields (WCAG 2.4.11) and the
  error summary. After calculating, focus moves to the result instead.
- 320 px width, 200% text and 400% zoom: no page-level horizontal scroll.
  Genuinely wide tables (the calendar) scroll inside a labelled, focusable
  region and always come with an equivalent list (W06-P01).

### 7.4 Adapter contract with the Codex household core (no duplicated logic)

The UI layer **imports** the core and never re-implements it.

| Core output | UI behaviour |
| --- | --- |
| `ok:true, value` | Render the result components from `value`. The core decides; the UI only formats. |
| `warnings[]` | A "Things to check" callout inside the result, in plain language keyed by warning code |
| `ok:false, errors[0]` | Error summary plus inline error. `path` maps to the field id convention `f-<path with . and [] replaced by ->` (for example `tasks[2].title` → `f-tasks-2-title`); `code` maps to tool copy, falling back to the core's generic message |
| `version` | Not shown. Optionally a CSV comment line once the export format is approved |

The core returns the first error only, so the summary lists one item per
attempt. That's acceptable for Batch 1; the UI also runs cheap client-side
"required/format" checks first, so most problems surface together.
Identities, current date, locale defaults and memory state stay caller-owned,
as the core README requires. Final module paths are decided in Phase 1
(section 14).

---

## 8. Guide (educational) page template

**Anatomy:** breadcrumb → category eyebrow → H1 → lede → meta line
("By the Equalize team · Last reviewed 20 December 2026 · 6 min read") →
**Key points** box (three to five bullets) → body → FAQs → sources → related
tools and guides → app section → footer.

- **Layout:** a 720 px reading column. On ≥ 1100 px, a sticky "On this page"
  list in a right-hand rail. On mobile it becomes a collapsed `<details>` under
  the lede.
- **Body components:** H2/H3 sections; callout (Tip / Note / Assumption, with
  an icon and a text label, never colour alone); worked example block (inputs,
  steps, result, in tabular figures); comparison table; formula block (written
  in words first, symbols second); **inline tool card** ("Try it with your
  numbers →"), at most twice per guide; figure with caption; native-details
  FAQ.
- **Guide types:** How-to · Comparison/explainer · Printable checklist ·
  Conversation guide. They share one layout and differ in components.
- **Editorial rules:**
  - Neutral: present methods, never "the fairest way".
  - No statistics without a cited source.
  - No invented quotes, testimonials or reviews.
  - Anything derived from app data follows the Equalize Insights Policy
    (aggregation, minimum samples).
  - UK spelling, sentence-case headings, plain English.
  - Dates are visible and match `dateModified`.

---

## 9. Conversion pathways: useful first, app second

### 9.1 Principles

1. **Value before ask.** The tool works fully, free, with no account. The app
   is offered only after a result, or at the natural end of a page.
2. **Relevant, not generic.** The bridge copy names the *ongoing* version of
   the job the visitor has just done once.
3. **Honest.** Only claims already verified on the homepage. Never imply that
   a result imports into the app, or that the app syncs, rotates or
   auto-allocates.
4. **Calm frequency.** At most three app touchpoints per tool page; one
   inline tool card plus one end section per guide.
5. **Never in print, never in a modal, never blocking.**

### 9.2 Placement map

| Page | Touchpoints |
| --- | --- |
| Homepage | Unchanged: hero, pricing, final CTA. **New outbound link:** tools band → hub (keeps app-curious visitors who aren't ready to buy) |
| Tools hub | Header button · end app section |
| Tool page | Header "Get the app" (in-page anchor) · **bridge card after result** · end app section `#get-equalize` |
| Guide | Header button · inline tool card(s) · end app section |
| Print / CSV | None. Only the page URL and "Made with Equalize's free [tool name]" in the print footer, as attribution rather than promotion |

### 9.3 Bridge copy bank (verified claims only)

| Tool | Bridge card |
| --- | --- |
| Rent split | "Splitting more than rent? Equalize keeps a running balance of shared spending, so everyone knows where they stand." |
| Income-based bills | "Equalize lets you split each expense equally, by percentage or by custom amount, and keeps track of who's paid what." |
| Expense splitter | "Tired of settling up from scratch? Equalize keeps a running balance as you go, so you can settle when it suits you." |
| Checklist / cleaning / chore chart | "Ready to share the work? In Equalize you can assign chores and track completion together." |
| Food tools | "Equalize gives your household one shared shopping list everyone can add to." |

Every card adds: "Your result here isn't saved or sent anywhere. The app is
separate." Each card links to `#get-equalize` (the in-page app section) and
offers "See all features" (`/#features`).

### 9.4 Store links on tool pages

Store badges on tool pages open in a **new tab** (`target="_blank"
rel="noopener"`, with visually hidden "(opens in a new tab)" text). That way a
visitor who taps a badge doesn't lose memory-only work. Other pages keep the
current behaviour (D6).

### 9.5 Measurement (deferred by amendment)

- Tool pages use `data-placement="tool-bridge"` and `"tool-end"`. `analytics.js`
  ignores any placement outside its `hero/final/campaign` allowlist, so
  **nothing new is counted**, and the links still work and keep campaign
  parameters.
- After the separate privacy and analytics approval, adding those placements to
  the allowlist and the W06-P01 enum-only `tool_*` events is a one-line,
  reviewable change.

---

## 10. Design system

### 10.1 Principles

1. **Useful before beautiful.** Every element earns its place in a task.
2. **Calm and neutral.** One accent and no urgency devices. Words carry
   meaning, not colour.
3. **Consistent by construction.** Pages are assembled from shared components;
   there is no one-off CSS on tool pages.
4. **Accessible as a default, not a phase.**
5. **Fast and private.** No third-party scripts, small JavaScript, no data
   leaves the browser.

### 10.2 Colour tokens

Existing values are kept. New tokens are marked ★. Contrast ratios are
measured against white unless noted.

| Token | Value | Use | Contrast |
| --- | --- | --- | --- |
| `--green` | #52B788 | Decoration, icons, borders, focus halo **only** | 2.47 (not for text) |
| `--green-strong` | #307354 | Text links, primary buttons, selected states | 5.67; 4.80 on mint |
| `--green-deeper` | #2D6A4F | Hover/pressed, focus ring, eyebrow text | 6.39; 5.41 on mint |
| `--green-light` | #D8F3DC | Tinted sections, tags, selected radio-card fill | — |
| ★ `--green-tint` | #EAF7EE | Subtle result/summary backgrounds | `--green-strong` 5.14 on it |
| `--text` | #1F2937 | Headings, labels, data | 14.68 |
| ★ `--text-body` | #374151 | Long-form prose | 10.3 |
| `--text-muted-strong` | #4B5563 | Secondary text; body on mint | 7.56; 6.40 on mint |
| `--text-light` | #5F6B7A | Hints, meta, captions | 5.43; 5.19 on `--bg` |
| `--text-muted` | #6B7280 | Marketing paragraphs (existing) | 4.83; 4.62 on `--bg` |
| `--bg` / `--white` | #F8FAFC / #FFF | Page / surfaces | — |
| `--border` | #E5E7EB | Dividers, card outlines | 1.24 (decorative) |
| ★ `--border-strong` | #8A94A3 | **Form-control boundaries**, table rules in print | 3.07 (meets 1.4.11) |
| ★ `--danger` / `--danger-bg` | #B42318 / #FEF3F2 | Errors (always with icon and text) | 6.57; 6.05 on bg |
| ★ `--warning` / `--warning-bg` | #8A4B00 / #FFF7E6 | Warnings, stale banner | 6.80; 6.38 on bg |
| ★ `--info` / `--info-bg` | #1D4E89 / #EEF4FB | Privacy notice, neutral notes | 7.58 on bg |
| Dark band | #1A2332 | Homepage screenshots (existing) | white 15.78 |

Rules: text is never `--green`. Status is never colour alone (icon plus word).
Charts, if any, use one hue with lightness steps plus labels. Results positive
or negative are worded ("pays", "receives", "more than equal"), never just
green or red.

### 10.3 Typography

Inter (existing). Weights 400/500/600/700/800 (drop 300).

| Style | Size | Weight / line height / tracking | Use |
| --- | --- | --- | --- |
| Display | clamp(2.4rem, 5vw, 3.6rem) | 800 / 1.1 / −0.03em | Homepage hero only (existing h1) |
| H1 page ★ | clamp(2rem, 4vw, 2.75rem) | 800 / 1.15 / −0.025em | Tools, guides, hubs |
| H2 | clamp(1.5rem, 3vw, 2rem) on content pages; existing scale on the homepage | 700 / 1.25 / −0.02em | Section titles |
| H3 | 1.25rem | 700 / 1.3 / −0.01em | Card and step titles |
| Lede ★ | 1.125rem | 400 / 1.7 | Page intros |
| Body | 1rem (prose 1.0625rem) | 400 / 1.7 | Default; prose in `--text-body` |
| Label ★ | 0.9375rem | 600 / 1.4 | Form labels, table headings |
| Small / hint | 0.875rem | 400 / 1.55 | Hints, meta |
| Caption / eyebrow | 0.8125rem | 600 / uppercase / 0.06em | Eyebrows, tags (existing) |
| Figures ★ | inherit | `tabular-nums` | Money, dates, counts |

- Measure: 60–75 characters (`max-width: 68ch` on prose).
- Never below 14 px for content.
- Text resizes with rem.
- Print: body 11pt, tables 10pt.

### 10.4 Spacing, layout and breakpoints

- **Spacing scale (4 px base):** `--space-1` 4 · `-2` 8 · `-3` 12 · `-4` 16 ·
  `-5` 24 · `-6` 32 · `-7` 48 · `-8` 64 · `-9` 96. Components use only these.
- **Vertical rhythm:** marketing sections 96 / 64 / 48 px (existing). Content
  page sections 64 / 48 px. Inside cards 24 px (mobile 16).
- **Containers:**
  - `--container` 1160 (existing, page frame)
  - ★ `--container-tool` 880 (workspace and result)
  - ★ `--measure` 720 (prose; equals the existing legal width)
- **Breakpoints:** keep the existing 480 / 768 / 1024. Add 640, used only for
  table-to-card switching, and 1100, used only for the guide's table-of-contents
  rail.
- **Grid:** CSS grid with `gap` tokens; card grids use
  `repeat(auto-fill, minmax(260px, 1fr))`.

### 10.5 Shape, elevation and focus

- **Radius:** `--radius-sm` 6 (inputs, tags), `--radius` 12 (buttons, small
  cards), `--radius-lg` 18 (cards, workspace), `--radius-xl` 28 (marketing
  cards; existing).
- **Elevation on content pages:** border plus `--shadow-xs`, at most
  `--shadow-sm` on hover. Large shadows stay on homepage mock-ups only.
- **Focus (one style everywhere):** `outline: 3px solid var(--green-deeper);
  outline-offset: 2px` (existing FAQ and badge pattern). On dark or green
  backgrounds, a white outline. Never removed. `scroll-padding-top` equals the
  header height, so focused items aren't hidden under the fixed header (WCAG
  2.4.11).

### 10.6 Icons and imagery

- **Icons:** inline SVG on a 24-unit grid with 1.75–2 px round strokes in
  `currentColor`, delivered by an `icon(name)` macro (no icon font, no sprite
  fetch). The initial set is about 20 icons (four categories, plus info,
  warning, error, success, print, download, copy, link, add, remove, chevron,
  external, lock, menu, close). Decorative icons get `aria-hidden="true"`.
- **Imagery:** real app screenshots on marketing surfaces only. Tool and guide
  pages are illustrated by their own interface and worked examples. No stock
  photos of "happy housemates" and no AI-generated people.
- **Social images:** one templated OG image per category (four static PNGs),
  so shared links look intentional (D10).

### 10.7 Motion

- 150–200 ms ease for hover, focus and disclosure.
- No scroll-triggered reveals on content pages.
- No parallax, auto-play or count-ups.
- Everything is disabled under `prefers-reduced-motion`.

### 10.8 Component catalogue

N = Nunjucks macro or partial; J = ES module behaviour; C = CSS only.
"Exists" means reuse the current markup and CSS.

| Component | Kind | Used on | Key requirement |
| --- | --- | --- | --- |
| Base layout (`layouts/base.njk`) | N | all new pages | lang, meta, canonical, OG, CSP-safe JSON-LD slot, skip link |
| Site header + mobile menu | N+J | all (Phase 3) | W02 menu behaviour; `aria-current` |
| Footer | N | all | generated from categories |
| Skip link ★ | N+C | all | first focusable element; "Skip to content" |
| Breadcrumb | N | non-home | ordered list, `aria-current`, matching JSON-LD |
| Page header | N | tools, guides, hubs | eyebrow, H1, lede, optional promise strip |
| Promise strip | N | tools, hub | four short facts, icon plus text |
| Button family | C (exists `.btn-*`) | all | ≥ 44 px; add `.btn-secondary`, `.btn-link`, disabled via `disabled` attribute, not opacity tricks |
| Tool card | N | hub, homepage band, related | single tab stop via stretched link; no nested interactive elements |
| Guide card | N | guides hub, hub strip, related | the same pattern |
| Category section | N | hub | H2 with `id` for jump links |
| Chip links | N+C | hub, guides hub | anchors; wrap; no horizontal scroll |
| Tool shell | N | tool pages | regions A–J in a fixed order |
| Notice (privacy / noscript) | N | tool pages | `--info` palette; approved privacy copy |
| Step (fieldset) | N | tools | `<fieldset>` + numbered `<legend>` |
| Field: text / number / money / select / date | N | tools | visible label, hint linked by `aria-describedby`, `inputmode`, error slot, `--border-strong` |
| Money input | N+J | financial tools | currency prefix as text (ISO code where ambiguous), `inputmode="decimal"`, parsing by the money core (not by the UI) |
| Radio cards (method choice) | N+C | rent, chores | native radios; whole card clickable; selected state is a border **and** a check icon |
| Checkbox list | N | checklist, eligibility | native checkboxes; count announced politely |
| Repeatable rows (member / bill / expense / task) | N+J | most tools | stable IDs; Add focuses the new row; Remove has a contextual label ("Remove Person 2"); confirm when references exist; no drag |
| More options disclosure | N | tools | native `<details>`; summary states what's inside |
| Action bar | N | tools | primary action plus "Start over" (with confirmation if work would be lost) |
| Error summary | N+J | tools | `role="alert"` region, focus on display, links to fields |
| Inline field error | N+J | tools | icon plus text, `aria-invalid`, `aria-describedby` |
| Result panel | N+J | tools | H2 focus target; status live region; stale banner |
| Summary tiles | N | results | label above value, `tabular-nums` |
| Responsive data table | N+C | results | `<table>`, `<caption>`, `scope`; card layout below 640 px without changing DOM order |
| Transfer list | N | settlement | sentences ("Sam pays Alex £45.00") |
| Agenda / calendar | N+J | cleaning, chores | list is the primary view; calendar is an enhancement |
| Callout (tip / note / assumption / warning) | N | tools, guides | icon plus label word |
| Export bar | N+J | tools | Print, CSV, Copy; disabled when stale; failure fallback |
| Status toast (inline) | J | tools | polite live region; never steals focus |
| Confirm dialog | N+J | tools | native `<dialog>`; focus trapped and returned |
| Worked example | N | tools, guides | inputs → steps → result |
| FAQ | N (exists `.faq-*`) | all | native `<details>` (W02 pattern) |
| Key points box | N | guides | short list |
| Table of contents | N | guides, long tools | `<nav aria-label="On this page">` |
| Inline tool card | N | guides | at most two per guide |
| App bridge card | N | tool results | after result only; `data-placement="tool-bridge"`; hidden in print |
| App section | N | hub, tools, guides | `id="get-equalize"`; badges reuse `.store-badge` |
| Print header / footer | N+C | tools | tool name, date generated, page URL; no navigation or CTA |

### 10.9 CSS architecture

- `src/css/tokens.css`: custom properties only. It mirrors `:root` in
  `styles.css` and adds the ★ tokens.
- `src/css/content.css`: the components above, for new pages only.
- `styles.css` stays byte-identical until Phase 3. It then imports or
  duplicates the tokens and loses dead rules (`.cta-*`, `.nav-signin`,
  `.pain-quote-mark`), in a reviewed change.
- **Naming:** reuse existing classes where they exist (`.btn*`, `.container`,
  `.faq-*`, `.store-badge*`, `.eyebrow`). New classes use plain BEM-style names
  (`.tool-card__meta`, `.field--error`) and must not collide with the existing
  selector list (a test checks this).
- **No utility-class framework** and no new CSS dependency.

### 10.10 Print standard

> **Superseded** by the shared print design system in
> [`w04-founder-decisions.md`](w04-founder-decisions.md) section 3 (branded,
> restrained printables with colour and ink-saving modes). Kept for history.

- A dedicated `@media print` block per layout: hide the header, footer, nav,
  form controls, app bridge, app section and education.
- Show the print header (tool name, "Generated on 20 December 2026",
  equalizeapp.com/tools/…) and the result.
- Tables repeat `<thead>`, rows avoid breaking, black text with
  `--border-strong` rules, readable in greyscale.
- Checkboxes print as empty boxes (checklist default).
- A4 and US Letter (`@page { margin: 15mm }`), no fixed widths.

---

## 11. Accessibility requirements (WCAG 2.2 AA)

Release checklist for every new page. "Test" marks items a build test can
enforce.

- **Structure:** one H1 with no skipped heading levels (Test). Landmarks
  (`header`, `nav`, `main`, `footer`). Skip link (Test). `lang` set (propose
  `en-GB`, which matches the copy and the GBP default; D11).
- **Keyboard:** everything operable in a logical order. Visible focus (10.5).
  No traps except the modal dialog. No drag-only actions (2.5.7). Focus not
  obscured by the fixed header (2.4.11).
- **Forms:** every control has a visible `<label>`. Groups use
  `<fieldset>/<legend>` (Test: no unlabelled inputs). Hints and errors are
  linked with `aria-describedby`. The error summary takes focus and links to
  fields (3.3.1, 3.3.3). No re-entry of the same data across steps (3.3.7).
  Correct `inputmode` and `autocomplete="off"` for household data.
- **Status:** results and copy/export outcomes are announced through polite
  live regions, once per action (4.1.3).
- **Visual:** text ≥ 4.5:1, large text ≥ 3:1. Control boundaries and focus
  ≥ 3:1. Colour never the only signal. Reflow at 320 px (1.4.10), 200% text
  (1.4.4), text spacing overrides (1.4.12) and 400% zoom.
- **Targets:** primary ≥ 44×44 px; nothing below 24×24 px (2.5.8).
- **Tables and results:** semantic tables with captions and `scope`. Every
  visual (calendar, bars) has a text or list equivalent. Never canvas-only.
- **Motion:** respects `prefers-reduced-motion`.
- **No JavaScript:** content and links usable; no visible dead controls
  (Test: workspace marked `hidden` in the static HTML).
- **Manual, every release:** keyboard-only pass; VoiceOver iOS and NVDA or
  JAWS Windows; TalkBack spot check; 400% zoom; Windows High Contrast / forced
  colours; print preview in A4 and Letter.

---

## 12. SEO requirements

- **Unique metadata per page** (Test: no duplicate titles, descriptions,
  canonicals or H1s across the build):
  - Title: `<Primary intent>: <qualifier> | Equalize`, ≤ 60 characters where
    possible. Use the approved W06-P01 titles verbatim.
  - Description: 120–160 characters.
  - Canonical: absolute, apex host, trailing slash (from `site.url`).
- **H1 equals primary intent;** the lede restates it in plain words. The first
  100 words say what the tool does and that it's free.
- **Indexable educational content** (method, worked example, FAQs) in static
  HTML on every tool page, not injected by JavaScript.
- **Structured data:**
  - `BreadcrumbList` on every non-home page.
  - `WebApplication` on tools (`isAccessibleForFree: true`,
    `applicationCategory`, `operatingSystem: "Any"`, no ratings or reviews,
    since app ratings must not be reused).
  - `Article` on guides (headline, `dateModified`, `author` = Organization
    Equalize).
  - All JSON-LD is generated from the same front matter as the visible content.
  - **CSP:** JSON-LD is a non-executed data block (`type="application/ld+json"`),
    which `script-src` doesn't govern, so no CSP change is needed. Confirm on
    the Preview that the console shows no violations. Never add
    `'unsafe-inline'`.
  - FAQ markup is not relied on for rich results.
- **Sitemap:** generated from front matter (the existing `sitemapEntries`
  filter). Pages opt in with `sitemap.lastmod`, updated when content
  materially changes.
- **Internal links** as in 3.7 (Test: every tool links to `/tools/` and at
  least two other tools; no broken internal links).
- **Social:** `og:title/description/url/image` per page (category images, D10).
- **Crawlability:** hub and category content are in the HTML (no JavaScript
  rendering). No `noindex` on tools or guides. Results are never indexable.
  `robots.txt` unchanged.
- **Performance as SEO:**
  - LCP < 2.5 s, CLS < 0.1, INP < 200 ms on a mid-range phone.
  - Tool-page JavaScript ≤ 40 KB compressed (excluding the shared core),
    loaded with `type="module"` (deferred).
  - Images sized, lazy-loaded below the fold.
  - Fonts: consider self-hosting Inter later (D9). It's faster and removes the
    Google Fonts request; the privacy policy wording would need review.

---

## 13. Privacy requirements for the design

- The approved notice appears in every tool workspace: *"Your entries are
  processed in this browser and are not sent to Equalize. Download or print
  your result before closing the page."*
- Never claim that the whole *site* sends nothing (hosting, fonts and existing
  analytics still exist).
- No `localStorage`/`sessionStorage` for tool state, and no household data in
  URLs, titles, metadata, JSON-LD, CSV filenames or errors.
  - Test: tool modules contain no storage, `fetch` or `sendBeacon` calls.
- CSV filenames are generic (`rent-split.csv`). Text cells are protected
  against formula injection (leading `= + - @`, tab, CR), and all of it is
  owned by the shared export module.
- No new analytics. Tool pages include `analytics.js` only for the existing
  cookieless pageview, which follows the same opt-out, GPC and DNT rules as
  today.

---

## 14. Implementation proposal

### 14.1 Proposed file structure

```
src/
  _data/
    site.js                      (exists)
    toolCategories.js            ★ the 4 categories: id, name, description, icon, app-bridge copy key
    nav.js                       ★ header/footer items
  _includes/
    layouts/
      base.njk                   ★ html shell (meta, OG, canonical, JSON-LD slot, header, footer)
      hub.njk                    ★ extends base
      tool.njk                   ★ extends base; regions A–J
      guide.njk                  ★ extends base
      legal.njk                  (exists; switched to base in Phase 3)
    partials/                    header.njk ★, footer.njk (exists), icons.njk (exists), app-section.njk ★
    components/                  ★ one macro file per component (field.njk, tool-card.njk, result.njk …)
  css/
    tokens.css                   ★
    content.css                  ★
  js/
    ui/                          ★ shared behaviour: form-state, errors, repeatable-rows, disclosure,
                                    announce, export (csv/copy/print), confirm-dialog
    core/
      money/                     ★ financial core (Claude, per W06-P01 ownership)
      household/                 ★ Codex core, moved here unchanged from prototypes/household-core/src
  tools/
    index.njk                    ★ hub (layout: hub)
    rent-split-calculator/
      index.njk                  ★ front matter + education content
      tool.js                    ★ wiring: read form → call core → render via ui modules
      messages.js                ★ error/warning copy keyed by core code
    …one folder per tool
  guides/
    index.njk                    ★
    <slug>/index.njk             ★
```

**Tool front matter (the only thing a new tool adds to discovery):**

```yaml
---
layout: layouts/tool.njk
tags: tool
permalink: /tools/rent-split-calculator/
title: "Rent Split Calculator: Equal, Income & Room Size | Equalize"
description: "Calculate rent contributions equally, by income or by room size, with a clear breakdown and free printable results."
h1: "Rent split calculator"
tool:
  id: rent-split
  category: money
  kind: calculator          # calculator | generator | builder
  question: "How should we split the rent?"
  formats: [print, csv, copy]
  related: [split-bills-by-income, shared-expense-splitter]
  guides: [how-to-split-rent]
  bridge: money
sitemap: { order: 20, lastmod: "YYYY-MM-DD" }
---
```

The hub, footer counts, related-tool cards, JSON-LD and sitemap all read from
`collections.tool`. Adding a tool never touches another tool's files or a
central list, which is the W06-P01 parallel-development requirement.

### 14.2 Adding a tool (the workflow the design system enables)

1. Copy `src/tools/_template/` to a new slug folder.
2. Fill in the front matter and education content (method, worked example,
   FAQs).
3. Build the form from component macros (steps, fields, repeatable rows).
4. In `tool.js`, import the relevant core and `ui/*` modules, then map the
   result to the result components.
5. Write `messages.js` for the core's codes.
6. Run `npm test`. The shared tests check metadata, regions, links, privacy
   and accessibility structure automatically. Tool-specific fixture tests live
   with the core.

### 14.3 Ownership (W06-P01 §E, unchanged)

> **Updated:** Codex has built both the household and the financial cores. The
> framework consumes them through adapters and must not re-implement them. See
> [`w04-founder-decisions.md`](w04-founder-decisions.md) section 8.

- **Framework maintainer** (recommended: Claude) owns layouts, tokens, CSS,
  components, `ui/` modules, navigation, SEO, the export module and the
  analytics adapter.
- **Claude** owns the money core and the three financial tools.
- **Codex** owns the household core and the three household tools. At Phase 1
  the household core is **moved** (not copied) into `src/js/core/household/`
  in a reviewed change Codex approves.
- **One owner per shared file;** interface changes go through a reviewed
  foundation change.

### 14.4 Testing additions (no new dependencies required)

Node tests over `_site/`:

- metadata uniqueness and length
- required regions and order on tool pages (via `data-region` attributes)
- breadcrumb/JSON-LD agreement
- internal link validity
- no inline scripts or event handlers on new pages (CSP)
- no storage, network or beacon calls in tool and ui modules
- `hidden` workspace in the static HTML
- the class-collision check
- presence of print CSS
- the store-placement allowlist is unchanged

**Optional (needs approval for dev dependencies, D8):** Playwright plus
axe-core for automated accessibility, keyboard and 320 px reflow checks, plus
print-to-PDF snapshots.

### 14.5 Parity gate transition

- **Phase 1–2:** change `tests/parity.test.cjs` from "exactly these 36 files"
  to **"these 36 files unchanged; new files allowed only under `/tools/`,
  `/guides/`, `/css/`, `/js/`"**. Existing pages stay provably untouched while
  the foundation lands.
- **Phase 3:** navigation, footer, homepage band and sitemap change existing
  files. Re-baseline to the Phase 3 commit in that reviewed change and state
  why, as W03 requires.

### 14.6 Phases and exit criteria

| Phase | Scope | Changes existing pages? | Exit criteria |
| --- | --- | --- | --- |
| **P0 (this)** | Proposal and review board | No | Founder decisions in section 15 |
| **P1 Foundation** | tokens.css, content.css, base/tool/guide/hub layouts, component macros, `ui/` modules, tool template folder, component gallery (dev only, excluded from production build), new tests, parity rule change, core paths agreed with Codex | No | `npm test` green; gallery reviewed; keyboard and screen-reader pass on components |
| **P2 Hub + first pair** | `/tools/` hub, rent split (Claude), checklist (Codex) | No (pages exist but aren't linked from navigation) | Preview: W06-P01 fixtures, F1–F15, accessibility checklist, print A4/Letter, CSP console clean, trailing-slash redirects |
| **P3 Integration** | Shared header and footer on all pages, homepage tools band (plus optional reorder), legal-page mobile menu, sitemap, OG images | **Yes**: re-baseline parity | Preview checks (W02 §5/§8 updated), pricing gate, campaign and app-link regressions; founder release approval |
| **P4 Guides** | Guide layout, guides hub, first three guides | No | Editorial review; Article/Breadcrumb validation |
| **P5 Remaining Batch 1** | Income bills + cleaning, then settlement + chore chart (W06-P01 order) | No | Same as P2 |
| **Later** | Batch 2 candidates, hub filter, analytics (only after approval), category pages (only when justified) | — | Separate approvals |

### 14.7 Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Promotional creep erodes trust | Fixed placement map (9.2), copy bank (9.3), review checklist; print never promotes |
| Thin or duplicate SEO pages | One intent per page; no audience/region variants; category pages only when justified; no "coming soon" |
| Inconsistent tools from parallel work | Single layout, macros, front-matter schema, structural tests; one owner per shared file |
| Loss of memory-only work | In-page CTA anchors, new-tab store links on tool pages, reminder copy, optional leave warning |
| `.mjs`/module MIME under `nosniff` | Use `.js` filenames for modules, or verify Vercel's `Content-Type` for `.mjs` on the Preview |
| Trailing-slash 404s | Explicit redirects (3.2), tested by `local-preview` and on the Preview |
| CSP regressions | No inline JavaScript; JSON-LD data blocks only; test for inline handlers |
| Homepage conversion drop | Homepage changes are additive; reorder is optional and reversible |
| Unverified app claims | Copy bank limited to claims already on the homepage; any new claim needs product confirmation |

---

## 15. Design review checkpoint: decisions requested

| # | Decision | Recommendation |
| --- | --- | --- |
| D1 | Overall direction: "calm utility" evolution of the current brand (no new palette or typeface) | **Approve** |
| D2 | Navigation: Features · Free tools · Guides · Pricing · FAQ; "How it works" moves to body and footer; no mega menu | **Approve** |
| D3 | Homepage: add the "Free tools" band before the FAQ. Optionally move Pricing after Features/Screenshots | Band: **yes**. Reorder: **yes, as a separate reversible change** |
| D4 | Homepage hero: add a quiet "Try our free household tools →" text link | **Yes** (low risk, helps non-buyers) |
| D5 | Header CTA on tools and guides reads "Get the app" and jumps to the in-page app section | **Approve** |
| D6 | Store badges on tool pages open in a new tab to protect unsaved work | **Approve** |
| D7 | Browser "leave page?" warning when a tool has unsaved changes | **Yes**, only after substantive input |
| D8 | Allow Playwright and axe-core as dev-only dependencies for automated accessibility tests | **Yes** (dev only, not shipped) |
| D9 | Self-host Inter later (performance and privacy; needs privacy-policy wording review) | **Later, separate change** |
| D10 | Create four category OG images | **Yes** |
| D11 | Change `lang="en"` to `en-GB` on new pages (and existing pages in P3) | **Yes** |
| D12 | Hub structure: one `/tools/` page with four categories; no category or audience URLs at launch | **Approve** |
| D13 | Guides at `/guides/<slug>/`, bylined "Equalize team" with a visible "Last reviewed" date | **Approve** |
| D14 | Parity gate transition as in 14.5 | **Approve** |
| D15 | Proceed to Phase 1 (foundation, no change to existing pages) on a new branch from the approved W03 commit | **Approve when W03 Preview verification passes** |

Nothing beyond this document and the prototype board has been built. Stopping
here for founder review.
