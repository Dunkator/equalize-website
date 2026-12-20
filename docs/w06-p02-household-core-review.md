# W06-P02 — Household Tool Core review checkpoint

## Implementation

Standalone native JavaScript modules implement:
- the approved 49-item editable catalogue, essential preset and focused templates;
- stable IDs, validation, grouping and duplicate prevention;
- checklist generation, tick/reset/update handling and print-data models;
- Gregorian date-only arithmetic;
- daily/weekly/monthly cleaning recurrence and month-end adjustments;
- deterministic fixed/rotating chores with explicit eligibility;
- known-duration totals, incomplete-estimate flags and soft workload warnings.

All core functions are pure and synchronous. No DOM, storage, analytics, network,
clock, external service, additional package or framework dependency is used.
The source defines no fairness score. All tools are to remain free and ungated.

## Git isolation

Worktree: D:\Flutter Apps\equalize-household-core
Branch: w06/household-core
Exact base: 9246cb441783abccec3d456e1ef61b6b6dc31ac0
Base subject: W02: establish production baseline (SEO host, pricing accuracy, a11y, headers)

This review document is included in the local implementation commit. The final
checkpoint response records its exact commit SHA; from this worktree use:

    git log -1 --format=fuller
    git diff --name-status 9246cb441783abccec3d456e1ef61b6b6dc31ac0 HEAD

Only the new paths below belong to this work. No production file, dependency,
lockfile, stylesheet or existing global/deployment configuration was edited.
No push, merge, deployment or website integration was performed.

Claude continued independent work in the original directory during this task.
That worktree was observed later on w03/eleventy-parity with migration changes;
none were adopted, reset, switched or modified by this branch.

## File manifest — 19 new files, no existing tracked files modified

Documentation:
- docs/w06-p01-batch1-approved.md
- docs/w06-p02-household-core-review.md
- prototypes/household-core/README.md

Provisional source:
- prototypes/household-core/src/index.mjs
- prototypes/household-core/src/result.mjs
- prototypes/household-core/src/catalogue.mjs
- prototypes/household-core/src/tasks.mjs
- prototypes/household-core/src/checklist.mjs
- prototypes/household-core/src/calendar.mjs
- prototypes/household-core/src/cleaning.mjs
- prototypes/household-core/src/chores.mjs
- prototypes/household-core/src/workload.mjs

Automated verification:
- prototypes/household-core/test/helpers.mjs
- prototypes/household-core/test/calendar.test.mjs
- prototypes/household-core/test/checklist.test.mjs
- prototypes/household-core/test/cleaning.test.mjs
- prototypes/household-core/test/chores.test.mjs
- prototypes/household-core/test/workload.test.mjs
- prototypes/household-core/test/invariants.test.mjs

## Test evidence

Command:

    node --test prototypes/household-core/test/*.test.mjs

Runtime: Node v24.14.0.
Result: 56 tests passed; 0 failed, skipped or cancelled.

Coverage includes:
- K1–K8, L1–L8 and H1–H8 household acceptance fixtures;
- all 36,890 calendar dates from 2000 through 2100 inclusive;
- 8,484 month/preferred-weekday recurrence combinations;
- Gregorian leap/century rules, month/year boundaries, date range failures;
- identical date/schedule results under UTC, Europe/London,
  America/Los_Angeles and Pacific/Auckland process timezones;
- 1–20 members across all supported 1/2/4-week horizons;
- checklist reorder/completion invariants for every supported size 1–200;
- 100-task worst-case daily schedules/charts, duplicate task/date prevention;
- stable IDs and assignment indices, input immutability, literal text retention;
- invalid inputs, orphan references, limits and incomplete duration estimates;
- source-level framework/network/storage/clock independence checks.

The source inspection test is an architectural regression guard, not a complete
JavaScript security analyser. Rendering safety and CSV formula protection belong
to the later UI/export adapter. No browser, print-layout or accessibility test is
claimed for this pure-logic delivery. Production tests were not run against or
modified in Claude's active migration worktree.

## Interfaces and integration

The complete API, examples, limits, envelopes and assumptions are in:
[Household core README](../prototypes/household-core/README.md).

Public import surface: prototypes/household-core/src/index.mjs.
Successful results: {ok:true,version,value,warnings}.
Expected invalid inputs: {ok:false,version,errors:[{code,path,message}]}.
The core returns the first validation error and never a partial completed schedule.
Caller controls current date, locale, IDs, draft/result lifecycle and memory state.

Future framework work must:
1. Decide final paths/bundling under the approved Eleventy structure.
2. Supply stable identities, room/member state, current date and locale defaults.
3. Keep initial journeys simple; progressively disclose advanced settings.
4. Render accessible controls/errors and literal user text.
5. Mark outputs stale after relevant edits; preserve filtered selections.
6. Implement local browser printing and safe CSV exports.
7. Keep all personal input/result state out of persistence, URLs and telemetry.
8. Keep tools free and ungated.
9. Retain the approved financial URLs in eventual page metadata.
10. Obtain separate approval before any new analytics events or integration.

## Assumptions and outstanding decisions

No blocking founder decision remains for the pure core.

Documented implementation interpretations:
- "Clean bathroom" is a supplementary suggestion, not a 50th base-catalogue entry.
- H3 checks three weeks within a supported four-week chart.
- Automatic cleaning weekday distribution uses stable ASCII task-ID order;
  explicitly scheduled weekly tasks do not advance the automatic task counter.
- Chore member creationIndex and task assignmentIndex survive display reordering.
- The adapter seeds/advances identity counters to account for starter records.
- Unknown minutes produce partial known totals; no assumed zero-duration task.
- Date utilities support 0001–9999, while cleaning months follow 2000–2100.
- Over-guide warnings retain every task; there is no workload optimiser.
- Initial room/member/task removal must be resolved in draft UI; generators reject
  dangling references instead of silently repairing them.

Final module paths/build integration, UI/accessibility/print/CSV work, release
approval and separate analytics approval remain future tasks. No direct app
import, persistent saving or cross-session rotation continuity is included.

Stop here: website integration requires further approval.
