# W06-P03 financial core

Standalone ES modules for the three financial tools. Import only from
`prototypes/financial-core/src/index.mjs`. All functions are pure and synchronous.
They need a JavaScript runtime with BigInt and ES modules. No package installation,
browser services or framework setup is required.

The contract follows the approved W06-P01 record,
sections B, C1–C3 and D. The specification lives in the sibling worktree on
`w06/household-core` at `9f0b93ad15f344a99a3de486d536b67266e804e5`. To read it
without that directory, run `git show 9f0b93ad15f344a99a3de486d536b67266e804e5:docs/w06-p01-batch1-approved.md`.

## Quick start

Run from the financial worktree root with Node 24 in module mode.

```js
import {
  splitRent, compareBills, settleExpenses, parseMoney, formatMoney, allocateEqual,
} from './prototypes/financial-core/src/index.mjs';

const members = [
  { id: 'A', creationIndex: 0, name: 'Person 1', income: '3000' },
  { id: 'B', creationIndex: 1, name: 'Person 2', income: '2000' },
];
const draft = { currency: 'GBP', members };
const rent = splitRent({
  ...draft, amount: '1200', method: 'room', roomUnit: 'm2', commonPercent: 50,
  rooms: [
    { id: 'room1', creationIndex: 0, weight: '10', occupantIds: ['A'] },
    { id: 'room2', creationIndex: 1, weight: '20', occupantIds: ['B'] },
  ],
});
// rent.value.contributions amounts are 50000n and 70000n.
const bills = compareBills({ ...draft, bills: [{ label: 'Utilities', amount: '1000' }] });
// bills.value.contributions differences are 10000n and -10000n.
const ledger = settleExpenses({
  ...draft, expenses: [{ amount: '90', payerId: 'A', participantIds: ['A', 'B'] }],
});
// ledger.value.transfers is [{ fromId: 'B', toId: 'A', amount: 4500n }].
const parsed = parseMoney('1,234.50', 'GBP');
if (parsed.ok) {
  const shares = allocateEqual(parsed.value, members);
  if (shares.ok) {
    const display = formatMoney(shares.value[0].amount, 'GBP'); // display.value is '617.25'
  }
}
```

## Public contract

Every function returns one of these shapes. `VERSION` is the contract identifier.

```js
({ ok: true, version: 'financial-core/1', value: result, warnings: [] })
({ ok: false, version: 'financial-core/1',
   errors: [{ code: 'EXCESS_PRECISION', path: 'bills[1].amount', message: 'Use at most 2 decimal places.' }] })
```

Check `ok` first. Expected validation errors return the first issue and no partial
result. Paths use zero-based input indices, even when results follow creation order.
Use the code and path to focus the right field. Preserve the original draft.
Unexpected programming errors propagate. Warnings are reserved and currently empty.

Inputs are plain records and dense arrays. Omit optional fields to use defaults.
Give each calculator an explicit `currency` and 2–20 `members`. Each member needs
`{ id, creationIndex, name }` and may need `income`. IDs start with an ASCII letter
followed by up to 159 ASCII letters, digits, hyphens or underscores. Creation indices
are unique nonnegative safe integers. Preserve IDs and indices across display edits.
Names are trimmed, NFC-normalised single-line text up to 40 Unicode code points.
Use distinct names after case and whitespace normalisation. The adapter seeds
generic names. Bill and expense labels may be blank.

Each calculator returns a `value` containing `currency`, `total` and a new `members`
array with only id, creationIndex and name, plus the fields below. Member, room
and allocation results follow ascending creation index. Bill and expense rows
retain input order. Join results to names by ID. Treat returned records as immutable.

### Currency and allocation

| Export | Value on success |
| --- | --- |
| `currencyPrecision` | Frozen lookup. GBP, USD, EUR, CAD, AUD, NZD, INR, SGD and ZAR have 2 places, JPY 0, KWD 3. |
| `defaultCurrency(locale)` | Case-insensitive en-GB → GBP, en-US → USD, other strings → null for explicit selection. |
| `parseMoney(text, currency)` | Nonnegative BigInt minor units. |
| `formatMoney(minor, currency)` | Signed, ungrouped decimal string with fixed precision. Supply the ISO currency alongside it. |
| `allocateEqual(total, recipients)` | Array of `{ id, amount }` for 1–20 recipients with id and creationIndex. |
| `allocateWeighted(total, recipients)` | Same shape. Each recipient also supplies a nonnegative BigInt `weight`, at least one positive. |

Use uppercase ISO codes. One session has one currency. A member, bill or expense
with a conflicting currency fails. No currency conversion is performed. Enter money
as a digit string with an optional decimal fraction and optional groups of three
separated by commas. Outer whitespace is trimmed. Write `0.50` for half a pound.
Signs, exponents, currency symbols, malformed groups, incomplete decimals, numbers
and excess places (including trailing zeroes) fail. Zero differs from blank.
The maximum per monetary input is 999,999,999 major units including any fraction.
The limit does not constrain aggregate results.

All monetary outputs and low-level allocation totals are BigInt minor units.
Keep them as BigInt through display and export formatting. Do not convert through
Number, decimal percentages or JSON. Allocation accepts zero totals. Each share
starts at the integer quotient of total times weight divided by total weight.
Distribute leftover minor units in descending remainder order, breaking ties by
earlier creation index. Equal allocation uses weight one. Zero weights get zero.
Repeated ties can favour the same person across rows and sessions.

### `splitRent(input)`

Supply positive `amount`, optional `period` (default `monthly`, e.g. `weekly` or
a custom label) and `method`. Only the active method's fields are required.

- `equal` is the default. Equal and income results include `method`, `period`,
  `contributions: [{ memberId, amount }]` and exact `proportions` before rounding.
- `income` uses individual member incomes and the shared income fields below.
- `room` takes 1–20 `rooms` with `{ id, creationIndex, weight, occupantIds }`.
  Supply one `roomUnit` for all rooms, either `m2` (default), `ft2` or `custom`.
  Weight is a positive decimal string with at most two places regardless of currency.
  Every room must be occupied and each member must appear exactly once.
  `commonPercent` is a whole Number from 0 through 100. The default 50 is editable.

Room results include method, period, roomUnit, commonPercent, commonTotal,
privateTotal, rooms and contributions. Each room returns its id, creationIndex,
weightHundredths (BigInt), occupantIds and privateTotal. Each contribution includes
memberId, roomId, common, private and amount. The common pool rounds half up once
to minor units. The private pool is the exact complement. Split common equally
among people, private by room weight, then each room equally among its occupants.
At the room level ties use room creation order, including when display order changes.

### `compareBills(input)` and income fields

Pass 1–100 `bills` with positive `amount` and optional `label` (default `Bill 1`, etc.).
The single bill `period` defaults to `monthly`. Every member participates.

- `incomeMode` defaults to `individual`. Supply each member's nonnegative monetary
  `income`. Total income must be positive.
- In `combined` mode supply positive `combinedIncome` and all individual incomes
  except the last-created member's. Omit or leave that income blank. The engine
  derives it by subtraction and rejects a negative residual. Keep this field
  read-only and recheck its identity after any roster change.
- Shared `incomePeriod` defaults to `monthly` and `incomeBasis` to `take-home`
  with `gross` also accepted. All periods are nonblank labels. No conversion or
  affordability calculation is performed. Income and bill periods may differ.

Income results include incomeMode, incomePeriod, incomeBasis and
`proportions: [{ memberId, numerator, denominator }]`. The numerator and denominator
are exact individual and total incomes in minor units. **Both are sensitive.**
Omit them from default exports. Equal rent uses 1 and member count instead.
Only display percentages are approximate.

Bill results also include period, bills and contributions. Each bill returns
label, amount and contributions. Both per-line and aggregate contributions use
`{ memberId, equal, proportional, difference }`. Positive difference means more
than equal. Each method rounds each bill independently before summing. Two
one-penny bills for three equal incomes both give the penny to the first member.
Splitting two pennies once would give the second penny to someone else.

### `settleExpenses(input)`

Pass 1–200 `expenses` with positive amount, one payerId, explicit nonempty
participantIds and optional label (default `Expense 1`, etc.). The adapter initially
selects all IDs. Requiring the array keeps deleted participants detectable.
One participant is valid. The payer can be outside the subset. For joint payments
supply one row per paid portion. Each row rounds independently. Refunds and
repayments are outside this contract.

- `expenses` contains label, amount, payerId and `allocations: [{ memberId, amount }]`
  for just the participants.
- `balances` contains `{ memberId, paid, share, balance }`. Balance equals paid
  minus share. Positive receives, negative pays.
- `transfers` contains ordered `{ fromId, toId, amount }` instructions. Match the
  largest remaining debt and credit after each step, transferring the smaller
  magnitude. Earlier creation wins ties. Each step clears at least one balance.
  At most n−1 transfers are needed for n positive or negative balances, with no
  claim of minimum count. A recipient may differ from an original payer.
- `balanced` means the submitted ledger was already balanced. Show “Already balanced”
  for true. Otherwise render each transfer as “B pays A …” with amount and ISO code.
  No payment is executed.

## Integration handoff

1. Reuse the public calculations and formatter. Keep UI drafts in memory, send
   explicit selections, resolve references before deletion, and confirm currency
   changes before clearing monetary fields. Preserve non-monetary structure.
2. Map `EMPTY` on bills or expenses to an empty state. Map `REQUIRED`,
   `INVALID_DECIMAL`, `EXCESS_PRECISION`, `AMOUNT_LIMIT`, `NOT_POSITIVE`,
   `ZERO_INCOME`, `NEGATIVE_RESIDUAL`, `UNKNOWN_MEMBER` and other issues by field.
   Invalidate results on relevant edits. Block exports until successful recalculation.
3. Explain the rounding rules above. Keep the tools free, use neutral wording and
   show assumptions. Render all text literally. Add accessible input/error handling,
   print layouts, explicit copy and formula-safe CSV exports only in the adapter.
   Export only approved columns, with separate balances and transfers.
4. Keep personal data out of storage, requests, URLs, metadata and telemetry.
   Keep new analytics disabled. Build paths, release and integration need approval.
   The approved bill and settlement routes are `/tools/split-bills-by-income/` and
   `/tools/shared-expense-splitter/`.

## Verification

From the isolated worktree root run the following commands with Node v24.14.0.

```sh
node --test prototypes/financial-core/test/*.test.mjs
node --test --experimental-test-coverage prototypes/financial-core/test/*.test.mjs
node --test tests/*.test.cjs
```

The final command runs the pre-existing W02 baseline, campaign and launch tests.
The financial tests cover F1–F4, F6, F15, R1–R7, I1–I7 and S1–S8. Literal text
and source isolation checks cover only core aspects of F7–F9. F5, browser privacy,
rendering, accessibility, export, print, clipboard and published-page checks
require the future framework and UI.
