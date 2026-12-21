# Wave 1 household approval and integration handover

**Approved on 21 December 2026.** Duncan confirmed completion of the independent ChatGPT browser review. The Household Chores Checklist, its guide and the Direction B printable are approved. The printable sets the visual quality benchmark for household tools. The three requested refinements do not need another founder visual checkpoint. The earlier technical decisions, including the extended search description (CR-2), stand.

**Status** Ready for combined Wave 1 integration when authorised. This record supersedes the review status and follow-up requests in [the technical checkpoint](w06-wave1-household.md). It does not authorise integration, publication, a deployment or work on the other five tools.

## Local checkpoints and changes

| Reference | Purpose |
| --- | --- |
| `w05-wave1-base` at `cc44963` | Verified shared ancestor. Preserve this tag and the historical framework and core checkpoints. |
| `9452bae` and `1e8dcfc` | Implementation and evidence independently reviewed by the founder. |
| `2a68238` on `w06/wave1-household` | Approved refinements and browser assertions. The following documentation commit is the branch handover. |
| `w05/wave1-rent-split` at `9e32dda` | Read-only comparison. Same base and zero overlapping paths. Includes framework changes at `a6df60f`. No combined tree has been tested here. |

- The first step presents **Add 12 essentials** as the primary starter. It remains a button that adds tasks. Building the result still needs the distinct submit action.
- Both pages lead with assigning chores, checking progress and sharing shopping. The approved claims are supported by the [homepage](../src/index.njk) chores and shopping sections. [Directory data](../src/tools/household-chores-checklist/household-chores-checklist.11tydata.cjs) supplies page-local copy to the shared app section and preserves navigation, store destinations, privacy and subscription text. The existing post-result bridge and placements are unchanged.
- The [guide](../src/tools/household-chores-checklist/guide.njk) follows its weekly shop example with a household-specific inline card. The [tool](../src/tools/household-chores-checklist/index.njk) links back from its explanation of task boundaries. Both look up the counterpart by front-matter ID in the released collection. Existing related sections remain. Both source files are still `preview`.
- Household logic, exports, printable code, analytics, shared components and dependency files are unchanged. The review server on 127.0.0.1 port 4187 was stopped and the listener checked.

## Verification

- Windows, Node 24.14.0. `npm test` passed 307 tests including the Git-based parity checks. `npm run test:e2e -- --workers=4` passed 199 with 17 expected engine skips. The [household spec](../tests/e2e/tools/household-chores-checklist.spec.cjs) contributed 47 passes across Chromium (17), Firefox (15) and WebKit (15). It checks preview isolation, the promoted starter, both app sections, disclosure and store links, keyboard and axe states, privacy, exports, K1–K8 and the printable matrix.
- A disposable local build simulated release of these two pages only. Chromium followed the worked example to the checklist and its method back to the guide at 320 and 1280 CSS px. Both had related links, sitemap entries and structured data. Both passed axe with no horizontal overflow. The build-only data file was absent from site output. The normal build and preview gates were checked separately. This exercise used the original framework without the new hubs.
- Local evidence in this worktree includes `.local/approval-node.log`, `.local/approval-e2e.log` and `.local/{starter,benefits,inline}-{320,1280}.png`. The original gallery and PDF pack in `.local/review/` retain the reviewed state. These ignored artifacts are local only.

## Integration instructions for Claude

1. At the authorised checkpoint, verify both tips and their common ancestor again. Run `node scripts/check-ownership.cjs w05-wave1-base w06/wave1-household --owner codex` and the equivalent Claude check for the rent branch. Use the agreed merge-commit process only after permission. Retain each checkpoint.
2. On the combined tree, run the clean build, Node and three-engine suites and the new local release rehearsal. Check both hubs, canonical URLs, article and tool metadata, sitemap, contextual links, correct app variants and no dev fixtures. Confirm preview pages and tool assets are excluded from production. The approved household branch alone still has the original framework’s static asset passthrough.
3. Recheck the Direction B print matrix against the combined print primitives and CSS. Review interaction and privacy across both tools. At actual release, use the genuine publication date and update the preview-only assertions for the new release state. Do not promote the rehearsal output.
4. Claude’s `a6df60f` addresses CR-3 (non-calculator action) and CR-4 (separate port pairs). The checklist’s weekly shop card uses the shared styling with contextual text. Before more teams duplicate the card or the local app copy, agree shared options for contextual card wording and a household app variant with the framework owner. The Batch 2 graph headroom issue (CR-5) remains separate work. No core split was made here.

**Outstanding release verification** Combined branch tests and cross-review, Linux CI, protected Preview checks including the founder-run hash check, real Safari on macOS and iOS, manual keyboard and screen-reader checks with NVDA and VoiceOver (including a single error announcement), Firefox and Safari print dialogues, and physical A4 and US Letter samples in colour and ink-saving modes. Check margins, pen space, ticks, contrast without backgrounds, continuations and legibility. Preserve the existing analytics, pricing and publication approval gates.

## Reference for the five future household teams

Wait for explicit authorisation and an agreed integrated base. Start independent worktrees from that base, with a unique slug, spec, documentation path and port pair per team. Use `EQUALIZE_E2E_PORT` only once the integrated config and helpers support it. That port and its successor must both be free. Avoid sharing build directories or modifying central files. Route shared changes through their owner.

### Implementation patterns

- Start from the shared template and map the approved fixture IDs to tests before wiring the UI. Import only the relevant public core indexes. Use `runCore` and the declared version, preserving errors, warnings and stable identities. Never reimplement grouping, validation, recurrence or assignment inside rendering or export code.
- Keep selected records separate from search results and from catalogue defaults. Allocate IDs once. Preserve catalogue lineage, creation order and references through edits. Validate candidate edits before committing. Move the shared error summary into an active modal, then restore it and return focus on close. Include relevant context in names for repeated tasks.
- Use the shared controller. Refresh presentation or status changes in place. Invalidate on relevant edits, clear stale fallback text, disable stale controls and verify browser print shortcuts. Keep personal state in memory. Print and CSV must each use that tool’s own allowed fields and privacy defaults.
- Give the recommended starter visual priority when one exists. Keep alternatives and the final action distinct. State the household benefit before general features. Place a useful link after the worked example and link back from the method. Resolve released IDs only and exercise the real destinations in rehearsal.
- Hand over owned paths, fixtures, test logs, browser screenshots, PDFs and outstanding decisions. Avoid copying entire tool adapters into the next tool. Request a common component when two consumers need the same behaviour.

### Direction B printable benchmark

Use [W04-P03](w04-p03-printable-refinement.md) as amended and compare against the approved [print model](../src/tools/household-chores-checklist/print-model.js) and [scoped styles](../src/tools/household-chores-checklist/tool-print.css). Follow the quality standard while using the appropriate layout for each tool.

- Rebuild a fresh permitted snapshot on the print action and `beforeprint`. Use the shared masthead, privacy endnote, clean public URL, page numbers and running heading. Keep promotions and controls off paper.
- Give colour a single meaning per page. Pair it with readable names, icons or symbols. Use the shared palette and neutral ink mode. Keep meaningful borders and cues when backgrounds are disabled. Preserve legends on continuation pages.
- For checklist layouts, balance two columns and keep ordinary groups together. Repeat headings on dense groups, retain notes and add useful handwriting space. The reference uses 5.4 mm boxes, roughly 7 mm line spacing and a 7.5 pt minimum. Its 15-task fixture fits one page and all 49 suggestions fit two on both paper sizes. Other layouts have their own targets.
- Test standard, long and extreme examples on A4 and US Letter in colour, ink and forced economy. Inspect rendered pages for missing data, lonely headings and empty sheets. Automated page counts do not replace physical checks.

| Future tool | Approved starting point | Particular checks |
| --- | --- | --- |
| Cleaning schedule | [W06-P01 C5](w06-p01-batch1-approved.md), L1–L8 | Daily routines happen every day. Offer overview and detail independently, with the monthly overview selected initially. Use the same occurrences in both views. |
| Chore chart | W06-P01 C4, H1–H8 | Preserve assignment indices and eligibility. Use weekly landscape pages, simple repeated week headings, named owners, fixed markers and a repeated legend. |
| Mental load | [W06-P04 C4](w06-p04-batch2-approved.md), M01–M03 | Keep stage states distinct, use generic names by default and show shared ownership without a fairness score. |
| Shopping list | W06-P04 C5, S01–S03 | Preserve quantities and category-specific duplicates. Keep the blank handwritten template separate from populated export and its optional ticks. |
| First apartment | W06-P04 C6, A01–A03 | Profile filters must retain selections. Preserve status on edits and apply the approved print defaults for notes and current status. |
