# Printable shopping list preview

21 December 2026. Branch `w06/printable-shopping-list`. Base `w05-parallel-base-3` at `2b5255687a411594bb80378e9cb32aa16754c450`. Implementation `e5a08d9551f1ce621b709c14b357778959709b70`, followed by result spacing and an overlap check at `95819c5a5b2cf8ae906c9618ee58208dea2f4113`. The follow-up commit adds this review record only. Both routes are preview-only.

- `/tools/printable-shopping-list/` uses tool ID `shopping-list` and the P04 C5 metadata.
- `/guides/how-to-organise-a-grocery-list/` uses guide ID `how-to-organise-a-grocery-list`. Its example combines quantities for two dinners before a cupboard check. The contextual card and reciprocal method link follow release visibility.
- Changes are confined to `src/tools/printable-shopping-list/` (index, guide, tool, model, messages, CSV, print model and print CSS), `tests/e2e/tools/printable-shopping-list.{scenarios,spec}.cjs` and this record. No core or framework edits, dependencies, deployment or remote operations.

## What to review

Start with an empty list. Add accepts a row and puts focus back on Item. Build also accepts a final typed row, but an incomplete row blocks generation. Nine quick items, search with aliases and two optional starters are independent of purchase ticks. Each category can be opened to edit items. Headings can be added, renamed or removed except permanent Other. When a heading is removed, its future suggestions also go to Other. A collision requires an explicit edit before the move. Counts, CSV and print use the same validated snapshot.

The shopping adapter uses a household identity per item or custom category. It gives each category an internal room scope so the core can enforce duplicates per category while grouping by the actual 60-character caption. The internal room name is the stable ASCII ID, never a truncated caption. The page joins quantity and creation index back by item ID and orders the core groups by active category. No room field appears in the UI or export. The checklist operations used here emit no warnings.

| Requirement | Verification |
| --- | --- |
| P04 S01 | Existing catalogue foundation tests for provenance and integrity. Browser checks cover the shopping-only Batch 2 requests, 207 suggestions, quick items, pagination, household aliases and no matches. |
| P04 S02, F5–6 | Courgette finds Zucchini. A ticked pantry suggestion edited to chilled ravioli retains its ID, quantity and tick across repeated starter requests. Same-name typed matches are retained. Removal and re-addition create a fresh identity. |
| P04 S03 | Both print paths, delayed browser print callback, stale shortcut, current-tick CSV, category order and duplicates, protected Other, blocked moves, cancellation and repair. |
| F7–9, F12 | GPC/DNT journey with hostile literals and CSV formulas. Network, console, metadata, history, cookies, web storage and IndexedDB snapshots. Typed UTF-8 CSV with CRLF and neutral filename. Forced download failure exposes selectable CSV and a subsequent tick or edit clears it. Tool events remain disabled. |
| F10, X01 | Keyboard, dialog focus and errors, contextual tick names, axe through entry, suggestions, editor, errors, result, stale, confirmation and guide at 320 and 1280 px. Reflow including 320 px as the 400% equivalent of 1280, 200% text and text spacing. Full group name in a linked hint for narrow native selects. |
| F11, F13–15 | PDF checks below. No-JS education, release filtering, canonical, 100/40/60 character bounds, 20 categories, unknown categories, 200 items and atomic oversized starters. F1–4 concern money only. |

## Print proposal

Direction B uses two portrait columns, a category hue with icon and heading, 5.4 mm boxes, approximately 7 mm handwriting rows, paired quantity lines, repeated headings, a running tick reminder, public URL, page numbers and local processing note. The blank request supplies headings without items, including during a stale draft. Blank and populated controls share the ink preference. The current-tick print option never changes CSV.

| Local Chromium example | Proposed maximum pages | Observed A4 / US Letter in colour, ink and forced economy |
| --- | ---: | --- |
| Blank, 11 headings and 38 writing rows | 1 | 1 / 1 |
| Weekly, 19 items in six groups | 1 | 1 / 1 |
| Long, 52 entries under one heading | 2 | 2 / 2 |
| Maximum, 200 × 100-character names and 40-character quantities made deliberately wide | 25 | 25 / 25 |

These are proposed fixture budgets, subject to design review. Long captions, custom headings, fonts and printer margins can change pagination. The A4 long fixture fits its 52 purchases on page one and uses page two for extra writing lines and the endnote. Letter continues purchases on page two. For the extreme case the priority is legible, complete values.

The extra targeted run wrote 24 PDFs in `.local/shopping-proofs/`. PDFium checked page numbers, the running title, the tool address and privacy endnote across 174 pages. All six extreme PDFs retained the 200 unique item numbers, every repeated W in their names and the long quantities. Both colour contact sheets and representative pages were inspected, including the blank ink and backgrounds-off versions. The separate blank examples are copied alongside the evidence because the shared collector expects a generated result.

## Local verification

Node 24.14.0, test ports 4540 and 4541, evidence 4542. The shared heavy-run lock was taken by the coordinator wrapper for the full suite and evidence only.

| Command | Result |
| --- | --- |
| `npm.cmd test` | 330 passed, 0 failed, 0 skipped, 0 todo |
| `node scripts/build-e2e.cjs` then `node node_modules/@playwright/test/cli.js test tests/e2e/tools/printable-shopping-list.spec.cjs --workers=2` | 55 passed, 0 failed, 8 skipped. PDF generation is Chromium-only. Set `EQUALIZE_SHOPPING_PROOFS=1` to retain the 24 PDFs. |
| `node ../w06-parallel-coordination/.local/checkpoint.cjs printable-shopping-list` | 406 passed, 0 failed, 35 skipped at `e5a08d9` with four workers. The final spacing change was checked in the targeted suite and a fresh locked `evidence` run. The 375 px result now leaves a clear gap below the final quantity. Combined regression belongs to the coordinator. |
| `git diff --check w05-parallel-base-3 HEAD` and `node scripts/check-ownership.cjs w05-parallel-base-3 HEAD --owner codex --tool printable-shopping-list` | Clean whitespace and ownership scoped to this tool |

Local logs are `.local/unit.log`, `.local/spacing.log` and `.local/suite-1797881492996.log`. Earlier runs caught a stale editor reference after ticking, a Letter endnote spilling to another sheet and pointer focus on cancelled removal in WebKit. These were fixed before the checkpoint. The first evidence review caught the last quantity crowding the Clear all ticks button. The shared field and action containers restore spacing and the reflow check now tests for overlap.

Rehearsal verified production exclusion, hub and sitemap discovery, canonical and reciprocal links. Structured data includes BreadcrumbList on both, WebApplication on the tool and Article on the guide. Minified gzip measurements in bytes were 19,179 excluding cores and 34,336 including cores (limits 40,960 and 71,680). The tool's own modules were 7,808, HTML 8,623, print CSS 5,785 and screen CSS 10,422. The browser loaded the shopping catalogue and validation only from Batch 2.

## Handover

- Evidence is under `.local/review/printable-shopping-list/`. Start with `index.md`, `screen-tool-375.png`, `screen-weekly-1280.png`, `screen-guide-375.png`, `print-weekly-a4-colour.pdf`, `print-long-letter-ink.pdf`, `print-blank-a4-colour.pdf` and `print-blank-letter-ink.pdf`.
- Integrator to add release-filtered related IDs `grocery-budget` and `first-apartment` when registered. Household app section uses the framework default. The coordinator assigned `chores-checklist` as the approved temporary bridge for preview. Before release, replace it with approved shared-shopping copy in the centrally owned bank and review the shopping category introduction. No shared change request needed for this preview.
- Request Claude’s independent technical, privacy, accessibility and print review. Outstanding checks include combined regression, Linux CI for this branch, protected Preview, real Safari/iOS, interactive 400% browser zoom, NVDA, VoiceOver, print dialogues and physical sheets. Founder review and release authorisation remain separate.
