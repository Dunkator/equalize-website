# W04-P03: premium printable design refinement

> **Approved by the founder on 21 December 2026: Direction B,** with four
> refinements from the independent visual review: simplify the repeated week
> heading on the chore chart; keep the symbol legend on continuation pages;
> simplify explanatory wording while keeping accurate privacy disclosures
> (including when percentages are explicitly included); use spare space on
> longer checklist pages for extra writing space. The two cleaning formats
> are offered independently, with the monthly overview selected by default.
> Where this document differs from section 3 of `w04-founder-decisions.md`,
> it now supersedes it, as amended by `w05-phase1-decision-review.md` §0.

Status: **design review checkpoint**. Prototype only. Nothing in `src/`, the
calculation cores, analytics or deployment was changed. Not pushed, merged or
deployed. Phase 1 has not started.

- **Review board:** `prototypes/w04-print-v2/index.html` (open it in a
  browser).
- **Previous designs (untouched):** `prototypes/w04-print/`.
- **This document** records the decisions, rules and limits. Where it differs
  from section 3 of `w04-founder-decisions.md`, this is a **proposal awaiting
  founder approval**; the founder decisions still stand until then.

---

## 1. What was asked, and the outcome

The six free-tool printables should be attractive enough that someone might
otherwise pay for them, as one cohesive collection, while staying calm,
branded and practical to print.

| Printable | Outcome |
| --- | --- |
| Rent split | Design kept, spacing refined. One page on A4 **and** US Letter (Letter was two pages). |
| Bills: equal or by income? | Design kept. Income percentages are now opt-in. Privacy note rewritten. One page on A4 and Letter. |
| Settling up | Payments, balances and expenses now look different from each other. The eight-expense example is one page on A4 and Letter (was two on A4). Long lists use an appendix. |
| Checklist | Planner redesign in two directions (A, B). One page on A4 and Letter. |
| Cleaning schedule | Redesigned as a landscape calendar: a one-page monthly overview plus a one-page detailed schedule (was two pages of portrait lists). |
| Chore chart (flagship) | Redesigned in two directions (A, B). One landscape page per week; every week is a complete, branded page. |

**Recommended direction: B** (warmer, more colourful contemporary planner) for
the chore chart and the checklist. Reasons are in section 3.

---

## 2. The collection system

Prototype stylesheet: `prototypes/w04-print-v2/print.css`.

### 2.1 Colour has one job per page

- **People:** chore chart, rent, bills, settling up.
- **Areas of the home:** checklist.
- **How often:** cleaning schedule.
- Page furniture (brand bar, section icons, summary card) uses the two
  category colours only: green for Money & bills, blue for Chores & cleaning.
- Colour is never the only cue. A printed name, initials, an icon, a label or
  a shape always carries the same meaning.

### 2.2 Palette

Eight hues, each with four roles: **strong** (text, icons, tick-box outlines),
**mid** (bars, dots, short rules), **line** (borders) and **tint** (fills).

| Hue | Strong | Mid | Line | Tint | Strong on white | Strong on tint |
| --- | --- | --- | --- | --- | --- | --- |
| Sage green | #2D6A4F | #7DB393 | #B9D6C3 | #ECF5EE | 6.4:1 | 5.7:1 |
| Powder blue | #2C5A8C | #86ABD6 | #BFD3EA | #ECF3FA | 7.1:1 | 6.4:1 |
| Warm peach | #9C4A14 | #E6A47D | #F0CFB8 | #FDF1E8 | 6.2:1 | 5.6:1 |
| Soft lavender | #62479A | #A996D6 | #D4CAEC | #F4F1FA | 7.3:1 | 6.5:1 |
| Muted teal | #0F6B6B | #70B5B1 | #B5D9D6 | #E8F4F3 | 6.3:1 | 5.6:1 |
| Butter yellow | #6F5A00 | #DCC35A | #E9DC9F | #FBF7E0 | 6.7:1 | 6.2:1 |
| Dusty rose | #9B3558 | #DB93AC | #EEC8D4 | #FBF0F3 | 6.9:1 | 6.2:1 |
| Slate | #475467 | #98A2B3 | #CDD4DC | #F1F3F6 | 7.7:1 | 6.9:1 |

- The first six are the hues named in the brief. Rose and slate are added so
  that a seventh and eighth person or area have a colour. **Needs approval.**
- Text colours: ink #1F2937, ink-2 #374151, ink-3 #4B5563, ink-4 #5F6B7A
  (ink-4 is slightly darker than before, so fine print reaches 5.0:1 on the
  table-head wash).
- Every text colour is at least 5.0:1; every strong colour is at least 5.6:1
  on white and on its own tint. Checked by `palette-check.mjs`.
- This palette replaces the member colours in founder decisions 3.3.

### 2.3 Page anatomy

1. **Brand bar:** official logo, "Equalize", a descriptor ("Free household
   tools", "Chore chart" or "Cleaning schedule"), the category on the right,
   and a hairline with a short accent segment.
2. **Title block:** title (24–26 pt), one-line summary, date or period.
   Optional household name as a small label above the title.
3. **Sections:** a heading in small capitals with an icon tile and a hairline.
4. **Notes:** method and privacy as one short paragraph with an icon and a
   bold lead-in (`.note`), not a boxed list.
5. **Endnote:** assumptions on the left, "Entries were processed in your
   browser." on the right.
6. **Footer, on every page** (page-margin boxes): small logo and "Equalize";
   the tool's `equalizeapp.com/tools/...` address and "Made with Equalize's
   free <tool>"; "Page X of Y".
7. **Continuation pages** add a running title at the top ("<title> ·
   continued") and repeat table headings.

No banners, store badges, QR codes, prices, subscription or sales messages.

### 2.4 Type, tick boxes and writing space

- Inter. Body 9.5–10.5 pt. Minimum 7.5 pt. Text is never scaled to fit.
- Names in chore-chart cells: 10.5 pt (9.5 pt for eight-letter given names,
  9 pt for nine letters or more).
- Tick boxes: 6.2 mm on the chore chart (5.8 mm when there are 11 or 12
  chores; 5.6 mm in Direction A) and for "Paid"; 5.4 mm on the checklist
  (5.2 mm in Direction A); on the cleaning schedule 5.4 mm daily circles on
  the calendar, 4.8 mm in the tracker grid and 4.4 mm for individual jobs.
- Write-in lines are about 7 mm apart.

### 2.5 Paper and margins

- A4 and US Letter from the same fluid layout. Paper size is never forced.
- Portrait margins 13/13/16 mm (top/sides/bottom); landscape 10/12/14 mm.
  These are 1 mm tighter than founder decisions 3.5, which is what lets the
  financial pages fit one Letter page.
- Chore chart **and cleaning schedule** ask for landscape through a named
  page. The others are portrait.

### 2.6 Modes

| | Colour (default) | Ink-saving |
| --- | --- | --- |
| Fills | pale tints | none |
| Hues | household palette | all neutral ink |
| Logo | colour | **grey**, in the header and the footer (answers Q4) |
| Bars | member colours | hatched, dotted and lined patterns |
| Meaning | names, icons, shapes, labels | the same |

Both modes still work with "Background graphics" switched off: everything
meaningful is a border, an SVG shape or text.

---

## 3. Directions A and B (chore chart and checklist)

Both use identical example data and the same page structure.

| | A: understated editorial | B: warmer contemporary |
| --- | --- | --- |
| Chore chart title | "Week 1" as a small label, large light date | Bold "Week 1" with the dates beside it |
| Chore chart cells | Coloured dot + name, square boxes, no fill | Tinted, outlined cells in the person's colour, rounded boxes |
| People | Names under thin coloured rules | Tinted chips with initials, job count, minutes |
| Weekend | Double rule, lighter dates | Butter tint |
| Checklist groups | Numbered sections in small capitals, colour only in numerals | A card for each area with its own colour and line icon |
| Ink | Least | Modest (pale tints, no solid blocks) |

**Recommendation: B.** It is the more distinctive and the easier to scan from
a distance, and it does the most for the business objective. Its ink-saving
version is close to A, so restraint is still one switch away. If A's restraint
is preferred, the suggested hybrid is B's layout with A's large date heading.

---

## 4. Per-tool decisions

### 4.1 Rent split

- Kept: total, person cards, share bar, breakdown table, method, agreement.
- Spacing tightened; breakdown rows vertically centred on the name badges.
- **Five or more people:** page 1 is the overview (total, cards, share bar);
  the breakdown, method and agreement start page 2.
- Signature lines use two columns if any name is longer than 16 characters.

### 4.2 Bills: equal or by income?

- **Raw incomes are never printed.**
- **Income percentages are opt-in** (off by default in print and export).
  This answers Q5.
- Privacy note, default: "Incomes and income percentages are not printed. The
  by-income amounts are, and they follow each person's share of household
  income, so a reader could work out how your incomes compare (the ratio),
  but not what the incomes are."
- Privacy note, percentages on: "Each person's percentage of household income
  is printed because you chose to include it. The incomes themselves are not
  printed: a reader can see how your incomes compare, but not what they are."
- Four or more people: the bill table stacks each person's two figures (equal
  above, by income below) so the table stays inside the page.

### 4.3 Settling up

- Payments: a tinted panel, one row each (payer, arrow, recipient, amount,
  "Paid" box).
- Balances: one card per person ("Receives" or "Pays", net amount, paid and
  fair share), labelled "before the payments above".
- Expenses: a numbered ledger with a total row.
- **Ledger rule** (`LEDGER_INLINE_MAX = 10` in `build.mjs`):
  - up to 10 expenses: the ledger prints on the same page;
  - more: an appendix from page 2; page 1 says how many expenses, their total
    and where they are;
  - summary only: allowed as an explicit choice; the page states the number
    and total of the expenses left out. **Nothing is removed silently.**
- "A record only. Equalize's free tools don't send, request or track
  payments." is printed on every settlement.

### 4.4 Chore chart

- One landscape page per week. **Every week** has the brand bar, optional
  household name, "Week N" and its date range as the title, "Week N of M",
  the people with that week's job count and minutes (from the core's
  workload summary), day headers with large dates, the footer and the page
  number.
- Empty days are empty (no placeholder boxes).
- Fixed chores show "every week" under the name.
- "Done this week": a hand tally per person ("__ of 12") and a notes line.
- **Density:** up to 10 chores use 10.2 mm rows; 11 or 12 chores use 8.2 mm
  rows and 5.8 mm boxes. Four or more people: legend chips drop the initials
  and the tally drops the badges.
- **Short names in cells:** the given name; a surname initial is added only
  if two people share a given name. Full names are in the legend.

### 4.5 Cleaning schedule

Two printouts instead of one list. The person chooses either or both.

- **Monthly overview (one page):** a Monday-start month grid. One circle a day
  for the daily routine (the legend lists what it covers and how long it
  takes); a box per weekly or monthly job on its date.
- **Detailed schedule (one page for the standard example):** a tick grid for
  daily routines across the month; weekly jobs with a box per occurrence;
  monthly jobs with their dates; "Time this month" with week-by-week totals;
  ruled space for extra jobs and notes.
- **Frequency is shape + colour + label:** circle (every day), square (every
  week), double square (once this month).
- **Warnings are preserved.** Days over the time guide carry a tag with the
  day's total on the calendar and are listed in "Time this month". Both say
  "Nothing was moved or removed to fit the guide." Jobs the core moved are
  explained in words.
- Rooms and minutes for every job are on the detailed schedule.

### 4.6 Checklist

- Areas of the home each have an icon and a hue (the `AREA` map in
  `build.mjs`).
- Optional household name; if it is absent a line to write it on is printed.
  A "Week of" line is always printed for a handwritten date.
- One blank line per group and an "Our extra tasks" block (six lines) on
  standard checklists; long checklists drop the per-group blanks.
- Two balanced columns. Groups of up to nine tasks never split; longer groups
  may continue in the next column, and a heading never sits alone.

---

## 5. Page counts (measured from the generated PDFs)

Standard examples:

| Printable | A4 | US Letter | Previous design |
| --- | --- | --- | --- |
| Rent split | 1 | 1 | 1 on A4, 2 on Letter |
| Bills | 1 | 1 | 1 on A4 |
| Settling up (8 expenses) | 1 | 1 | 2 on A4 |
| Checklist (15 tasks), A and B | 1 | 1 | 1 on A4 |
| Cleaning: monthly overview | 1 | 1 | no overview |
| Cleaning: detailed schedule | 1 | 1 | 2 on A4 |
| Chore chart (4 weeks), A and B | 4, one a week | 4, one a week | 4 on A4 |

Ink-saving and background-graphics-off versions have the same page counts.

Long examples:

| Example | Paper | Pages |
| --- | --- | --- |
| Rent: 5 people, one shared room, a 27-letter name | Letter | 2 |
| Bills: 12 bills, 4 people | Letter | 2 |
| Settling up: 46 expenses, 5 people (summary + appendix) | A4, Letter | 3 |
| Settling up: 46 expenses, summary only | A4 | 1 |
| Chore chart: 12 chores, 5 people, 4 weeks | A4, Letter | 4, one a week |
| Cleaning overview: 17 routines, six-row month | A4, Letter | 2 |
| Cleaning detailed schedule: 17 routines | A4, Letter | 2 |
| Checklist: 49 tasks, 10 areas | A4, Letter | 2 |

---

## 6. Verification

- **46 PDFs, 85 pages**, generated with headless Chrome's print engine
  (`Page.printToPDF`, CSS `@page` margins, print margins 0): the same engine
  as "Print → Save as PDF".
- **Automatic checks, all passing:** page ceilings; no text under 7.5 pt
  (including SVG labels); nothing wider than the printable area; no
  promotional wording; no income percentages unless switched on.
- **Variants:** A4 and US Letter; colour and ink-saving; "Background
  graphics" off (rendered with `print-color-adjust` forced to `economy`);
  long examples for every tool.
- **Visual inspection:** every one of the 85 pages was rasterised and looked
  at. Problems found and fixed in this pass include long names breaking
  mid-word, wrapped legends pushing a chart to a second page, a marker
  crowding a tick box on Letter, and a calendar frame cut at a page break.
- **Financial accuracy:** figures are the cores' outputs, unchanged; totals on
  the examples were re-added by hand (rent £1,650.00; bills £418.97 both
  ways; settlement payments £317.12 in and out, expenses £1,136.75).
- **Privacy:** no incomes on any page; percentages only on the opt-in
  example; footer addresses carry no query strings.
- **Not done:** nothing was printed on paper; no browser other than Chrome
  was used.

---

## 7. Limits and open points

1. **Other browsers.** The footer, running title and page numbers use
   page-margin boxes, and landscape is requested with a named page. Both must
   be tested in Firefox and Safari, with an in-flow fallback where they are
   missing (as founder decisions 3.8 already says).
2. **Chore chart density.** One page per week is verified up to 12 chores and
   5 people. On A4 that case has no spare room: more chores, or chore titles
   long enough to wrap, will run on to a second page for that week.
3. **Short last pages** remain where the data causes them: the 46-expense
   appendix, the 49-task checklist and the long cleaning schedule.
4. **Core behaviour to confirm.** In the long cleaning example Sunday is not a
   cleaning day, yet the core still schedules daily routines on Sundays (20
   occurrences). The printout follows the core. If daily routines should
   respect excluded days, that is a household-core change.
5. **Controls don't exist yet.** Ink-saving, "include income percentages",
   "summary only" and the A/B direction are separate example pages here.
6. **Greyscale logo.** The grey footer logo is the colour PNG passed through
   an SVG filter. Production should have a real greyscale logo file.
7. **Footer logo sizing.** A margin box can show an image but not size it, so
   the 64 px logo is wrapped in a small inline SVG. Production needs the same
   trick or a correctly sized asset.
8. **Fonts.** The prototype pages load Inter from Google Fonts, as the
   previous prototype did. Production must use the site's own font files.
9. **Generated files.** The PDFs (about 18 MB) are not committed; run
   `node render.mjs` to recreate them. The page images used by the board
   (about 19 MB) are committed.

Decisions needed from the founder:

- Direction A or B (recommended: B).
- Cleaning schedule as two landscape printouts.
- Settlement thresholds, and whether to offer "summary only".
- The two extra hues (rose, slate).
- The bills privacy wording.

---

## 8. Files and rebuild

```
prototypes/w04-print-v2/
  print.css          the collection stylesheet (modes, directions, all six tools)
  build.mjs          builds pages/*.html from core results (presentation only)
  data.mjs           example inputs; standard ones re-exported from ../w04-print
  render.mjs         PDFs, checks, page images, pdf/manifest.json
  cdp.mjs            headless Chrome driver (DevTools protocol, no packages)
  rasterize.ps1      PDF pages to PNG with the Windows PDF renderer
  palette-check.mjs  contrast check for the palette
  board.mjs          writes index.html
  index.html         the review board
  pages/  png/  pdf/ generated (pdf/*.pdf is ignored by git)
```

```
cd prototypes/w04-print-v2
node build.mjs
node render.mjs          # ONLY=rent,chores-b node render.mjs for a subset
node palette-check.mjs
node board.mjs
```

Needs Node 24, Chrome at the default Windows path (or pass its path to
`render.mjs`), Windows (for the page images) and both core worktrees beside
this repository. The cores are imported read-only; nothing is re-implemented.
