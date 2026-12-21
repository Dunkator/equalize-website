# Mental load checklist preview checkpoint

21 December 2026 · Local branch `w06/mental-load-checklist` · Preview only.

The verified common tag `w05-parallel-base-3` resolves to `2b5255687a411594bb80378e9cb32aa16754c450`. The implementation and tests are at `357ac1ad0f567f3148ccf4c324cb5567fa2799d5`. The following documentation commit records the checkpoint. No shared files, new dependencies, release changes, push, merge or deployment.

## Pages and ownership

- Tool `mental-load` at `/tools/mental-load-checklist/`, in Household organisation. The H1, title and description match P04 C4 verbatim. The validator warns that the approved 63-character title exceeds its preferred 60.
- Guide `how-to-share-the-mental-load` at `/guides/how-to-share-the-mental-load/`. The tool uses a washing powder example. The guide follows two flatmates through a repair, with a contextual card and a reciprocal method link when released.
- Changed under `src/tools/mental-load-checklist/` only · `index.njk`, `guide.njk`, `tool.js`, `model.js`, `text.js`, `messages.js`, `csv.js`, `print-model.js`, `tool-print.css`. Also `tests/e2e/tools/mental-load-checklist.{spec,scenarios}.cjs` and this record.
- Both pages use the shared household app variant. The tool uses the existing approved `chores-checklist` bridge for preview. The integrator needs founder confirmation of the final bridge and app claims before release. The registered chores checklist is linked through release-filtered discovery. Add the chore chart and cleaning schedule related IDs once registered on a common branch. No shared interface change requested.

## Behaviour and acceptance

- **P04 M01** · The narrow, version-checked Batch 2 catalogue supplies all 53 suggestions across 10 topics and the six initial choices. No other Batch 2 data loads. The core validates common tasks and people through `runCore`. Stable identities distinguish a source from an editable instance. Repeating Add all preserves edits, filtering keeps selections and re-adding a removed responsibility starts unreviewed.
- **M02** · The stage adapter builds one snapshot. Maya notices, both plan and Robin completes. Planning counts once as shared overall and once per person. Print and CSV use all rows regardless of screen filter. CSV has one row for each participant on a shared stage. Descriptive counts exclude effort estimates and rankings.
- **M03** · Separate unreviewed, one owner, shared, no owner agreed and N/A states. At least one reviewed stage, including a valid all-N/A map. Incomplete, unknown and duplicate references block generation. Confirming a referenced removal resets each affected stage to Unreviewed before removing the person, including any other participants on that stage. Cancel leaves everything intact. The people table maps names to generic labels in creation order. Print and CSV use generic labels by default, with one explicit names option and disclosure that titles and categories always travel.
- **P04 X01 and P01 F5–F15** · Draft changes block stale exports, clear fallback text and prevent browser print shortcuts revealing an old map. Tests cover renames and deletion, hostile labels, NFC, CSV quoting and formula guarding, failed download recovery, requests, cookies, storage, metadata, GPC/DNT, keyboard, focus, reset and no-JS education. The test matrix includes 320 CSS px (400% equivalent from 1280), 200% text, text spacing, WCAG axe scans at 320 and 1280 across both pages including error, edit, modal, result and stale states. Limits include 40-character names, 100-character titles, 60-character categories, 20 people, 100 responsibilities, 300 shared stages and 6,000 CSV data rows. F1–F4 are money-only.
- Development caught excessive pagination with 100 very long titles and a narrow-screen issue with 40 wide characters at 200% text. The print map now reserves 37% for responsibility text. Tool-scoped wrapping and a responsive stage grid keep user labels inside the cards.

## Verification

Windows, Node 24.14.0. Ports 4530 and 4531 for production and preview tests, 4532 for evidence. The machine-wide lock applies to full runs and evidence. No more than two workers in scoped runs.

- `npm.cmd test` passed 330 with no failures, skips or todos. Includes production exclusion, release rehearsal, hub and sitemap checks and budgets. See `.local/node.log`.
- `node scripts/build-e2e.cjs` built both sites. The local rehearsal probe `node ../w06-parallel-coordination/.local/probe.cjs` verified reciprocal links, CSP, structured data, real module requests, CSV and print generation. No non-static requests after generation. Minified JavaScript gzip measured 20,219 B excluding cores and 32,930 B including them, against limits of 40,960 and 71,680 B.
- `npx.cmd playwright test tests/e2e/tools/mental-load-checklist.spec.cjs --workers=2` passed 54 (20 Chromium, 17 Firefox, 17 WebKit), with six expected PDF skips on Firefox and WebKit and zero failures. See `.local/target.log`.
- `node ../w06-parallel-coordination/.local/checkpoint.cjs mental-load-checklist` acquired the shared lock at 19:38 UTC, ran `npm.cmd run test:e2e -- --workers=4` (405 passed, 33 expected skips, zero failed, `.local/suite-1797881893987.log`), then `node scripts/review-evidence.cjs mental-load-checklist` and released the lock. Browser tests ran outside the restricted shell for Firefox and normal Playwright shutdown. The initial restricted single-engine run left its own two local servers running after test completion and those processes alone were stopped.
- Compare the final branch using `git diff --check w05-parallel-base-3 HEAD`, `git diff --name-only w05-parallel-base-3 HEAD` and `node scripts/check-ownership.cjs w05-parallel-base-3 HEAD --owner codex --tool mental-load-checklist`.

## Print proposal

Direction B portrait for A4 and US Letter. Colour denotes status only, repeated as words in the key and cells. The repeating table header carries the whole-map key with counts. A map with more than three people in any one stage uses P numbers with a full people key to keep rows legible. The people table separates solo from shared counts. The write-in prompt, privacy note and clean address end the sheet. The shared print shell supplies the preparation date, running heading and page numbering where supported.

Proposed Chromium ceilings for review are one page for the six-item example, five for all 53 suggestions with long names, and 21 for 100 responsibilities with 20 participants on every stage and near-maximum text. These are fixture-specific proposals pending design review. The browser suite checks both paper sizes, colour, ink and forced economy with backgrounds off, plus minimum type size and overflowing cells.

### Local review files

See `.local/review/mental-load-checklist/index.md` in the assigned worktree. The ignored pack includes eight 375/1280 px screenshots of tool, guide, result and error, eight print views and 16 PDFs. The supplementary `print-*-page-*.png` files show actual PDF pagination on A4 colour and Letter ink.

| Fixture | A4 pages per mode | Letter pages per mode |
| --- | ---: | ---: |
| Starter with generic labels | 1 | 1 |
| Starter with names enabled | 1 | 1 |
| Full catalogue with long names | 4 | 4 |
| Maximum with every stage shared | 18 | 21 |

PDFium text checks covered all 102 pages for public URL, numbering, continuation text and status key on matrix pages. The final privacy line, shared-count explanation, generic and named samples and all 300 P20 references plus the P20 key were checked. Visual samples included the two starter variants, the final full-catalogue Letter page, the first two maximum A4 pages and the last maximum Letter page. The maximum fixture splits the people key after person 16 on A4, leaving white space at the foot of the first page. The continuation repeats column headings and keeps the remaining people and explanation together. Review that trade-off on paper.

## Review still required

Request Claude’s independent technical, accessibility, privacy and printable review before integration. The combined build needs its own regression, Linux CI, protected Preview verification and founder review. Real Safari and iOS, NVDA and VoiceOver, actual 400% browser zoom, browser print dialogues and physical colour and ink-saving A4 and Letter samples remain open. Preserve approval gates for release dates, final bridge and claims, analytics and publication.
