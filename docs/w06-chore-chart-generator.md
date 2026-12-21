# Chore chart generator preview checkpoint

21 December 2026. Local branch `w06/chore-chart-generator` from `w05-parallel-base-3`, `2b5255687a411594bb80378e9cb32aa16754c450`. Implementation `6314d96d59913dfca03dd6255b512489d96a52fd`. The following record commit adds only this file.

## Delivered for integration review

- `src/tools/chore-chart-generator/` contains `index.njk`, `guide.njk`, `tool.js`, `model.js`, `messages.js`, `result.js`, `csv.js`, `print-model.js` and `tool-print.css`.
- `tests/e2e/tools/chore-chart-generator.scenarios.cjs` and `tests/e2e/tools/chore-chart-generator.spec.cjs` drive the public interface.
- `chore-chart` and `how-to-rotate-household-chores` remain preview. No shared files, application changes, release actions or new CRs.
- P01 C4 gives the title and intent. Used “Chore chart generator” as H1. For founder review the description appends “Print up to four weeks or download a CSV.” to reach the validator minimum. The chores checklist and guide links resolve on release. Add “Plan cleaning dates” once the cleaning schedule is registered. The existing feature section and approved bridge are linked.
- Sunday for en-US and Monday otherwise, with an explicit selector. The core supplies the week boundary and all dates. The weekly table uses `layoutWeeks`, `dataTable` and `revealCalendar`. The agenda lists every occurrence in the selected week and person view. CSV and printed sheets always cover the full chart. Generic labels are optional in both and apply only to owner names.
- Draft member removal with dependencies requires confirmation. A missing fixed or sole eligible owner requires a new agreement before generation. Each new task takes the next assignment index. The identity sequence outlives a reset, while a fresh rota starts at index zero. Workload summaries come from the household core for each week and the full chart.

## Checks at this checkpoint

Node 24.14.0 on Windows, `EQUALIZE_E2E_PORT=4520` with 4521 for dev, `EQUALIZE_EVIDENCE_PORT=4522`. Logs in ignored `.local/`.

| Command | Result |
| --- | --- |
| `npm.cmd test` | 330 pass, no failures or skips, `node.log` |
| `node scripts/build-e2e.cjs` | Production and dev builds passed |
| `npx.cmd playwright test tests/e2e/tools/chore-chart-generator.spec.cjs --workers=2` | 57 passed, 0 failed, 6 Chromium-only PDF skips across Firefox and WebKit, `own.log` |
| Same command with `--project=chromium` after adding initials for up to three people and scoping all print rules to `data-tool` | 21 passed, 0 failed or skipped, `final-chromium.log`. Closed the two verified local test servers after test completion when sandbox teardown stalled. |

H1–H8 cover ordered rotation, named overrides, exclusions, daily continuity, solo ownership, eligibility errors, display sorting and 70-minute totals. Also checked fixed mode, leap day, boundary adjustments, all horizons, duplicate names, same chore in two rooms, partial estimates, strict minutes and limits. The initial H2 expected-data typo was corrected to C/B then C/C per P01.

F5–F8 and F10–F15 cover invalidation, references, hostile text, CSV bytes, failed download fallback, requests and storage, no-JS education, keyboard and reflow. Axe found no violations at 320 and 1280 in starter, dialog, errors, result, stale, reset and guide states. Tested 200% text and a 320 CSS pixel viewport equivalent to 400% desktop zoom. F9 remains in shared framework verification. F1–F4 money fixtures do not apply.

Release rehearsal via `tests/helpers/builds.cjs` and `tests/helpers/framework.cjs` confirmed reciprocal links, hubs, canonical URLs, sitemap and BreadcrumbList with WebApplication or Article. No CSP, JSON-LD or link issues. Production excludes both pages and modules. Only household core modules requested. Rehearsal gzip bytes were 9,351 tool HTML, 4,783 guide HTML, 6,067 combined print CSS, 8,789 tool-specific JS, 23,033 JS excluding cores and 32,391 including cores.

## Paper and remaining gates

Chromium A4 and Letter landscape, colour, ink and forced economy. The six-task mixed and twelve-task five-person examples each fit four weeks on four sheets. The one-week 100-task, 20-person generic case uses 15 sheets with repeated keys. Reviewed rendered print layouts in `.local/mixed.png`, `long.png`, `maximum.png` and `last.png` and the screen in `.local/screen.png`. Development PDFs are in `.local/` with scenario and paper size in the filename. Tests check orientation, counts, type floor, overflow, boxes, keys, context and totals. Long labels reserve extra rows. Unusually wide glyphs and printer margins may change pagination.

## Coordinator verification

At ef203a5 I ran `npm.cmd run test:e2e -- --workers=4` under the machine-wide
lock. 408 passed, 33 skipped, 0 failed. The suite log is
`.local/suite-1797880604770.log`. Then `node scripts/review-evidence.cjs chore-chart-generator`
produced 28 files listed in `.local/review/chore-chart-generator/index.md`.
All 12 PDFs have the expected 4, 4 and 15 sheets in each combination of
paper and colour mode. I checked the rendered first week and last continuation
sheet, including initials, owner labels, the fixed symbol explanation and
tallies. The independent rehearsal confirmed the budget figures above,
the shared calendar import, two-way links and production exclusion. A separate
mixed-roster journey returned 60 jobs and 60 CSV rows across four weeks.

Ready for Claude’s integration, accessibility, privacy and print review.
Combined Linux CI, protected Preview, real Safari/iOS, NVDA, VoiceOver,
browser print dialogue, physical paper and founder review remain separate gates.
