# W07 release readiness: twelve tools

21 December 2026 (updated late evening) · Claude (integrator) · for the founder, Codex and later agents

Local development branch `w05/framework` at **ffae34b** (code), not pushed:
the founder has held pushes until the refinements and review are complete.
Origin is at 072f1c7. Nothing merged to `main`, nothing published, no
production change, analytics off. All twelve tools and guides are in preview.

**Verdict.** Technically ready for review. Not ready to release: the
product checks (§4.1), the remaining decisions (§5) and the manual checks
(§6) are open, and release needs separate authorisation.

## 1. What is integrated

| Group | Tool | Guide |
| --- | --- | --- |
| Money | Income-based bill splitter | /guides/how-to-split-bills-by-income/ |
| Money | Split expenses calculator | /guides/how-to-split-shared-expenses/ |
| Money | Rent split calculator (wave 1) | /guides/how-to-split-rent/ |
| Money | Household bills calculator | /guides/how-to-work-out-household-bills/ |
| Money | Grocery budget calculator | /guides/how-to-set-a-grocery-budget/ |
| Money | Monthly bill tracker | /guides/how-to-track-monthly-bills/ |
| Household | Household chores checklist (wave 1) | /guides/how-to-make-a-household-chores-list/ |
| Household | Chore chart generator | /guides/how-to-rotate-household-chores/ |
| Household | Cleaning schedule generator | /guides/how-to-plan-a-cleaning-routine/ |
| Household | Mental load checklist | /guides/how-to-share-the-mental-load/ |
| Household | Printable shopping list | /guides/how-to-organise-a-grocery-list/ |
| Household | First apartment checklist | /guides/what-to-buy-first-for-a-new-flat/ |

Records: `docs/w07-household-integration.md` (household merge, CR-11, 12,
14) and `docs/w07-refinement-integration.md` (Codex's refinement, D-9,
matched screenshots, E-1 to E-3, CR-17, CR-18, review packs).

## 2. Verification

| Check | Result |
| --- | --- |
| Node suite (cores, content schema, discovery, gating, rehearsal, budgets, print, ownership, D-9 wiring) | 336 / 336 on ffae34b |
| Browser suite, three engines and lab, in Inter | 1,505 passed, 0 failed, 166 skipped (engine-specific print checks), on ffae34b |
| Accessibility (axe at 320 px on every state and guide; keyboard; 320 px with 200% text; no-JavaScript reading) | Passed inside the browser suite |
| Print (ceilings A4 and Letter, colour, ink, economy; 7.5 pt floor; stale notice; CR-18 footer in all engines) | Passed |
| Privacy (no new network, storage or tracking) | Passed (scanner and source review) |
| Performance (CLS, LCP, largest case; JS budgets) | Passed |
| Production exclusion | The production build has only the six existing pages; no tool, guide or hub |
| Linux CI and protected Preview | Last verified on 072f1c7 (all six jobs green; Preview protected). The new commits are not pushed yet, so CI and the Preview do not cover them |

### 2.1 Earlier CI and Preview (072f1c7)

- CI split per engine: Node; Chromium 4.0 min, Firefox 7.9, WebKit 10.7; lab 0.6.
- Preview `equalize-website-1hh6k1xxs-duncan-scott-s-projects.vercel.app`, protected. Founder check script `.local/preview-check-072f1c7.js` (read-only). After the next push a new Preview and script are needed.

## 3. Review material (local, not published)

- **Financial tools visual review (PDF, 33 pages):** `.local/output/pdf/Equalize-financial-tools-visual-review.pdf`. For each of the six tools: desktop and mobile interface, a populated result, colour and ink-saving printables with page counts, a complex example, and the contextual promotion. Then D-9 wording and D-10 limits.
- **Guides editorial review (PDF, 41 pages):** `.local/output/pdf/Equalize-guides-editorial-review.pdf`. All twelve guides: URL, SEO title and length, description and length, search intent, H1, card summary, then the full text.
- **Gallery:** http://127.0.0.1:4311/ (evidence index) and http://127.0.0.1:4310/tools/ (interactive rehearsal build).
- Codex's household review PDFs: `.local/output/pdf/Equalize-household-tools-visual-review.pdf` and `Equalize-household-refinements-before-and-after.pdf`.

## 4. Contextual promotion (D-9)

**Household (approved, implemented).** Codex's five entries and matching
app-section variants are live on the preview pages: cleaning, chore chart,
first apartment, shopping list and mental load.

**Money (proposed, in the financial review PDF).** Rent, income splitter
and expenses keep their approved wave 1 copy. Proposed for the three
Batch 2 tools, using the shared shopping list you confirmed and App Store
wording:

| Tool | Heading | Explanation |
| --- | --- | --- |
| Household bills | You know what your bills cost. Want to share them fairly? | Log shared bills in Equalize and split them equally or with a custom split. |
| Grocery budget | Your grocery budget is ready. Want to share the shopping too? | Keep a shared shopping list in Equalize and log what you spend on groceries, so everyone can see who has contributed what. |
| Monthly bill tracker | Your bills are scheduled. Want to share them fairly too? | Log recurring bills in Equalize and see what everyone has contributed and who owes what. |

### 4.1 Product checks before release

| Claim | Status |
| --- | --- |
| Shared shopping list; chores with completion; recurring chores; custom splits; household subscription; 7-day trial | Verified (App Store text, founder, genuine screenshots) |
| Assigning a chore to someone | Verified by the genuine chores screenshot ("Assign to") |
| **"See who's buying what"** (shopping list bridge and app section, first apartment app section, household default) | **Not in any public source: please confirm in the app** |
| **"By percentage"** (income splitter bridge, money app section) | **App Store says "equally or create custom splits": confirm, or drop the words** |
| Adding a planning job manually as a chore (mental load) | Confirm in the app |

## 5. Remaining decisions

| # | Decision | Recommendation |
| --- | --- | --- |
| D-8 | Ten new guides' titles, URLs, H1s and descriptions | Use the guides PDF; approve or annotate |
| D-9 (money) | Three Batch 2 money promotions (§4) | Approve as proposed |
| D-10 (money) | Page limits for the six financial tools (financial review, last page) | Approve; each is enforced by the browser tests |
| E-4 | **Guide title case.** Seven guide `<title>`s are Title Case (the six money guides and mental load), five are sentence case. My earlier E-1 note understated this | Sentence case for guide titles, matching their H1s and the household guides. A routine data edit |
| E-5 | **Guide depth.** Household guides run 414–552 words; money guides 924–1,430 | Editorial call. Longer is not automatically better for these intents; consider one more worked example in the chore chart, cleaning and first apartment guides |
| P-1 | The three product checks in §4.1 | Confirm in the app; if a claim fails, I change one data line |

Approved and done: D-7, the household D-9, E-1 (sentence-case H1s), E-2
(shorter titles), E-3 (no change), the household printable designs, and
matched app screenshots.

## 6. Manual checks still required

- NVDA (Windows) and VoiceOver (macOS and iOS) on each tool's form, errors, result, calendar disclosure and export bar.
- Real Safari and iOS; actual 400% browser zoom.
- Firefox and Safari print dialogues, including the CR-18 address fallback.
- Physical printing: colour and ink-saving, A4 and US Letter, one normal and one long sample per tool.
- Protected Preview verification after the next push.

## 7. Risks

- Unpushed: Linux CI and the Preview have not seen d5433f8 or ffae34b. Local suites are green.
- The tracker's mixed portrait and landscape PDF shows a sliver of the next page in the review images; the PDFs themselves are correct.
- Deferred: CR-7 now only for the money Batch 2 keys (needs D-9 money), CR-8 and CR-9 (Codex, low), CR-10 and CR-13 (low).

## 8. Next actions

1. Founder: read the two PDFs; decide D-8, D-9 money, D-10 money, E-4, E-5; run the three product checks.
2. Claude: apply the decisions, re-run the suites, then push the development branch once you lift the hold, and verify CI and the Preview.
3. Codex: CR-8 and CR-9 when convenient; note the two spec edits in `docs/w07-refinement-integration.md` §8.
