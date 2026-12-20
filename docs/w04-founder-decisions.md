# W04: founder decisions, refinements and implementation handover

Status: **approved design direction, refined; review checkpoint.** This
document records the founder's W04 design review and everything the next
(implementation) session needs. It **overrides**
[`w04-design-system-ia.md`](w04-design-system-ia.md) where the two differ.

Branch `w04/design-proposal`. Nothing under `src/` changed in W04. Nothing has
been pushed, merged, published or deployed.

| Review material | Path | What it shows |
| --- | --- | --- |
| Web design review board | `prototypes/w04-design/index.html` | Foundations, components, homepage, hub, tool page, guide page, with the refinements below |
| Printable review board | `prototypes/w04-print/index.html` | All six printables as real Chrome PDFs (13 PDFs) |
| Print prototype source | `prototypes/w04-print/` | `print.css` (shared print system), `build.mjs`, `render.mjs`, `board.mjs` |

Open both boards directly from disk in a browser. They use the real brand
assets in `src/images/`.

---

## 0. Scope of this session (scope override)

The founder's latest instruction for W04 is:

> For this session, complete only the design refinements and printable visual
> review board. Record all approved design decisions and requirements in the
> repository documentation for a future implementation session. Do not begin
> the shared framework implementation. Stop at the visual review checkpoint and
> provide a handover summary for a new Claude session.

So:

- **Done:** design refinements (web board), the print design system and its
  review board, and this record.
- **Not started, on purpose:** Phase 1 shared framework (tokens.css,
  content.css, layouts, macros, `ui/` modules), any tool implementation, any
  change under `src/`, any new dependency.
- **Still outstanding outside W04:** final W03 Preview verification. Phase 1
  was authorised to start only after it, and the scope override deferred
  Phase 1 anyway.

Standing constraints for every later session:

- Don't merge to `main`, push, publish externally or deploy without separate
  approval.
- Preserve the Eleventy architecture, existing production pages, app links,
  security headers (CSP), referral behaviour (`/join/`, `/challenge/`),
  campaign functionality (`/v/`) and privacy controls.
- Don't duplicate the Codex household or financial cores (section 8).
- Retire strict byte-for-byte parity only for pages deliberately changed after
  W03 verification. Keep regression protection for everything else.

---

## 1. Approved decisions

| # | Decision | Status |
| --- | --- | --- |
| A1 | Evolve the existing brand ("calm utility"); no rebrand | Approved |
| A2 | Inter typography and the 4 px spacing system (proposal §10.3–10.4) | Approved |
| A3 | Accessible form controls and stronger borders (`--border-strong #8A94A3`, 3.07:1) | Approved |
| A4 | Shared tool page and guide page layouts | Approved |
| A5 | Homepage free tools section, placed before the FAQ | Approved |
| A6 | Pricing moves after Features | Approved |
| A7 | Homepage stays app-first | Approved |
| A8 | "Get the app" as the header button wording on tool pages | Approved |
| A9 | Store links open in a new tab on tool pages | Approved |
| A10 | Unsaved-work warnings only when meaningful work would be lost | Approved |
| A11 | Playwright and axe-core as dev dependencies | Approved |
| A12 | Page language `en-GB`, written for international English readers | Approved |
| A13 | Four category sharing (OG) images, created only when needed | Approved, deferred |

Notes:

- **A6 order.** Production today is Hero, Problem, How it works, Pricing,
  Features, Screenshots, FAQ, Final CTA. The board shows Hero, Problem, How it
  works, Features, Screenshots, Pricing, Free tools, FAQ, Final CTA (the D3
  recommendation). *Open question Q1:* should Screenshots sit before or after
  Pricing?
- **A9 and A10** apply to tool pages only. The homepage and hub keep same-tab
  store links.
- **A11** is approval to add the dev dependencies in the implementation
  session. They were not installed in W04.

---

## 2. Required refinements (and where each is shown)

### 2.1 Homepage

| Requirement | Design | Board |
| --- | --- | --- |
| Headline "Make household life fairer." | H1, replaces "Your household, in balance." | §3 |
| Stronger household fairness proposition | Sub: "Equalize helps couples, families and housemates share costs, chores and shopping fairly, so no one quietly carries more than their share." | §3 |
| Emphasise one subscription covers the household | Bold closing sentence of the sub: "One subscription covers your whole household." | §3 |
| Remove unnecessary generic marketing badges | Remove the eyebrow pill ("Household management, simplified") and the four audience tags (Couples, Families, Housemates, Shared homes). The audience moves into the sentence. | §3 |
| Fewer competing hero actions | Keep the store badges and one text link, "Not ready for an app? Try our free household tools →". Remove the "Start your free 7-day trial" and "See how it works" buttons. Keep the trial line as plain text. | §3 |
| Slightly larger screenshots | Phones about 18% larger (224/196 px wide on the board); they still hide below 1024 px | §3 |

Implementation must keep `id="download"` on the badge group (the header
"Start free trial" button targets it), the `data-store` and
`data-placement="hero"` attributes, and the store URLs. Footer tagline:
*Q2:* keep "Your household, in balance." in the footer, or align it with the
new headline?

### 2.2 Button contrast

- **Finding:** the review board rendered dark text on dark-green buttons. The
  cause was board-only CSS: `.site a{color:inherit}` (specificity 0,1,1)
  outranked `.btn-primary{color:#fff}` (0,1,0) on `<a class="btn">`.
  Production `styles.css` uses `a{color:inherit}` (0,0,1), so **the live site
  is not affected**.
- **Fix on the board:** `:where(.site) a{color:inherit}` (zero specificity).
- **Implementation requirement:**
  - Link resets must use zero-specificity selectors (`:where()`) or plain
    element selectors, never a class prefix.
  - Add an automated test (Playwright + axe-core, A11) that checks text
    contrast of every button variant (`a` and `button`) in default, hover,
    focus-visible, active and disabled states, at least 4.5:1.

### 2.3 Tools hub

- **Tool icons** (one per tool, 24 px line icons, `currentColor`):

  | Tool | Icon |
  | --- | --- |
  | Rent split | home |
  | Income-based bill splitter | receipt |
  | Shared expense splitter | two-way arrows |
  | Household chores checklist | ticked list |
  | Cleaning schedule | sparkle |
  | Chore chart | rotation |

- **Category accents** (subtle; buttons, links and focus stay brand green):

  | Category | Strong (text, icons) | Mid (dots, bars, hover border) | Tint (icon tile, print cards) | Line | Strong on tint | Strong on white |
  | --- | --- | --- | --- | --- | --- | --- |
  | Money & bills | #2D6A4F | #52B788 | #EDF7F0 | #B7E0C7 | 5.83:1 | 6.39:1 |
  | Chores & cleaning | #2C5A8C | #5B8FCB | #EDF3FA | #BBD0EA | 6.38:1 | 7.12:1 |
  | Shopping & groceries | #835400 | #D49A2E | #FCF4E4 | #EBD3A2 | 5.94:1 | 6.50:1 |
  | Household organisation | #64489A | #9277C7 | #F3EFFA | #D2C6EB | 6.32:1 | 7.15:1 |

  Mid tones are decoration only: never text, never the only cue.
- **Category names** are now **Money & bills**, **Chores & cleaning**,
  **Shopping & groceries**, **Household organisation**. These replace "Food &
  shopping" and "Moving & living together". (The household core's own
  checklist group labels, such as "Food & shopping", are core data and are a
  separate question, Q3.)
- **Labels:** remove tool-type labels (Calculator, Builder, Generator). Keep
  capability labels that help the visitor choose: Printable, CSV, Fixed or
  rotating. The `kind` front-matter field may stay for internal use but isn't
  displayed.
- **Visibility rules** (build-time, from front matter):
  - Only categories with at least one *released* tool render (hub, chips,
    footer, homepage band).
  - Unreleased tools never render, and there are no "coming soon" cards.
  - The **Guides** header item, footer column and hub strip render only when at
    least one guide is published.
- **Search:** design for it, don't build it. Reserve the slot under the chips.
  Trigger: about 12 or more released tools. Behaviour when built: a
  client-side filter over names and questions, with the full list in the
  static HTML.

### 2.4 Calculator (rent example; the pattern applies to all financial tools)

- **Currency** is a visible select in step 1, beside the primary amount (on
  mobile: amount and currency on one row, period below). It is not inside
  "More options".
- **Result figures:**
  - Each person's amount is the largest text in the result (36 px on the
    board), on a card with the member colour as a top border plus the name.
  - The total is secondary.
  - On mobile, the cards stack one per row.
- **Navigation after calculation:**
  - Focus moves to the "Your result" heading (`tabindex="-1"`), and the
    status line is announced.
  - A small result nav offers "↑ Edit your entries" (returns focus to the
    first field), "Breakdown" and "Print or download".
  - No sticky bars (WCAG 2.4.11).
- **Advanced settings** (income basis, shared-space percentage) stay behind a
  native `<details>` "More options".

### 2.5 Conversion

- One contextual message per tool, shown only **after** a result, below it.
  It is never gated and never asks for an email.
- Structure: a heading about the task just done, a short explanation that
  uses verified app features only, and an outline button.

| Tool | Heading | Explanation |
| --- | --- | --- |
| Rent split | You've split the rent. What about everything else? | Bills, groceries and one-off costs add up. Equalize keeps a running balance of shared spending, so everyone can see where they stand. |
| Bill splitter | You've compared the bills. Want it to stay fair every month? | Log shared bills as they arrive and split them equally, by percentage or by custom amounts. |
| Expense splitter | All settled. Want to skip the spreadsheet next time? | Add expenses as they happen and see a running balance, then settle up when it suits you. |
| Chore chart | Your chart is ready. Want everyone to tick chores off on their phone? | Assign chores in the app and track completion together. |
| Cleaning schedule | Your plan is ready. Want to share the jobs out? | Turn routines into assigned chores and see what's done. |
| Chores checklist | Your list is ready. Who's doing what? | Assign tasks to people in your household and track completion together. |

- Close with "One subscription covers your whole household." where space
  allows, plus the reassurance "This [tool] stays free. Your result isn't
  saved or sent anywhere."
- Copy must be checked against the live app features again at implementation
  (product confirmation for any claim not already on the homepage).
- **Printouts carry no conversion message** (section 3).

### 2.6 Navigation summary

- **Homepage header:** Features · Free tools · Pricing · FAQ, then "Start free
  trial".
- **Tool and hub header:** the same links, then "Get the app" (A8).
- **Guides** appears in the header only once guides exist (2.3).

---

## 3. Printable and PDF design system

Prototype: `prototypes/w04-print/print.css` (about 300 lines). Production
should port it into the tool layout's print stylesheet, keeping these rules.

> **W04-P03 update (design review checkpoint, awaiting founder approval).**
> A premium refinement of all six printables is in `prototypes/w04-print-v2/`
> (board: `prototypes/w04-print-v2/index.html`) and is documented in
> `w04-p03-printable-refinement.md`. It proposes changes to 3.3 (palette),
> 3.5 (margins, landscape cleaning schedule, one-page fit targets), 3.6
> (per-tool layouts) and answers Q4 and Q5. This section stays as approved
> until the founder accepts the refinement; the designs it describes are
> preserved untouched in `prototypes/w04-print/`.

### 3.1 Principles

- Branded but restrained: printouts are useful documents, not adverts.
- **Avoid:** tiny text, large empty areas, saturated blocks, a spreadsheet
  look, clutter, oversized logos, promotion, store badges, prices, trial or
  subscription messages.
- Native browser Print / Save as PDF only. No PDF library.

### 3.2 Page anatomy (every printable)

1. **Header:**
   - brand bar: 6.5 mm logo, "Equalize · Free household tools", and the
     category pill on the right, with a light rule under it;
   - title (25 pt; 20 pt in compact landscape) and a one-line summary;
   - "Prepared" date or period on the right;
   - a short accent rule.
2. **Summary card:**
   - tinted, split into two columns (`.hero1`): the key figure on the left,
     "how it works" facts on the right;
   - figures at 26 pt.
3. **Sections:**
   - heading in small caps with an icon in the category accent, plus a light
     rule (`.sec-head`);
   - content: person cards, comparison cards, payment instructions, weekly
     grids, checklist groups.
4. **Tables:**
   - `table.t`, 10 pt, numeric columns right-aligned with `tabular-nums`;
   - `thead` repeats on every page; the total row prints once at the end;
   - rows never split (`break-inside: avoid`);
   - `.t--compact` for long tables.
5. **Method box:** a quiet bordered box with "How this was worked out", plus
   an agreement or notes block where useful.
6. **Endnote:** the privacy and assumptions line, plus "Entries were processed
   in your browser."
7. **Footer** in the page margin box, on every page: the clean tool URL,
   "Made with Equalize's free <tool>" and "Page X of Y".

### 3.3 Tokens

- **Ink:** text #1F2937; ink-2 #374151; ink-3 #4B5563; ink-4 #6B7280; rules
  #D9DEE4 and #8A94A3.
- **Category accents:** section 2.3 (strong, mid, tint, line).
- **Member colours (8)**, all at least 5.6:1 on white: #2D6A4F, #2C5A8C,
  #A04F0B, #6E4AA0, #A1365A, #0D7377, #6B6100, #4B5563. They are always paired
  with the printed name or outlined initials, never alone.
- **Type:** Inter. Body 9.5–10.5 pt, minimum 7.5 pt (badges only). Text is
  never scaled down to fit.
- **Spacing:** sections 6 mm apart; cards 3–4.5 mm padding; 3 mm radius.

### 3.4 Modes

| | Colour (default) | Ink-saving |
| --- | --- | --- |
| Switch | default | `data-mode="ink"` on `<html>` (the user picks it beside the Print button) |
| Tints | category tints on cards and pills | none (transparent) |
| Accents | category colour | neutral grey/black |
| Member colours | 8-colour palette + names | all #1F2937 + names and initials |
| Bars and charts | SVG fills in member or accent colour | SVG patterns: hatched, dotted, lined; outlined vs filled |
| Frequency, status | badge text + border style | the same (never colour-only) |

- Colour mode sets `print-color-adjust: exact` so browsers keep the tints.
- **Both modes must still work with background graphics turned off.**
  Everything meaningful is a border, an SVG fill/pattern or text, so dropping
  backgrounds loses only decoration. This is demonstrated by the
  `*-no-backgrounds` PDFs, rendered with `print-color-adjust` forced to
  `economy` (the honest worst case).
- *Q4:* should the 6.5 mm logo also turn grey in ink-saving mode?

### 3.5 Paper, orientation and flow

- **Paper size:** the reader chooses A4 or US Letter. CSS doesn't force a
  size.
- **Orientation:** portrait by default. The chore chart asks for landscape
  via a named page (`@page landscape`).
- **Margins:** portrait 14/13/17 mm (top/sides/bottom, the bottom holding the
  footer); landscape 11/12/15 mm.
- **Flow:**
  - Cards, table rows, payment instructions, chore weeks and cleaning weeks
    never split.
  - Headings never end a page (`break-after: avoid`).
  - Long lists flow to more pages with repeated headers.
- **Fit targets on A4** (verified on the board):

  | Printable | Pages |
  | --- | --- |
  | Rent | 1 |
  | Bills | 1 |
  | Checklist (15 tasks) | 1 |
  | Settlement (8 expenses) | 2 |
  | Cleaning (one month) | 2 |
  | Chore chart | 1 landscape page per week |

  On Letter (shorter), whole blocks move to the next page; nothing shrinks.

### 3.6 Per-tool layouts

| Tool | Layout |
| --- | --- |
| **Rent** | Summary: total rent, method facts. Contribution cards (amount, %, room). Proportional bar (SVG, labelled initials and %). Breakdown table (room, size, shared part, room part, pays). Method box and agreement/signature lines. **Raw incomes never printed by default.** |
| **Bills** | Summary: total, the two methods. A card per person: equal vs by-income figures, an outlined vs filled mini bar, the difference ("£31.03 more than an equal split"). Bill-by-bill table. Only income *shares* (%) printed, never incomes (*Q5:* make even the % optional?). |
| **Settlement** | "N payments settle everything" first: payer → amount → recipient, with a "Paid" box. Balances table (paid, fair share, receives or pays). Expense ledger. Method box. |
| **Chore chart** | Landscape, one week per page. Week heading with a member legend (jobs and approximate minutes). A grid of chores × days with 10 mm boxes: member colour bar + printed name + large tick box. Fixed chores labelled "fixed". Fridge-friendly. |
| **Cleaning** | Monthly planner grouped by week. A daily-routine grid (task, room, a box per day, "–" outside the month). A "This week" list with day, tick box, WEEKLY/MONTHLY badge, room and minutes. Notes lines and an "Extra jobs this month" block with blank tick lines. |
| **Checklist** | Two columns. Distinctive category headings (icon tile, name, count). Grouped tasks with large tick boxes and notes. Optional blank lines per group, plus an "Our extra tasks" block. Empty boxes by default. |

### 3.7 Privacy on paper

- No raw incomes by default.
- No promotion of any kind.
- No tracking pixels or remote images.
- The footer shows only the clean tool URL (no query strings).
- "Entries were processed in your browser." on every printable.

### 3.8 Browser findings to carry into implementation

- `@page` margin boxes (`@bottom-left`, `@bottom-right` with
  `counter(page)`/`counter(pages)`) work in current Chrome. **Custom properties
  don't reach margin boxes**, so the footer text goes in a small inline
  `@page` rule per tool (CSP allows inline styles).
- Firefox and Safari support for margin boxes must be tested. The fallback is
  an in-flow footer line at the end of the document.
- `print-color-adjust: exact` overrides the "Background graphics" setting in
  Chrome, so robustness must be tested with it forced to `economy`.
- `thead { display: table-header-group }` repeats correctly;
  `tfoot { display: table-row-group }` prints the total once.
- Use CSS `@page` margins with CDP/print margins at 0 for reproducible PDFs.

### 3.9 Print tests for implementation (Playwright, A11)

For each tool, print a fixture through Playwright's `page.pdf()` in A4 and
Letter, in colour and ink modes, and with backgrounds off. Assert:

- page-count ceilings (3.5);
- no element overflowing the printable width;
- footer URL present;
- no `.store-badge`, price or trial text in print media;
- no text below 7.5 pt.

Keep reference PDFs out of git unless they're small, and render them in CI.

---

## 4. Analytics: interface only, disabled

Requirement: prepare interfaces for future privacy-safe tool events, but
don't enable new analytics or change privacy policies.

- **Current state, unchanged:**
  - `src/analytics.js` loads cookieless Vercel Web Analytics with
    GPC/DNT/opt-out guards and URL scrubbing;
  - `trackStoreClick` only tracks placements `hero`, `final` and `campaign`.
  - Tool placements (`tool-bridge`, `tool-end`) stay outside that allowlist,
    so tool-page store clicks are **not** tracked. Keep it that way.
- **Interface to add in the framework** (a no-op until separately approved):

  ```js
  // src/js/ui/tool-events.js: the only module tool code may call.
  // Disabled: emit() returns without doing anything while ENABLED is false.
  const ENABLED = false; // changing this needs founder approval + privacy policy review
  const TOOLS = ['rent-split', 'bill-split', 'expense-split', 'chores-checklist', 'cleaning-schedule', 'chore-chart'];
  const EVENTS = ['tool_calculated', 'tool_printed', 'tool_csv_downloaded', 'tool_copied', 'tool_bridge_viewed'];
  export function emit(tool, event) {
    if (!ENABLED) return;
    if (!TOOLS.includes(tool) || !EVENTS.includes(event)) return;
    // Future: window.EqualizeAnalytics?.trackToolEvent(tool, event) with the
    // same isEnabled() / opt-out / GPC / DNT guards as store events.
  }
  ```

- **Rules for any future enabling:**
  - Enumerated values only. Never amounts, names, incomes, counts, free text,
    URLs with queries, or device signals.
  - At most two properties per event (fits the current Vercel plan).
  - Same opt-out and GPC/DNT guards.
  - Privacy Policy updated first.
  - Separate approval.
- **Tests now:** the existing "store-placement allowlist unchanged" test stays.
  Add a test that `tool-events.js` has `ENABLED = false` and makes no network
  or storage calls.

---

## 5. Component scope: only what the first six tools need

Build these in Phase 1, from proposal §10.8, trimmed to the first six tools:

| Group | Components |
| --- | --- |
| Shell | base / hub / tool layouts, header (with "Get the app" variant), footer, skip link, breadcrumb, page header, promise strip, privacy notice, noscript notice |
| Discovery | tool card (icon + capability tags), category section, chip links |
| Form | step (fieldset), field (text, number, money with currency select, select, date), radio cards, checkbox list, repeatable rows, more options, action bar, error summary, inline error, confirm dialog (Start over / Remove with references) |
| Result | result panel with focus target, status and stale banner; result nav; summary tiles (person + total); responsive data table; transfer list (settlement); agenda list (cleaning, chores); worked example; callout |
| Output | export bar (print, ink-saving toggle, CSV, copy); print layer (section 3); tool-events no-op (section 4) |
| Conversion | app bridge card (after result), app section, store badges (new tab on tool pages) |
| Content | FAQ (existing pattern), related tools |

**Not now** (no speculative work):

- the guide layout, key points, table of contents and inline tool card
  (Phase 4, when guides are approved);
- hub search;
- calendar grid views (the agenda list is the primary view);
- category landing pages;
- OG image generator (A13);
- the component gallery beyond what's needed to review Phase 1.

---

## 6. Parity and regression protection

- W03's parity test pins 36 files byte-identical to `4f24a43`.
- **Phase 1–2:** relax the test to "these 36 files unchanged; new files
  allowed only under `/tools/`, `/css/`, `/js/`" (and `/guides/` when
  approved).
- **Phase 3** changes the homepage (A5, A6, 2.1), the header and footer.
  Re-baseline **only those deliberately changed files**, in a reviewed commit
  that lists them and says why. Every other file stays pinned.
- Behavioural tests stay in place: pricing gate, campaign `/v/` handling,
  `/join/` and `/challenge/` referral pages, store links and analytics
  placements, CSP and security headers.

---

## 7. Open questions for the founder

| # | Question |
| --- | --- |
| Q1 | Homepage order: Screenshots before or after Pricing? (Board: Features, Screenshots, Pricing.) |
| Q2 | Footer tagline: keep "Your household, in balance." or align it with "Make household life fairer."? |
| Q3 | Should household-core checklist group labels ("Food & shopping") be renamed to match the site taxonomy? That's a Codex core change. |
| Q4 | Grey the logo in ink-saving prints? *(W04-P03 brief: yes. Shown in `prototypes/w04-print-v2/`.)* |
| Q5 | Bills printout: make printing the income-share percentages optional? *(W04-P03 brief: yes, optional and off by default. Shown in `prototypes/w04-print-v2/`.)* |

---

## 8. Handover for the next Claude session

### 8.1 Where things are

- **Repository:** `equalize-website`.
  - Branch `w04/design-proposal`, two local commits on top of W03 `b3e2f2b`.
  - Not pushed.
  - `debug.log` in the root is untracked and not ours: leave it alone.
- **Docs:** this file (decisions, override) and `w04-design-system-ia.md`
  (full proposal, background).
- **Boards:**
  - `prototypes/w04-design/index.html` (web);
  - `prototypes/w04-print/index.html` (print);
  - `prototypes/w04-print-v2/index.html` (print refinement, W04-P03; see
    `w04-p03-printable-refinement.md`).
- **Codex cores (read-only, done; don't re-implement):**
  - Financial core: worktree `../equalize-financial-core`, branch
    `w06/financial-core` (`ef58052`), `prototypes/financial-core/src/index.mjs`,
    version `financial-core/1`.
    - Exports `splitRent`, `compareBills`, `settleExpenses`, `parseMoney`,
      `formatMoney`, `allocateEqual`, `allocateWeighted`,
      `currencyPrecision`, `defaultCurrency`.
    - Amounts are BigInt minor units, wrapped in result envelopes
      `{ ok, version, value, warnings }` or
      `{ ok: false, errors: [{ code, path, message }] }`.
  - Household core: worktree `../equalize-household-core`, branch
    `w06/household-core` (`9f0b93a`), version `household-core/1`.
    - Exports `getCatalogue`, `createChecklist`, `getChecklistPrintModel`,
      `generateCleaningSchedule`, `generateChoreChart`, `calculateWorkload`,
      `addDays`, `weekday` and others, with the same envelope pattern.
  - Proposal §14.3 said Claude would own the money core. **Superseded:** Codex
    built both cores. The framework only consumes them through adapters.

### 8.2 Rebuilding the print board

```
cd prototypes/w04-print
node build.mjs     # pages/*.html from the cores (needs both worktrees beside this repo)
node render.mjs    # pdf/*.pdf, png/*.png, pdf/manifest.json via headless Chrome (CDP, no deps)
node board.mjs     # index.html from the manifest
# ONLY=rent-a4,bills-a4 node render.mjs  re-renders selected jobs
```

Requirements: Node 24 (built-in WebSocket) and Chrome at the default Windows
path, or pass the path as the first argument.

### 8.3 Before starting implementation

1. Confirm that W03 Preview verification is complete. It was not confirmed
   during W04.
2. Get explicit approval to start Phase 1, since the scope override deferred
   it.
3. Get answers to Q1–Q5, or proceed with the board's defaults and flag them.

### 8.4 Phase 1 plan (no existing page changes)

1. **Tests first:**
   - relax parity per section 6;
   - add Playwright and axe-core as dev dependencies (A11; the CI lockfile
     must still work on Linux, see W03 commit `b3e2f2b`);
   - add the button-contrast test (2.2).
2. **Tokens and CSS:**
   - `src/css/tokens.css` (existing tokens, ★ tokens, category accents,
     member colours);
   - `src/css/content.css` (section 5 components);
   - `src/css/print.css` (port of the prototype).
3. **Layouts and partials:** `base`, `hub`, `tool`; header variant with "Get
   the app"; footer driven by released categories.
4. **Component macros** (section 5) and `src/js/ui/` modules: form state,
   errors, repeatable rows, disclosure, announce, export and print-mode
   toggle, confirm dialog, unsaved-work guard (A10), `tool-events.js`
   (disabled).
5. **Core adapters:**
   - agree with Codex how the cores move or are imported into
     `src/js/core/` (move, not copy; Codex approves);
   - adapters map `{ code, path }` errors to `f-<path>` fields and the tool's
     `messages.js`.
6. **Tool template folder** and a dev-only component gallery, excluded from
   the production build.
7. **Exit:** `npm test` green, gallery reviewed, keyboard and screen-reader
   pass, print tests (3.9) on fixture pages.

### 8.5 Parallel integration plan

| Track | Owner | Depends on | Output |
| --- | --- | --- | --- |
| Framework (layouts, CSS, ui, print, tests) | Claude | Phase 1 approval | Tool template, component macros |
| Financial tools (rent, bills, settlement) | Claude, wiring only | Framework + financial core | Three tool folders using the core unchanged |
| Household tools (checklist, cleaning, chore chart) | Codex | Framework + household core | Three tool folders |
| Core changes | Codex | — | Versioned core releases; the framework pins a version |
| Integration (homepage band, nav, footer, sitemap, OG) | Claude | P2 done, founder approval | Phase 3 change with targeted re-baseline |

Rules:

- One owner per shared file.
- Interface changes go through a reviewed foundation change.
- Each tool touches only its own folder plus front matter.
- Order: rent + checklist first (P2), then bills + cleaning, then
  settlement + chore chart.

### 8.6 Things not to do

- Don't enable analytics events.
- Don't change the Privacy Policy.
- Don't add store-click placements.
- Don't add promotion to printouts.
- Don't show empty categories, unreleased tools or Guides navigation.
- Don't move currency into "More options".
- Don't use class-prefixed link resets.
- Don't push, merge, publish or deploy without approval.
