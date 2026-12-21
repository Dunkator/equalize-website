// CSV columns (W06-P01 B, "Bills: bill, member, equal amount, proportional amount,
// difference, currency"), exactly those six; "member" reads "Person" as in rent.
// One row per bill per person, in bill order then creation order. Raw incomes and
// income percentages are never exported (C2.7). Text is guarded by js/ui/csv.js.

import { csvAmount } from '/js/adapters/money.js';

export function csvColumns(model) {
  return [
    { key: 'bill', label: 'Bill', type: 'text' },
    { key: 'person', label: 'Person', type: 'text' },
    { key: 'equal', label: 'Equal amount', type: 'decimal' },
    { key: 'proportional', label: 'Proportional amount', type: 'decimal' },
    // Signed: proportional minus equal; positive means more than an equal share.
    { key: 'difference', label: 'Difference', type: 'decimal' },
    { key: 'currency', label: 'Currency', type: 'currency', values: [model.currency] }
  ];
}

export function csvRows(model) {
  const names = new Map(model.people.map(person => [person.id, person.name]));
  return model.bills.flatMap(bill => bill.lines.map(line => ({
    bill: bill.label,
    person: names.get(line.memberId),
    equal: csvAmount(line.equal, model.currency),
    proportional: csvAmount(line.proportional, model.currency),
    difference: csvAmount(line.difference, model.currency),
    currency: model.currency
  })));
}
