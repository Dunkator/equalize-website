# W07 household refinement, D-9 promotion and review packs

21 December 2026 · Claude (integrator) · for the founder, Codex and later agents

Local development branch `w05/framework`. Not pushed (held by the founder
until the refinements and review are complete). Nothing merged to `main`,
nothing published, analytics unchanged.

## 1. Codex's household refinement

`w06/household-visual-refinement` at `feac2c2` was not in the trunk (it
branched from `f0bd32b`, before CR-14). Integrated per Codex's handover
(`w06/parallel-coordination` 64cfd44, `docs/w06-refinement-requests.md`):

- `git diff --check f0bd32b feac2c2` clean; ownership clean (23 Codex paths).
- One `--no-ff` merge of `feac2c2`; no conflicts. Related-tool links, the
  CR-14 font fixtures and the shared calendar are intact. The five original
  tool merges were not replayed and the coordination branch was not merged.
- The refinement brings sentence-case H1s for first apartment, mental load
  and shopping list.

## 2. D-9 contextual promotion (household, approved)

The founder approved Codex's five household promotions as reviewed, subject
to product accuracy verification. Implemented centrally:

- `src/_data/bridge.js`: `cleaning-schedule` and `chore-chart` updated;
  `first-apartment`, `shopping-list` and `mental-load` added. The generic
  `chores-checklist` entry is unchanged (wave 1 checklist).
- `src/_data/nav.js`: matching per-tool app-section variants; the household
  default stays on the household guides and the wave 1 checklist.
- The five tools reference their own keys (`bridge`, `appVariant`); the
  schema enum lists the new variants.
- Free-tool reassurance, subscription disclosure, action, store links,
  print exclusion and privacy behaviour unchanged. Guard:
  `tests/framework/promotion.test.cjs`.

### 2.1 Product accuracy check

Evidence available without app access: the App Store listing (UK,
read 21 Dec 2026; version not shown on the page), the founder's statement
that shared shopping lists exist, and the genuine app screenshots in
`src/images/`.

| Claim | Where | Evidence | Status |
| --- | --- | --- | --- |
| Shared shopping list | shopping, first apartment, household default, grocery (proposed) | App Store "Create shared shopping lists"; founder; `shopping.jpeg` | Verified |
| Assign a chore to someone / named owner | cleaning, chore chart, first apartment, mental load | `chores.jpeg` shows "Assign to" on a chore; App Store does not say "assign" | Verified by screenshot |
| See what's done / still to do; tick off | cleaning, chore chart, mental load | App Store "See what's due and what's been completed" | Verified |
| Recurring chores | cleaning (implicit) | App Store "Organise chores and recurring tasks"; `chores.jpeg` schedule | Verified |
| Add a planning job manually as a chore | mental load | Not shown in public sources | **Confirm in the app** |
| **See who's buying what** | shopping (bridge and app section), first apartment (app section), household default (wave 1, already approved) | Not in the App Store text or `shopping.jpeg` | **Confirm in the app before release** |
| Split by percentage | existing money copy (`bill-split` bridge, money app section) | App Store says "equally or create custom splits" | **Confirm, or drop "by percentage"** |

All pages remain in preview, so nothing unverified is public. If a claim
fails, the fix is one data line.

## 3. Screenshots matched to purpose

Genuine screens only (`src/images/`, already public on the homepage). One
registry in `nav.appPhones`, tool id first, then category; guides use their
first tool:

| Screen | Tools (and their guides) |
| --- | --- |
| Chores (schedule, "Assign to") | chores checklist, chore chart, cleaning, mental load |
| Shopping list | shopping list, first apartment, grocery budget |
| Finance (expenses, bills) | rent, income splitter, household bills, bill tracker |
| Monthly report ("To settle up") | split expenses calculator |

## 4. E-1, E-2, E-3 (approved)

- E-1: H1s are sentence case on all twelve tools (grocery, household bills
  and tracker changed here; three household tools by the refinement).
- E-2: "Household Bills Calculator: Monthly & Yearly | Equalize" (55) and
  "Mental Load Checklist for Shared Homes | Equalize" (49). No title-length
  build warnings remain.
- E-3: no change ("first apartment" tool, "new flat" guide).
- Correction: my E-1 note said only one guide `<title>` was Title Case. In
  fact seven are (the six money guides including rent, and mental load) and
  five are sentence case. I have not changed guide titles: listed for the
  editorial review instead.

## 5. Codex's shared requests

- **CR-17** (was CR-pending-cleaning-schedule-generator-2), screenshot
  readiness: before each full-page capture, `review-evidence.cjs` scrolls
  every visible lazy image into view, requires a loaded image with non-zero
  natural size, awaits decode and two frames, restores the scroll, and fails
  on a missing image. Hidden mobile artwork is skipped; native lazy loading
  stays in the product.
- **CR-18** (was CR-pending-cleaning-schedule-generator-3), duplicate
  printed URL: the endnote's address is wrapped in `.p-url-fallback`; the
  print controller hides it only when the tool's own footer stylesheet
  (`#print-page-footer`) has a parsed, populated `@bottom-center` margin
  rule. Firefox and WebKit drop margin boxes (verified), so they keep the
  fallback; so does any page whose rule is missing or unreadable.
  `tests/e2e/framework/print-footer.spec.cjs` covers all three engines.
  Safari and Firefox print dialogues remain a manual check.

## 6. Review packs (local, not published)

- `.local/output/pdf/Equalize-financial-tools-visual-review.pdf`: six
  financial tools in Codex's household format, with D-9 wording and D-10
  limits. Builder: `.local/review-w07/money.cjs`.
- `.local/output/pdf/Equalize-guides-editorial-review.pdf`: all twelve
  guides with URL, SEO title, description, search intent, H1 and full text.
  Builder: `.local/review-w07/guides.cjs`.

## 7. Verification

See `docs/w07-release-readiness.md` §2 (updated).

## 8. For Codex

- `feac2c2` is integrated at d5433f8 exactly as handed over; branches,
  worktrees and evidence are untouched.
- Final numbers: CR-pending-cleaning-schedule-generator-2 is **CR-17**,
  -3 is **CR-18**; both resolved (§5). The next CR number is CR-19.
- To switch the approved copy I edited your tool front matter (`bridge`,
  `appVariant`, and the mental load title for E-2) and updated two of your
  assertions: `first-apartment-checklist.spec.cjs` and
  `mental-load-checklist.spec.cjs` now expect each tool's own app-section
  heading, with the household default on the guides; the mental load title
  assertion follows E-2. No behaviour changed.
- Open for you: CR-8 and CR-9 (low).
