// CSV columns (spec C2 §6): due_date,bill,cadence,amount,currency,paid_status,overdue,
// one row per occurrence in the selected month. Text is guarded by js/ui/csv.js.
// A valid month with no payments downloads the heading row only; tool.js says why.

import { csvAmount } from '/js/adapters/money.js';
import { CADENCE } from './text.js';

export const csvColumns = model => [
  { key: 'due_date', label: 'due_date', type: 'date' },
  { key: 'bill', label: 'bill', type: 'text' },
  { key: 'cadence', label: 'cadence', type: 'enum', values: Object.values(CADENCE).map(c => c.toLowerCase()) },
  { key: 'amount', label: 'amount', type: 'decimal' },
  { key: 'currency', label: 'currency', type: 'currency', values: [model.currency] },
  { key: 'paid_status', label: 'paid_status', type: 'enum', values: ['paid', 'unpaid'] },
  { key: 'overdue', label: 'overdue', type: 'enum', values: ['yes', 'no'] }
];

export const csvRows = model => model.occurrences.map(o => ({
  due_date: o.date,
  bill: o.name,
  cadence: CADENCE[o.cadence].toLowerCase(),
  amount: csvAmount(o.amount, model.currency),
  currency: model.currency,
  paid_status: o.paid ? 'paid' : 'unpaid',
  overdue: o.overdue ? 'yes' : 'no'
}));
