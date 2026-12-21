# Cleaning schedule decision for founder review

**Recommendation — keep the approved recurrence and clarify the wording.** The calculation is intentional. The printable describes a restriction on weekly and monthly jobs as though Sunday were a day off. That wording can lead a reader to expect an empty Sunday. No change to the household core or print board has been made.

## What the review reproduced

At household checkpoint `9f0b93a`, `docs/w06-p01-batch1-approved.md` §C5 explicitly requires daily tasks on each date with an explanation. Acceptance case L6 requires every date even when only Monday is selected. The household README, `prototypes/household-core/src/cleaning.mjs` and `test/cleaning.test.mjs` agree. L6 tests the dates by count. The setting explanation is a future interface check.

At W04 `fb2455a`, `docs/w04-p03-printable-refinement.md` §7.4 raises the issue. Replaying `cleaningLong()` in `prototypes/w04-print-v2/data.mjs` with Monday through Saturday selected yielded 162 occurrences and 1,165 estimated minutes in May 2027. Four daily routines fell on each of 2, 9, 16, 23 and 30 May. Those 20 Sunday occurrences account for 75 minutes. No weekly or monthly jobs fell on Sunday. The monthly task “Wash throws and cushion covers” moved from Sunday 9 to Monday 10. The adjustment explanation in `prototypes/w04-print-v2/build.mjs` says Sunday “isn't one of your cleaning days”.

As a second check, changing the four daily routines to explicit weekly tasks on Monday through Saturday in memory yielded 142 occurrences and zero Sunday jobs. This gives a household a way to keep Sunday free using the existing rules.

## Proposed wording and rules

**Days for weekly and monthly jobs**

“Daily routines happen every day, including Sundays. To skip Sundays for a routine, choose Weekly and select the days you want.”

Use the actual unselected days in the example or say “including days you leave unticked”. Show the scope beside the setting and in the result and print key. Explain the move as “Wash throws and cushion covers moved to Monday 10 May because Sunday 9 May was outside your selected days for monthly jobs.”

| Situation | What the person should see |
| --- | --- |
| Daily | One occurrence on every calendar date. No weekday override. For a Sunday off, change the affected routines to Weekly and select Monday through Saturday. |
| Weekly, automatic | Cycle through selected weekdays in Monday–Sunday order, assigning one weekday to each automatic task in stable task-ID order. Repeat on each matching date. Explicit tasks consume no slot. |
| Weekly, chosen days | One occurrence on each matching date. When a chosen day becomes unavailable, identify the task and offer to change its days or restore the weekday. Never silently move or drop it. |
| Monthly | Start with the requested day (1–31, default 1). Clamp to month end if needed, then move forward to the next selected day, or back to the last selected day if none remains. Explain both adjustments when applicable. Keep the original target for later months. |
| Days left unticked | These exclude weekly and monthly jobs only. Default to all seven. Keep the time guide separate. Exceeding it produces a warning without moving or dropping work. Show known minutes and missing estimates. |
| Impossible or invalid request | Require a room, a task and at least one selected day, even for a daily-only plan under v1. An empty list gives `INVALID_LIST`. An explicit weekly conflict gives `WEEKDAY_NOT_PREFERRED`. Reject duplicate or invalid days, incompatible recurrence fields and missing room references. Preserve the draft, link to the field and block partial or stale output until repaired. |

With a valid nonempty weekday selection there is always a matching day in a full month. A genuine household-wide **day off** would be a separate rule requiring approval. It should apply to every frequency, explicitly resolve conflicts with “every day” and reject unsatisfiable requests with a correction. Never filter generated rows after calculation. That would make ticks, workload, warnings and exports disagree.

## Acceptance after review

Keep L1–L8 and the 8,484 month/weekday checks. Add the May example to adapter tests after approval. Verify that print, agenda, calendar and CSV use identical occurrences. If the proposed overview is adopted, check that one clearly labelled tick per date covers all four daily routines and the detail preserves all four. Check a daily-only plan, no daily tasks, explicit Sunday conflict, empty selection, month-end fallback, disabled guide and missing durations. A disabled guide has no verdict, and incomplete estimates cannot establish that all work fits.

[Foundation integration contract](w06-integration-contract.md)
