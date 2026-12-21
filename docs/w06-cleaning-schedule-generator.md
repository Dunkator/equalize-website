# Cleaning schedule generator · local preview checkpoint

21 December 2026. Branch `w06/cleaning-schedule-generator` from `w05-parallel-base-3` at `2b5255687a411594bb80378e9cb32aa16754c450`. Implementation `19a31757fde5a300a18ac8b494e7347439170e0c`. This record follows in its own commit. No push, merge or publication.

## Scope and review

- `src/tools/cleaning-schedule-generator/` contains index.njk, guide.njk, tool.js, messages.js, model.js, text.js, csv.js, print-model.js and tool-print.css.
- `tests/e2e/tools/cleaning-schedule-generator.{scenarios,spec}.cjs` and this record complete the owned paths.
- Tool `cleaning-schedule` at `/tools/cleaning-schedule-generator/` and guide `how-to-plan-a-cleaning-routine` at `/guides/how-to-plan-a-cleaning-routine/` are preview only. Registered checklist link included. Add the chore chart counterpart for ownership once registered, and review reciprocal links with the integrator.
- **Founder copy review** requested for the appended description sentence “Choose preferred days and check time estimates.” The original description falls below the 110-character minimum. Approved title retained. The H1 follows its sentence-case wording. The guide works through moving the cupboard job from a crowded Monday evening.
- Starter tasks take automatic slots in the W04 example order, bathroom then kitchen then living room. Room display starts with Kitchen. Subsequent tasks use stable, fixed-width creation IDs. Changing a name or moving a job between rooms leaves those IDs intact. Clearing tasks retains rooms. The last room cannot be removed. The optional time guide switches off when blank. Pet jobs are optional suggestions from the household catalogue.
- D1 and D6 apply. Daily jobs include unticked days. The core alone selects the dates and computes workloads. The shared month view precedes the full agenda. Both printouts use the same dated results. The overview groups daily jobs under one circle per date and puts unusually dense or long entries in dated continuation tables. The detailed version gives every occurrence a tick. The default is overview only.

## Local verification

Windows, Node 24.14.0. Used `EQUALIZE_E2E_PORT=4510`, dev 4511 and reserved `EQUALIZE_EVIDENCE_PORT=4512`. No heavy run started by the tool agent.

| Check | Outcome |
| --- | --- |
| `npm.cmd test` | 330 passed, 0 failed, 0 skipped. Production excludes both previews including modules. Rehearsal passes discovery and budgets. |
| `node scripts/build-e2e.cjs` | Clean production and Preview builds passed. |
| `node node_modules/playwright/cli.js test tests/e2e/tools/cleaning-schedule-generator.spec.cjs --workers=2` | 71 passed, 0 failed, 4 expected Firefox/WebKit PDF skips. Chromium, Firefox and WebKit. Local logs in `.local/unit-final.log` and `.local/final.log`. |
| Rehearsal module graph, gzip level 9 | 30 modules, 22,093 / 40,960 bytes excluding cores and 31,451 / 71,680 including. Browser recorder confirms household core and calendar, no other core. |
| Rehearsal HTML | Matching canonical URLs and reciprocal links. BreadcrumbList plus WebApplication on the tool and Article on the guide. |
| Ownership | `git diff --check w05-parallel-base-3 HEAD` and `node scripts/check-ownership.cjs w05-parallel-base-3 HEAD --owner codex --tool cleaning-schedule-generator` passed on implementation. |

### Fixture coverage

- P01 L1–L4 cover daily, chosen Mondays, day 31, February clamp, leap day and preceding Friday. Also tested both adjustments together, retained original day next month and the 2000 and 2100 boundaries.
- L5–L8 cover automatic Monday/Thursday/Monday, daily on every date, both 20-minute jobs retained with a 10-minute warning, empty preferences, empty names and invalid minutes. Also tested missing estimates, disabled guide, explicit weekday conflicts, repeated rooms and reference repair.
- W04 May 2027 produced 162 jobs, 1,165 minutes and 20 daily Sunday jobs. The Sunday 9 monthly job moves to Monday 10.
- F5–F10 and F12–F15 cover stale forms, fallback and shortcut print protection, identity, hostile labels, typed CSV, request and storage recording, GPC, keyboard and axe checks at 320 and 1280, reflow, no JavaScript, preview metadata and limits. F1–F4 are financial. Numeric cleaning controls reject exponent notation and out-of-range values.
- F11 print checks cover both landscape choices, all paper sizes and colour, ink-saving and forced economy with backgrounds off. Each standard January format is one page on both sizes. Each 17-routine May format is two pages. Combined maximum case with 20 rooms, 100 long daily labels and 3,100 visits uses 29 A4 or 32 Letter pages in every mode. This stress case has an engineering ceiling of 35 pages, separate from the W04 targets.
- Local PDFs and page images in `.local/print-check/{starter,long,maximum}/` include every normal and long page and selected maximum pages. Checked all 30 PDF page counts and text presence. Inspected representative rendered sheets for overflows, ticks, headings, symbols, colour-independent cues and continuations. Corrected the tracker’s column widths and long list headings after initial PDF review.

### CR-pending-cleaning-schedule-generator-1

Claude to number. F10, shared typography, non-blocking for local preview. At **320 CSS pixels combined with 200% root text**, Chromium measured the fixed title word “Household” at 325 px in a 296 px H1. Reproduce on the starter form by setting the viewport to 320 and applying `html { font-size: 200% !important; }`. Request shared `overflow-wrap: anywhere` on `.page-title` and recheck common headings in that combination. No shared CSS or title change here. Standard 320–1280 reflow and separate 200% checks at 768 and 1280 pass. Additional combined stress checks pass for editable labels in both room list and agenda.

## Remaining gates

The coordinator verified f500628 under the machine-wide lock with
`npm.cmd run test:e2e -- --workers=4`. 422 passed, 31 skipped and 0 failed.
See `.local/suite-1797880770814.log`. The subsequent
`node scripts/review-evidence.cjs cleaning-schedule-generator` produced 34
files indexed at `.local/review/cleaning-schedule-generator/index.md`.
I checked all 16 PDF counts and inspected both starter layouts and the May
continuation, including the legend, weekly totals and date adjustment.
An independent release rehearsal confirmed the measured budgets, two-way
links and production exclusion. The January journey yielded 108 CSV rows
for 108 jobs, 673 minutes and nine days over the guide.

Ready for Claude’s independent framework, accessibility, privacy and print
review. Combined regression, Linux CI on this contribution, protected Preview,
native Safari and iOS, NVDA and VoiceOver, browser print dialogues and physical
A4 and Letter sheets remain outstanding. Release requires separate approval.
