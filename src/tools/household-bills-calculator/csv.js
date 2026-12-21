// CSV columns (W06-P04 C3.3), exactly: row_type,bill,frequency,amount,currency,
// weekly_equivalent,monthly_equivalent,annualised_estimate.
//   - one `bill` row per bill, in the order entered: bill, frequency, amount, currency;
//   - one `total` row: currency and the three equivalents from the core.
// The equivalents are left blank on bill rows, so summing a column never counts a
// bill twice. Text is guarded against spreadsheet formulas by js/ui/csv.js.

import { csvAmount } from '/js/adapters/money.js';
import { CADENCES, FREQUENCY } from './text.js';

export function csvColumns(model) {
  return [
    { key: 'row_type', label: 'row_type', type: 'enum', values: ['bill', 'total'] },
    { key: 'bill', label: 'bill', type: 'text' },
    { key: 'frequency', label: 'frequency', type: 'enum', values: CADENCES.map(c => FREQUENCY[c]) },
    { key: 'amount', label: 'amount', type: 'decimal' },
    { key: 'currency', label: 'currency', type: 'currency', values: [model.currency] },
    { key: 'weekly_equivalent', label: 'weekly_equivalent', type: 'decimal' },
    { key: 'monthly_equivalent', label: 'monthly_equivalent', type: 'decimal' },
    { key: 'annualised_estimate', label: 'annualised_estimate', type: 'decimal' }
  ];
}

export function csvRows(model) {
  const money = minor => csvAmount(minor, model.currency);
  return [
    ...model.bills.map(bill => ({
      row_type: 'bill',
      bill: bill.label,
      frequency: FREQUENCY[bill.cadence],
      amount: money(bill.amount),
      currency: model.currency
    })),
    {
      row_type: 'total',
      currency: model.currency,
      weekly_equivalent: money(model.weekly),
      monthly_equivalent: money(model.monthly),
      annualised_estimate: money(model.annualised)
    }
  ];
}
