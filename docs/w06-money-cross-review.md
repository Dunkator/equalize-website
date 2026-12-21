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

## Income-based splitter at 1705664

Source and fixture review passed for this candidate. The core rounds each
bill independently and defines the difference as proportional minus equal.
For I1 and I2 that gives +100 and −100. For I5 two one-penny bills each
use the same tie order, giving the first member both pennies. The page
guards each bill and both methods, then checks the per-person totals and
zero aggregate difference. Contributions join by member ID. The bill API
returns ordered lines without IDs, so the adapter checks length and restores
bill IDs by the corresponding input position. Keep that order explicit if
the core contract changes. CSV uses the core's signed differences and omits
incomes and percentages. The two print options are independent and opt-in.

## Grocery budget at 68e447b

No reconciliation defect found in the reviewed source and fixtures.
The UI joins categories by ID, checks category count and amounts,
checks allocated plus unallocated against budget and independently
checks actual plus signed balance. CSV preserves a negative balance and
distinguishes allocation from spend. G01 allocates £55 of £100 and leaves
£45. The £433.33 monthly estimate uses 52 weeks divided by 12. G02 at
three pence gives one penny to each of two categories and the remainder
after distributing fractional pennies. At one penny the named category wins
the tie with the unallocated part. In G04 the last three inclusive days
share £30. Spending £80 against £70 leaves a £10 deficit, 114.29% used
and zero available per day. The change from d9e563f adds date fixtures
only, including the leap year 2000 and non-leap year 2100.

## Shared expense splitter at 511c88c

No reconciliation defect found. The display adapter joins people by ID.
It checks the expense allocations, paid and share totals, individual
balances and the effect of replaying all transfers. Balance and payment
CSVs preserve the signs and payment order. A settled ledger has a
header-only payments export.

I checked all ten SCENARIOS against the common settlement core. Across
65 expenses I independently credited each payer and debited each participant
by the integer quotient plus one minor unit in creation order for each
unit of remainder. Every balance matched. All 17 suggested payments went
from a negative to a positive balance and settled the ten ledgers exactly.
The four-person trip gives +259.06, +58.06, −126.89 and −190.23 in GBP.
The 46-expense fixture settled in four payments. S4 and S5 need none.

## Follow-up

These five checks apply to the stated revisions. Recheck changed financial
code if a candidate moves after review. This record is separate from the
five household branch assessments.
