# Wave 1 household checklist • local review checkpoint

21 December 2026. Branch `w06/wave1-household`. The implementation is `9452bae903953d510ded114dd4bff9297b5b0d5d`. This record is the follow-up checkpoint. Ready for founder review and Claude’s cross-review. Release, integration and external publication remain separate decisions.

## Base and boundaries

- Started the isolated worktree `.local/wave1-household` from `w05-wave1-base`, commit `cc4496376738ad800936d5591b41ff7d83172e43`. Claude’s `w05/wave1-rent-split` also started at this base. Only documentation differs from `f6ba85d`. The historical F1 `aae9b1b`, core integration `8b5ccba` and F2 `371f7a4` are ancestors.
- All implementation files sit in `src/tools/household-chores-checklist/` and `tests/e2e/tools/household-chores-checklist.spec.cjs`. The guide lives beside its tool with an explicit guide permalink. This keeps the source inside the assigned paths. No changes to cores, shared UI, hub, analytics, dependencies, configuration or other tools.
- Both templates have `release.status: preview`. They are noindex and absent from the normal build and sitemap. As for other tools, Eleventy’s existing passthrough still copies static JS and print CSS. Personal entries never go into these files. No links to unreleased content.
- Routes are `/tools/household-chores-checklist/` and `/guides/how-to-make-a-household-chores-list/`. Reciprocal IDs are `chores-checklist` and `household-chores-list`. Discovery and guide cards are release-filtered. Guide intent covers planning and follow-up through a shared kitchen example. The approved bridge uses the existing claim bank. The homepage confirms assignment and tracking (`src/index.njk`, Chores) and household subscription coverage (FAQ). No new claims or keyword metrics.

## Product checks

| Requirement | Implementation and evidence |
| --- | --- |
| K1 | Start blank, choose 12 essentials or add the 49 catalogue suggestions. Presets use `applyChecklistPreset`. “Clean bathroom” is a separate starter suggestion. Adding both can produce 50 different records. The method explains potential overlap. |
| K2–K5 | Browse ten categories or search suggestions independently of selection. Edit title, category, room or note in a native dialog. Copy to a different room, rename a room across linked tasks or remove a group after confirmation. Duplicate validation is from the core. Category labels are editable text. An unused room disappears with its final reference. “No room” is reserved for unassigned tasks. |
| K6–K8 | Group and regroup through the core, retain completed IDs and update without moving focus off a tick. Empty builds fail. Reset ticks preserves entries. Start over confirms meaningful work and clears the result, selection, fallback and print choices. |
| F5, F7–F9, F12, F15 | Validated edits make the old list read-only and stale. Both download and print are disabled. The shared beforeprint handler substitutes a notice while stale or editing in the dialog. Text is rendered literally. CSV uses the five approved typed columns, current completion, BOM, neutralisation and selectable fallback. Both exports disclose notes. Storage, requests, URL, title, history and metadata were checked. |
| F10, F13, F14 | Shared steps, fields, summary, controller, confirmation and polite announcements. The same error summary moves inside the active modal, so linked fields remain reachable. Native checkboxes, descriptive labels, keyboard focus, static method, worked example, FAQs and no-JS experience tested. |
| F11 | `getChecklistPrintModel` defaults to empty ticks. Current ticks and writing space are separate choices. Optional household name appears only on paper. No names or dates required. Direction B uses the shared masthead, tick boxes, palette, privacy endnote, clean footer and continuation heading. Up to 20 tasks get per-group lines, longer lists omit them. The extra block has six lines, increasing to twenty over 30 tasks. |

The printable holds groups of up to nine ordinary tasks together. Extremely dense groups can exceed a column even with fewer than nine entries. The model repeats their heading in smaller sets at an estimated 1,080 characters instead of shrinking the type or losing notes. This is a deliberate exception to review. Actual pagination varies with fonts, driver and browser.

## Verification on Windows and Node 24.14.0

| Check | Outcome |
| --- | --- |
| `npm ci --offline --no-audit --no-fund`, `npm test` | 307 passed. Household K1–K8, other core calculations and invariants, privacy, website, discovery, pricing, routing, headers and all 36 W02 files compared against Git. |
| `npm run test:e2e -- --workers=4` | 196 passed, 17 expected skips. This includes 44 new passes (16 Chromium, 14 Firefox, 14 WebKit). Four new skips are the two Chromium PDF cases in each other engine. The remaining 13 are the Phase 1 engine exclusions. A first launch found the preceding isolated Chromium run still holding the ports. Verified the owning processes, released those listeners and reran the full command successfully. |
| Accessibility | axe WCAG 2.2 AA tags at 320 and 1280, including empty, validation, selection, result, editor, editor error, stale and confirmation, plus the guide. Reflow from 320 to 1280, 200% text and WCAG text spacing, long unbroken values, keyboard focus, no JS. Independent review found identical accessible names for tasks in different rooms. Room context is now part of the accessible name. |
| Print | W04 15-task example one page, 49-task catalogue two pages, in A4 and US Letter, colour, ink and forced economy with backgrounds off. Twelve combinations. Actual PDFs rasterised with Windows.Data.Pdf and visually sampled. No navigation or sales message, tick state opt-in, minimum 7.5 pt checked in print media. |
| Additional local probes | 200 tasks, 20 rooms plus unassigned, 320 px, DNT and GPC enabled. No overflow. Task 201 and room 21 rejected without truncation. All 200 printed in seven pages per format for this fixture. Technical review also identified lost edits on deselection and a copied task moved back to no room. Both are covered by the browser regression spec. |
| Preview-only gzip bytes | HTML 7,883 / 35,840. Shared screen CSS 9,120 / 18,432. Print CSS 5,421 / 14,336. JS 27,819 / 40,960 excluding cores and 38,743 / 71,680 including them. Measured directly with `tests/helpers/framework.cjs` because production tests skip preview HTML. |
| Local performance smoke | Chromium at 375 × 800, 4× CPU slowdown, external fonts blocked. Tool and guide CLS 0, LCP 64 ms and 208 ms respectively. Warm 200-task submit and render median 20.2 ms over three runs. These are local observations only. |

The implementation ownership check passed for all eight files. Run `node scripts/check-ownership.cjs w05-wave1-base HEAD --owner codex` and `git diff --check w05-wave1-base HEAD` on the final branch including this record.

## Founder review and integration

The private review pack in this worktree is `.local/review/index.html` or `.local/Equalize-Wave-1-household.zip`. It includes Chromium screenshots at 1280 and 390 CSS px, the guide, actual PDFs and raster previews. Local logs are `.local/node.log` and `.local/full.log`. Evidence files are intentionally excluded from Git and deployment. To reproduce locally in PowerShell from this worktree after installing locked dependencies, use a free port and visit the two paths above.

```powershell
$env:EQUALIZE_PREVIEW='1'
node node_modules/@11ty/eleventy/cmd.cjs --output=.local/preview --quiet
Remove-Item Env:EQUALIZE_PREVIEW
$env:EQUALIZE_SITE_ROOT='.local/preview'
node scripts/local-preview.cjs 4187
# After stopping the server
Remove-Item Env:EQUALIZE_SITE_ROOT
```

Use Preview alone for visual review. Dev mode adds released test fixtures to discovery. For a short walkthrough, apply Essentials twice, edit Wash dishes, assign a room, copy to another room, build and tick one. Regroup by room. Compare a blank printout with current ticks and CSV. Change a note and check that browser print shows the stale notice until rebuilt.

### Requests for Claude

- CR-2 · Codex · F-1 metadata · W06-P01 C6’s verbatim description has 107 characters. The validator requires 110. The preview preserves the sentence and adds “Print or save as PDF.” Recommend retaining the extension with editorial approval or, if verbatim copy must stand, accepting a scoped exception in the shared validator. Resolve before release.
- CR-3 · Codex · F-2 guide card · `inlineToolCard` says “Try it with your numbers” for every tool. Recommend “Try the tool” or a checklist-specific action before release. The card is hidden while the tool is preview-only.
- CR-4 · Codex · F-6 parallel testing · The Playwright config and shared helpers use ports 4174 and 4175. Recommend one configurable port pair used by both and consistent with the existing defaults. Until then, serialise full browser runs on a shared host or use separate hosts. Dedicated manual preview ports alone do not isolate Playwright.
- Cross-review the mobile journey, print and accessibility. Integrate with the hub only after approval using the agreed merge-commit process. When registered, add the cleaning and chore chart IDs with “Schedule cleaning tasks” and “Assign responsibilities” intent. Do not add placeholders. Before release, update the preview-only discovery assertions to test released canonicals, links, structured data and sitemap.

Outstanding checks are combined rent/hub integration, Claude’s review, Linux CI, protected Preview verification, real Safari and mobile devices, NVDA and VoiceOver, and manual Firefox/Safari print dialogues. No push, merge, deployment or analytics activation.

## Reuse by later parallel teams

1. After founder approval, choose one new integrated base tag. Assign each slug, guide, spec and unique handover file to a single worktree. Check the ownership map before writing. Keep a per-tool path list and the core contract version in the handover. Commit only source, tests and records.
2. Start with `src/tools/_template/` and the fixture. Reuse layout blocks, explicit permalinks and capability metadata. Keep tool and guide source together if the ownership map still assigns them that way. Never use the dev fixture’s release state on a new page.
3. Call the public index through `runCore`. Keep validation and grouping in the core. Keep the view filter separate from selected records, use source identity for catalogue matches and stable row IDs for completion. Allocate custom IDs through `createIdentity`. Keep room labels and positions out of joins.
4. Keep one validated draft and a current result. Invalidate on committed changes, clear any cached fallback and print DOM, and disable status controls when stale. Refresh presentation and status changes without replacing focused controls. Reuse `createPrint` and typed CSV only. For another tool, use that tool’s own field allowlist and status rules.
5. Test actual outputs, including shortcuts, hidden selections, hostile text, Unicode, keyboard recovery, cancellation, the longest labels and both page sizes. Measure the preview graph explicitly. Give the integrator the commits, commands, failures, unresolved decisions and evidence location. Propose shared improvements once through the framework owner. Keep further tool implementation on hold until authorised.
