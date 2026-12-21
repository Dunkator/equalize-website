# First Apartment Checklist preview checkpoint

21 December 2026 · `w06/first-apartment-checklist` · local review only

Both pages are at `release.status: preview`. The common base is `w05-parallel-base-3` at `2b5255687a411594bb80378e9cb32aa16754c450`. The tested implementation head is `63088aa8ffacb328bbe6b8c87333b93f00989202`. The following commit adds this record alone. No shared changes, publications, branch merges or deployments.

## Review paths

- `src/tools/first-apartment-checklist/` contains `index.njk`, `guide.njk`, `tool.js`, `model.js`, `messages.js`, `csv.js`, `print-model.js` and `tool-print.css`.
- `tests/e2e/tools/first-apartment-checklist.scenarios.cjs` and `tests/e2e/tools/first-apartment-checklist.spec.cjs` exercise the real UI.
- `docs/w06-first-apartment-checklist.md` is this handover.

## Behaviour and acceptance

| Cases | Inputs and observations |
| --- | --- |
| P04 C6, A01 | Use the version-checked apartment entry and existing foundation coverage. First build has 10 items and 5 setup tasks. No profile gives 38 Essentials or 106 Comprehensive, unique by catalogue source. |
| A02 | Profiles affect suggestions only. Furnished solo Essentials has 37 entries, unfurnished shared Comprehensive has 100, furnished family Comprehensive has 98. A selected microwave survives changing to furnished, adding the applicable set twice and returning to unspecified. Search and browse use the original catalogue. |
| A03, F5–6 | Track priority, kind, source, creation order and status separately from the validated fields. Household create/update checks titles across the whole list. Priority groups use a projection through core grouping. Renaming bedding and changing its priority keep its instance and status. Removal discards both. A type change asks before losing an incompatible status. Reset statuses keeps entries. Start over restores the 15 starters. |
| A03, F7–9, F12 | Screen, print and CSV use one validated model. Current statuses print by default. The unmarked option removes status text, counts and ticks. Both print choices and CSV disclose notes. CSV always exports current status with priority, category, item, kind and note. Verified literal markup, NFC, multiline formula-safe CSV, failed-download fallback and clearing after changes. Request, console, storage, cookie, history and metadata checks with GPC and DNT set. New events stay disabled. |
| X01, F10, F13 | Axe on guide, starter, profiles, empty, error, editor, editor error, result, stale and confirmation at 320 and 1280 px. Keyboard recovery, native status names and focus, no-JS education, 320–1280 reflow including a 400% equivalent viewport, separate 200% text and spacing overrides. A first run caught an incorrect empty-list summary target. Fixed the field ID and repeated the suite. |
| F15 | Duplicate title across categories, colliding suggestion, 101/61/241 characters, valid boundary text and 200/201 entries. Failed additions are atomic and editor text remains editable. |
| F1–4 | Monetary fixtures do not apply. |

## Verification

Windows, Node 24.14.0, local ports 4550 and 4551, evidence 4552. No competing processes stopped. The coordinator installed the locked dependencies. Unit and targeted runs used the normal minified build. The shared wrapper serialised the full run and evidence using the machine-wide directory lock.

| Check | Result |
| --- | --- |
| `npm.cmd test` | 330 passed, no failures or skips. See `.local/apartment-unit.log`. |
| `node scripts/build-e2e.cjs` and local Playwright CLI on this spec with `--workers=2` | 57 passed, 12 engine skips, no failures. See `.local/targeted.log`. Only Chromium supports the 6 PDF journeys. |
| `node ../w06-parallel-coordination/.local/checkpoint.cjs first-apartment-checklist` | Full Playwright suite at 4 workers passed 408 with 39 skips and no failures. See `.local/suite-1797880449081.log`. Evidence generation completed. |
| `git diff --check w05-parallel-base-3 HEAD`, path list and `node scripts/check-ownership.cjs w05-parallel-base-3 HEAD --owner codex --tool first-apartment-checklist` | Restricted to the paths above. |

The separate local release rehearsal checked both reciprocal links, canonical addresses, tool and guide hubs and sitemap. BreadcrumbList and WebApplication on the tool, BreadcrumbList and Article on the guide. Preview remains noindex and production excludes both pages and modules.

Rehearsal gzip level 9 in bytes gave HTML 8,830, screen CSS 10,422, print CSS 5,855, JS excluding cores 18,562/40,960 and including cores 32,818/71,680. Each engine requested 32 scripts totalling 18,569 and 32,846 bytes respectively at default gzip. No unrelated Batch 2 catalogues, financial core, calculations module or aggregate.

## Direction B proposal for print review

Portrait, two columns, phase colours with headings and icons, neutral category view, 5.4 mm boxes and about 7.4 mm between writing lines. Checked means already owned or arranged, also spelt out per entry. The moving date is a write-in line. Long cards repeat group headings. Notes wrap as prose. The personal entries stay off the public page metadata and running furniture.

| Fixture | Proposed ceiling on each paper size | Chromium A4 / Letter sheets |
| --- | --- | --- |
| Unmarked starter or current five-status example, 15 entries | 1 | 1 / 1 |
| Essentials, 38 | 2 | 2 / 2 |
| Comprehensive, 106 | 5 | 4 / 4 |
| Category view, 39 with one maximum-length title, category and note | 3 | 2 / 2 |
| Maximum count, 106 suggestions and 94 custom boxes | 8 | 7 / 7 |

Measured in colour, ink-saving and forced economy with backgrounds off. These targets apply only to the listed examples. A 200-entry list with a long note on every row can use more pages.

Find the ignored evidence at `.local/review/first-apartment-checklist/index.md`. The 48 files comprise 12 screen images (1280 and 375 px), 12 print views and 24 PDFs. For page breaks see `pages/print-moving-letter-colour-1.png`, `pages/print-long-letter-colour-2.png` and `pages/print-comprehensive-letter-ink-4.png` under that directory. Poppler rendered 68 page images. PDFium verified numbering, public URL, content and continuation text on all 68 pages and all 94 custom box labels in each maximum PDF.

Spot checks of rendered pages covered all six examples, including the two Essentials pages, unmarked boxes, the longest note and end sheets. No visible clipping or isolated headings in that sample. Poppler warned about Type 3 glyph bounding boxes, with no visible missing marks in the sample. The 200-entry fixture uses sheet seven for the optional 12 write-in rows and endnote alone. Review that trade-off with the print owner. The page counts assume extra lines enabled.

Extra writing lines are optional. Keep them selected by default as in the approved household checklist so the starter includes useful writing space on its single sheet. With “Extra writing lines” unchecked, a separate Chromium run of the same 200-entry fixture used **six pages** on both A4 and Letter, retaining the endnote.

## Before release

- Claude to review integration, privacy, accessibility, copy and print. Confirm the proposed ceilings, the organisation hub order and the guide wording. Keep the approved `chores-checklist` bridge for this preview. Review its fit for moving in with the product owner before release. No new bridge copy or change request.
- Add registered links to Household Bills Calculator, Monthly Bill Tracker and Printable Shopping List once those IDs are on the common branch. Check reciprocal links again on the combined build.
- Keep combined regressions, Linux CI, protected Preview, real Safari and iOS, NVDA, VoiceOver, actual browser zoom and print dialogues, physical A4/Letter paper and founder review open. Release and genuine publication dates belong to the integrator following separate authorisation.
