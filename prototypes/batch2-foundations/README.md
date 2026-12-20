# W06-P05 Batch 2 foundations

Framework-independent ES modules for the [amended W06-P04 specifications](../../docs/w06-p04-batch2-approved.md). The only public entry point is `src/index.mjs`. All operations are synchronous and pure. The integration supplies the two approved core namespaces so there is no dependency on a particular worktree layout and no vendored copy of either core.

| Dependency | Reviewed commit | Entry point |
| --- | --- | --- |
| W06-P02 household core | `9f0b93ad15f344a99a3de486d536b67266e804e5` | `prototypes/household-core/src/index.mjs` |
| W06-P03 financial core | `ef580529da8e7d4fc569f1d391d5b24b10795d9e` | `prototypes/financial-core/src/index.mjs` |

## Calculation contracts

Pass the imported `financial-core/1` and `household-core/1` namespaces to `createBatch2Foundations({ financial, household })`. The factory returns four functions below. The catalogue exports, `paymentCadences`, `roundMinorRatio` and `VERSION` are available directly from the entry point.

Each calculation and `roundMinorRatio` returns `{ok:true, version:'batch2-foundations/1', value, warnings:[]}` or `{ok:false, version, errors:[{code,path,message}]}`. Expected validation failures report the first issue at a zero-based field path and return no partial value. The adapter can map that path to a field. Supply plain records and dense arrays. Unexpected programming errors propagate.

Supply money as decimal strings, and keep returned money in BigInt minor units. Format for display or export through the financial core. Where a stable identity is required, provide `id` starting with an ASCII letter, followed by up to 159 letters, digits, hyphens or underscores, plus a unique whole `creationIndex` from 0 to 1,000,000. Retain these across edits. Optional fields can be omitted unless noted.

### Cadence and annualisation

| Cadence ID | Schedule interval | Annual factor |
| --- | --- | ---: |
| `weekly` | 7 days | 52 |
| `biweekly` | 14 days | 26 |
| `monthly` | 1 month | 12 |
| `quarterly` | 3 months | 4 |
| `yearly` | 12 months | 1 |

- `roundMinorRatio(numerator, divisor)` uses a nonnegative BigInt numerator and positive BigInt divisor, and rounds half up once.
- `convertPeriodAmount({currency,amount,from,to})` accepts a nonnegative amount and cadence IDs. It returns `{currency,from,to,sourceAmount,amount}` with the original and converted minor units.
- `calculateAnnualisedBills({currency,bills})` accepts 1–100 rows `{amount,cadence,label?}` with positive amounts. It returns `{currency,bills,weekly,monthly,annualised}`. Returned bill rows retain the input order and contain normalised labels, BigInt amounts and cadence IDs. The exact annualised estimate under the planning factors is rounded only when deriving weekly and monthly equivalents. Dated calendars can contain a different number of occurrences.

### Anchored bills

`generateBillOccurrences({month,currency,bills})` accepts an ISO `YYYY-MM` and 1–100 rows `{id,creationIndex,label?,amount,cadence,firstDueDate}`. Dates are `YYYY-MM-DD` in 2000–2100. Results contain `{month,currency,total,occurrences}` with occurrences `{id,billId,label,date,cadence,amount,clamped}`. IDs are `billId@date`. A short month can clamp that occurrence's day. Following months still use the original anchor. Weekly and two-weekly offsets start at the first due date. A valid month with no occurrences returns an empty array and `0n` total. Supply explicit future months to inspect dates beyond the selected month. The tool adapter owns the session paid-state and next-payment rules in C2 of the specification.

### Grocery budget

```js
const batch2 = createBatch2Foundations({ financial, household });
const result = batch2.calculateGroceryBudget({
  currency: 'GBP', budget: '70', period: 'weekly', mode: 'percentage',
  categories: [{ id: 'produce', creationIndex: 0, label: 'Produce', percent: '35' }],
  actualSpent: '40',
  dateRange: { startDate: '2027-01-01', endDate: '2027-01-07', asOfDate: '2027-01-05' },
});
// result.value.daily.amount is 1000n (GBP 10.00 per day).
```

`period` defaults to `monthly` and also accepts `weekly` and `biweekly`. `mode` defaults to `amount`. Categories default to empty and accept up to 12 stable rows with a label and `amount` or decimal-string `percent`, depending on mode. `householdSize` is an optional integer from 1 to 20. `note` is optional single-line text up to 240 characters. `actualSpent` can be omitted or blank. With a `dateRange`, supply an explicit value, including zero. The range must cover the same entered budget period. An average daily amount can round up by a minor unit and is presented as an average, never a per-day guarantee.

The result includes the currency, period, mode, budget, household size, note, categories, allocated and unallocated amounts, weekly and monthly equivalents, and optional per-person average. Category rows retain input order and expose the exact reconciled `amount`, plus `percentBasisPoints` in percentage mode. The result also includes `actualSpent`, signed `balance`, positive `overage` or zero, optional `daily`, and `utilisation` with `basis` (`actual` or `allocated`) and `basisPoints`. `daily` contains the three date strings, `remainingDays` and `amount`. Missing comparisons and an expired daily figure use `null` as documented in the specification. Treat basis points as BigInt, and render percentages with their calculation basis. For example, `11429n` means 114.29%.

## Catalogues and print handoff

| Export | Contents |
| --- | --- |
| `shoppingCatalogue` | 183 suggestions, 9 categories, 9 quick-add IDs, 2 eight-item starters and 55 suggestions with aliases |
| `mentalLoadCatalogue` | 50 responsibilities across 10 topics, with the 6 original starter flags |
| `apartmentCatalogue` | 100 entries across 8 categories, 15 starters, 33 essentials, priority groups and furnishing/household applicability |

Catalogue records are deeply frozen. Derive editable drafts from copies. Shopping rows have `{id,label,categoryId,aliases?}`, and starters refer to item IDs. Mental load rows have `{id,title,categoryId,starter?}`. Apartment rows add `priority`, `kind`, `essential` and optional `furnishing` and `household` applicability. Missing applicability means any profile. Use these data to render search, presets and user states in the eventual adapter. Preserve original IDs as source lineage when copying to the draft.

Shopping provenance is in `shoppingCatalogue.source`. The read-only source was the Flutter default catalogue at `lib/features/shopping/data/category_mock_data.dart` and alternate terms in `lib/features/shopping/providers/shopping_list_provider.dart`, inspected at `1eb3ded29db3790d7135a1ac7ddc7cfa22efd1b5`. Curation omits eight alcohol suggestions, uses generic product terms, groups bread and wraps under Bakery and adds UK/US search aliases. No app runtime code or media is part of this branch.

The W04 print adapter can use these stable IDs, order, labels, quantities, dates, priorities and amount/status fields in semantic snapshots. C2 and B of the specification describe the tracker and calendar handoff; styling, page layout, theme selection and browser print verification belong to the print integration.

## Verification

From this worktree on Windows PowerShell with Node 24:

```powershell
$env:EQUALIZE_FINANCIAL_CORE = 'D:\Flutter Apps\equalize-financial-core\prototypes\financial-core\src\index.mjs'
$env:EQUALIZE_HOUSEHOLD_CORE = 'D:\Flutter Apps\equalize-household-core\prototypes\household-core\src\index.mjs'
node --test prototypes/batch2-foundations/test/*.test.mjs
npm.cmd test
```

The two variables can point to the approved modules in any absolute local location. The Batch 2 suite uses Node built-ins and checks calculation, Gregorian anchoring, rejection without partial totals, catalogue counts and references, and precision. `npm.cmd test` is the existing Eleventy parity, launch, campaign and baseline suite. Integration fixtures in D remain for later UI, print and accessibility work.
