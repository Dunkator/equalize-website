# W06-P02 — Household Tool Core

Status: local review checkpoint. Provisional module location; no website integration.
Reference: 9246cb441783abccec3d456e1ef61b6b6dc31ac0 (20 December 2026).
Branch: w06/household-core.
Approved product record: [W06-P01](../../docs/w06-p01-batch1-approved.md).

## Purpose and boundaries

Pure, synchronous JavaScript ES modules for catalogue/checklist, date-only cleaning
recurrence, chore assignment and workload estimates. There is no DOM, storage,
analytics, clock, network, account, framework, external service or dependency.
The code makes no claim that an assignment is objectively fair.

No entry point runs automatically. Importing the index has no application side
effects. Functions do not mutate arguments or keep per-household module state.
Treat returned records as immutable application state and use the update functions.
Caller mutation of one returned catalogue copy cannot affect later calls.

Source is in src/*.mjs; import the public surface from src/index.mjs.
All other exports are implementation details. Paths remain provisional until the
Eleventy architecture is approved. No package.json or lockfile is required.

## Run tests

From the isolated worktree root:

    node --test prototypes/household-core/test/*.test.mjs

Verified with Node v24.14.0. Tests use only Node built-ins. No install step.
The test runner reports individual W06-P01 K1–K8, L1–L8 and H1–H8 fixtures.
H3 examines the first three weeks of a supported four-week chart; three weeks is
not an allowed UI horizon. Browser rendering, actual printing, CSV escaping and
accessibility are integration tests for later work, not claims made by this core.

## Common result envelope

Every public function except the VERSION constant returns one of:

    { ok: true, version: 'household-core/1', value: ..., warnings: [...] }
    { ok: false, version: 'household-core/1',
      errors: [{ code: 'INVALID_DATE', path: 'startDate', message: '...' }] }

Expected invalid inputs return the first validation failure in deterministic order.
No partial generated result is returned. Unexpected programming errors are not
swallowed. Inputs are plain JSON-like records and dense arrays; executable getters,
proxies and other executable objects are outside the contract.

Messages are generic, not HTML. Codes and paths are suitable for an adapter to map
to accessible field errors. Do not send error paths or household data to analytics.
Warnings never imply that a result is complete when durations are missing.

VERSION is the algorithm/data contract version. Bump it when changing scheduling,
identity interpretation, allocation or catalogue identity semantics.

## Data records

Common Task:

    {
      id: 'task-1',                    // required stable ID
      sourceId: 'catalogue-kitchen-1', // optional/null catalogue lineage
      title: 'Wash dishes',           // required, 1–100 Unicode code points
      category: 'Kitchen',            // required, 1–60 code points
      roomId: null,                   // optional/null; otherwise existing Room ID
      note: '',                       // optional, 0–240 code points
      estimatedMinutes: null          // null/missing=unknown, or integer 1–480
    }

Room: { id: 'room-1', name: 'Kitchen' }.
Member: { id: 'member-1', name: 'Alex', creationIndex: 0 }.

IDs: ASCII letter followed by letters, digits, hyphens or underscores; maximum
160 characters. IDs are opaque and are not regenerated when labels change.
Room/member labels: 1–40 Unicode code points. Text is NFC-normalised and trimmed.
Duplicate title/name comparisons additionally collapse whitespace and lowercase
without using the host locale. Category grouping uses the same comparison key.

Limits: 20 rooms, 20 members, 200 checklist tasks, 100 cleaning/chore tasks.
Member creationIndex and chore assignmentIndex are unique integers 0–1,000,000.
Indices need not be contiguous; retain them after removals. Room and member names
must be distinguishable after normalisation.

Duplicate tasks are rejected for any of:
- repeated task ID;
- same normalised title in the same room, regardless of category;
- same non-null sourceId in the same room.
The same title/source in different room instances is valid.

Room references must resolve. Chores and checklist tasks may have roomId=null;
cleaning requires a non-null existing room for every task.
The validator returns explicit common fields only; tool-specific fields are
validated separately by the corresponding generator. Unknown top-level properties
are not copied into output. Removing the final checklist task belongs to draft
state: no completed checklist can contain zero items.

## Catalogue and identity functions

| Function | Input | value |
| --- | --- | --- |
| getCatalogue() | None | Fresh array of exactly 49 common Tasks |
| getSupplementarySuggestions() | None | Separate "Clean bathroom" suggestion |
| getPreset(presetId) | 'essentials' or 'all' | 12 essential tasks or 49 catalogue tasks |
| createCleaningTemplate(input) | {roomType, roomId} | Three Tasks with recurrence |
| createChoreStarterTasks() | None | Three Tasks with weekdays and assignmentIndex |
| createIdentityState() | None | {nextTask:1,nextMember:1,nextRoom:1} |
| allocateIdentity(state, kind) | kind='task', 'member' or 'room' | {id,index,state:newState} |
| validateTasks(input) | {tasks, rooms=[]} | Normalised common Tasks; 0–200 allowed |
| validateMembers(members) | 1–20 Members | Members sorted by creationIndex |
| groupTasks(input) | {tasks,rooms=[],groupBy='category'} | Group[] |

Identity allocation is caller-owned. Keep the returned state and never reset/reuse
it inside a session. It is not an import/merge identity service. The allocation
counter stops at 1,000,000 rather than overflowing. Assign the returned index to
member.creationIndex or chore.assignmentIndex as appropriate. When starting from factory tasks or existing members, seed/advance the corresponding counter past their largest index before adding records (the three chore starters occupy indices 0–2). The allocator does not inspect existing records.

Catalogue IDs are versioned stable identifiers. Version 1 uses fixed category and
position IDs. Never renumber positions or derive IDs from edited titles. Append
new IDs when the catalogue grows. All 49 approved titles are in catalogue.mjs.

The essential preset includes "Clean bathroom", which is not one of the original
49 titles. It is an explicit supplementary suggestion; this resolves the product
brief without changing the promised base catalogue count. Broad cleaning tasks
can overlap narrower checklist items; the core does not infer semantic duplication.

Cleaning templates support roomType 'kitchen', 'bathroom', 'living'. The caller
provides an existing room ID. Generated task IDs are roomId + '__' + sourceId.
If that combined ID exceeds 160 characters, validation fails; use short allocated
room IDs. Separate room instances receive separate task IDs.

Weekly template recurrence is automatic; monthly defaults to day 1.
Starter chores: dishes daily/10 minutes, vacuum Saturday/20, rubbish Tuesday/10.
They have null room IDs for the adapter to associate with a room if wanted.

Grouping preserves input order and first-seen group order. Group is
{key,label,items}; roomId=null has key=null and label 'No room'.
Filtering is a view operation, not a core selection mutation.

## Checklist functions and state

| Function | Input | value |
| --- | --- | --- |
| applyChecklistPreset(input) | {tasks,rooms=[],presetId='essentials'} | Union of tasks, not generated checklist |
| createChecklist(input) | {tasks,rooms=[],groupBy='category',completedTaskIds=[]} | Checklist |
| setChecklistCompletion(checklist,taskId,completed) | Boolean completed | New Checklist |
| resetChecklistCompletion(checklist) | Existing Checklist | Same selected items, all ticks false |
| regroupChecklist(checklist,groupBy) | 'category' or 'room' | Same items/ticks in new grouping |
| updateChecklist(input) | {checklist,tasks,rooms?,groupBy?} | Updated selection preserving ticks by ID |
| getChecklistPrintModel(checklist,includeCompleted=false) | Existing Checklist | Detached checklist model for print |

Checklist:
{items:[Task plus completed:boolean], rooms, groupBy, groups,
 counts:{total,completed}}.

Derived groups/counts are rebuilt when calling updates; they are not trusted from
caller input. Existing presets preserve edited selected records. Reapplying a
preset does not duplicate the same ID or same source/room. A conflicting custom
task with a different ID but duplicate title receives a validation error.

updateChecklist retains ticks only for IDs that remain selected; new IDs start
unchecked, and removed IDs are forgotten. Renames retain identity and ticks.
Passing a nonexistent completion ID fails. Completion is never persisted.

getChecklistPrintModel is only data preparation. Default output has empty boxes;
includeCompleted=true preserves current ticks. It does not print or access a DOM.

Example:

    import {
      applyChecklistPreset, createChecklist, setChecklistCompletion
    } from './src/index.mjs';

    const selected = applyChecklistPreset({tasks: []});
    if (!selected.ok) throw new Error(selected.errors[0].code);
    const built = createChecklist({tasks: selected.value});
    if (!built.ok) throw new Error(built.errors[0].code);
    const ticked = setChecklistCompletion(
      built.value, built.value.items[0].id, true
    );
    // Keep ticked.value in the adapter's in-memory state only.

## Calendar functions

All use the proleptic Gregorian calendar with explicit integer arithmetic. No
Date, UTC conversion, local timezone, DST or system clock is consulted.

| Function | value |
| --- | --- |
| parseDate('YYYY-MM-DD') | {year,month,day} |
| isLeapYear(year) | Boolean |
| daysInMonth(year,month) | Integer day count |
| addDays(date,integerDays) | ISO date string |
| weekday(date) | Monday=0 ... Sunday=6 |
| startOfWeek(date,weekStartsOn=0) | Preceding/on selected weekday |
| datesInMonth('YYYY-MM') | Chronological date strings |

General date helpers support years 0001–9999. Out-of-range results fail rather
than wrap. addDays accepts an integer offset within +/-3,660,000. Month enumeration
and cleaning scheduling follow the approved 2000–2100 product range.
Month/day arguments are integers. ISO strings require zero padding.

The UI supplies current date/month and UK/US week-start preference explicitly.
Never infer today's date inside a generation function.

## Cleaning schedule

    generateCleaningSchedule({
      month: '2027-01',
      rooms: [{id:'room-1',name:'Kitchen'}],
      tasks: [{
        id:'task-1', title:'Clean hob', category:'Kitchen', roomId:'room-1',
        estimatedMinutes:15, recurrence:{frequency:'weekly'}
      }],
      preferredWeekdays: [0,1,2,3,4,5,6], // omitted = all
      dailyLimitMinutes: 30              // omitted=30; null disables; 1–1440
    })

Task recurrence union:
- {frequency:'daily'}
- {frequency:'weekly', weekdays?: number[]} — omission means automatic
- {frequency:'monthly', day?: integer} — omission means 1; valid range 1–31

Daily cannot have day/weekday overrides. Weekly cannot have a monthly day.
Monthly cannot have weekly weekdays. Duplicate/empty weekday arrays are invalid.
Explicit weekly days must be selected preferred days.

Algorithm:
1. Sort tasks by stable ID (ASCII lexical order) for deterministic generation.
2. Daily tasks appear on every date regardless of preferred weekdays.
3. Automatic weekly tasks cycle over sorted preferred weekdays Monday–Sunday.
   Only automatic weekly tasks advance that counter; explicit weekly tasks do not.
4. Explicit weekly tasks appear on every selected weekday within the month.
5. Monthly day is clamped to month length. If not preferred, choose the next
   preferred day in that month; if none remains, choose the last preceding one.
6. Output occurrences sorted by date, then task ID. No out-of-month occurrence.

Stable-ID ordering is the explicit implementation choice for the specification's
"stable order". Display reordering does not redistribute weekdays. It is not a
workload-balancing optimiser.

value:
{month,preferredWeekdays,rooms,occurrences,adjustments,workload}.

Cleaning occurrence:
{id:'task-1@2027-01-04',taskId,date,title,category,roomId,note,
 estimatedMinutes,frequency}.

Adjustment:
{taskId,requestedDay,clampedDate,scheduledDate,reasons:
 ['MONTH_END_CLAMP' and/or 'PREFERRED_WEEKDAY']}.

A time-guide warning never drops or reschedules work. Period changes require a new
call. Occurrence IDs identify task/date; they are not global cloud record IDs.

## Chore chart

    generateChoreChart({
      startDate:'2027-01-04', weekStartsOn:0, horizonWeeks:4, mode:'rotating',
      members:[
        {id:'member-1',name:'Alex',creationIndex:0},
        {id:'member-2',name:'Sam',creationIndex:1}
      ],
      tasks:[{
        id:'task-1',title:'Wash dishes',category:'Kitchen',
        estimatedMinutes:10,assignmentIndex:0,weekdays:[0,1,2,3,4,5,6]
      }]
    })

Required: startDate, members and tasks. Optional rooms=[], weekStartsOn=0,
horizonWeeks=4, mode='rotating'. Supported horizons: 1,2,4. Modes: 'rotating','fixed'.

startDate must already match weekStartsOn. The adapter may use startOfWeek, but
must show any adjustment to the user. No silent start-date correction occurs.

Chore task additions:
- assignmentIndex: required unique stable integer.
- weekdays: required nonempty unique weekdays, Monday=0.
- eligibleMemberIds: omitted=all; otherwise nonempty unique existing IDs.
- fixedMemberId: omitted/null=no explicit owner; otherwise must be eligible.

Members are ordered by creationIndex, independently of display/eligibility-array
order. For task index j, week offset w and eligible array E:
- rotating: E[(j+w) % E.length];
- fixed automatic: E[j % E.length];
- named fixed override: fixedMemberId.

One task's occurrences within a week share the same assignee. Assignment phase
starts at the supplied startDate on each generation; no persistent rotation
history or cross-session continuity is promised.

value:
{startDate,weekStartsOn,horizonWeeks,members,rooms,assignments,occurrences,workload}.

Assignment:
{taskId,weekIndex,assigneeId,mode:'fixed'|'rotating'}.

Chore occurrence has common occurrence fields plus
{weekIndex,assigneeId,assignmentMode}; no recurrence frequency field.
Ordering: assignments by week then assignmentIndex; occurrences by date then
assignmentIndex. Reordering tasks/members does not change assignments. Changes to
eligibility, roster, dates or mode require regeneration.

## Workload

calculateWorkload({
  occurrences,
  memberIds: [],            // include every valid assignee; optional if unassigned
  dailyLimitMinutes: null   // default disabled; 1–1440 when supplied
})

Occurrence minimum fields: {id,taskId,date,estimatedMinutes?,assigneeId?}.
IDs and task/date pairs must be unique. Maximum 10,000 occurrences. Unknown
assignees fail. Day and member groups include only explicit valid records; supplied
members with zero assignments receive zero totals.

value:
{
 total: Summary,
 byDate:[{date,...Summary}],
 byMember:[{memberId,...Summary}]
}

Summary:
{occurrenceCount,knownMinutes,missingDurationCount,isComplete}.

Unknown duration is not a zero-minute estimate. knownMinutes is a lower bound
whenever isComplete=false. If all durations are unknown, knownMinutes=0 and
isComplete=false. Empty workload is complete zero.

Warnings:
- INCOMPLETE_ESTIMATES: missingDurationCount.
- TIME_GUIDE_EXCEEDED: date,knownMinutes,limitMinutes,overByMinutes,isComplete.

Cleaning applies its default 30-minute daily guide; chores only report totals.
An under-guide known total with missing estimates must not be labelled "within
budget" by the UI. Estimated time is not an objective fairness score.

## Integration requirements and deliberately absent behaviour

1. Map provisional paths into the approved Eleventy build without changing APIs
   silently. Native .mjs source can be imported from a browser or build tool.
2. Supply locale, today's date, initial members/rooms and the current draft.
3. Keep all household data in memory. Never put it in URLs, storage, telemetry,
   document titles, structured data or error reporting.
4. Start with a short journey; progressively disclose recurrence overrides,
   eligibility, fixed assignments, estimates and other advanced choices.
5. Disable print/export for stale results after edits. The core is stateless and
   cannot know whether an adapter changed its draft.
6. Render labels as text. This core preserves literal labels; it is not an HTML
   or CSV escaping layer. CSV output needs formula protection/quoting at export.
7. Build browser print/Save as PDF and CSV locally. Actual printing/export is not
   included here. Checklist print models support blank/current tick selection.
8. Validate removal of referenced rooms/members before mutating the user draft.
   Generators fail on dangling references; they do not silently repair them.
9. Implement accessible errors, focus management, keyboard controls and responsive
   result views. Filtering is presentational and must not deselect hidden tasks.
10. Keep tools free and ungated. No analytics event implementation is authorised.
11. Add browser/print/accessibility tests when the UI exists; do not represent the
    pure-function tests as evidence of browser printing or accessibility.
12. Do not promise app import, sync, saving, optimal workload or objective fairness.
13. Do not add dependencies/global configuration or integrate production as part
    of W06-P02. Existing marketing, routes, headers and regression files are intact.

No blocking founder decision remains for this core. Architecture/path mapping,
visual controls, export implementation, release and separate analytics approval
remain future decisions.
