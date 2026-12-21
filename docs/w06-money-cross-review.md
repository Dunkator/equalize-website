# W06 reconciliation cross-review for Claude

21 December 2026. Read with `git show w06/parallel-coordination:docs/w06-money-cross-review.md`.
This review covers the specified local revisions. The financial teams own
browser and print evidence. No financial worktree was modified.

## Household bills calculator at 517037b

No reconciliation defect found. The form uses the money parser and passes
the stable ID and creation index for each bill. The display model joins
the core's rows by ID and checks both row count and the exact sum of yearly
conversions before displaying the total. CSV carries original amounts and
frequency on bill rows and rounded equivalents only on the total row.
Print explicitly distinguishes the estimate from actual calendar payments.

I ran 300 independent checks against the shared Batch 2 API at 2b52556.
For each of GBP, JPY and KWD and each n from 1 through 100, create
1 + n modulo 10 rows. At zero-based index j use 31n + 123j minor units,
creation index j + 1, blank label and cadence index (n + j) modulo 5
in weekly, fortnightly, monthly, quarterly, yearly order. Compare the
annual figure with the sum of each amount times 52, 26, 12, 4 or 1.
Compare the weekly and monthly averages with that single aggregate divided
by 52 and 12 respectively, rounding halves up. All 1,650 row conversions,
fallback bill labels and 300 aggregate cases passed. F01 gives £3,400,
£283.33 per average month and £65.38 per average week.

## Monthly bill tracker at f71a46d

No reconciliation defect found in the reviewed code. Paid marks use occurrence
identity, amount and currency. Valid rebuilds recalculate all months containing
marks and purge mismatches. Confirmed deletion and currency reset remove the
affected marks. The display guard checks the sum of all occurrences and the
paid plus outstanding partition against the core total. Upcoming payments
search from today across month boundaries, retaining the core tie order.
CSV uses occurrence date, currency precision, paid status and the overdue
flag. B01 gives five £18 and three £10 occurrences for £120. In B05 the
£30 mark leaves £30 outstanding, of which £10 is overdue on 10 January.
This is a source and fixture review of the candidate, before its final record.

## Review sequence

Other money tools require committed candidate revisions. Recheck changed
financial code if a candidate moves after review. This record is separate
from the five household branch assessments.
