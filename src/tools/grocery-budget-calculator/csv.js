// CSV (W06-P04 C1.5): exactly the approved columns, one typed row per figure.
// The planning note is never exported. Estimates are named in row_type
// ("monthly_estimate"); the amount entered keeps its own ("monthly_budget").
// Text is guarded by js/ui/csv.js; amounts are ungrouped at full precision.

import { csvAmount } from '/js/adapters/money.js';
import { PERIOD_CSV, percentText, equivalents } from './text.js';

const ROW_TYPES = [
  'budget', 'category', 'allocated', 'unallocated',
  'weekly_budget', 'weekly_estimate', 'monthly_budget', 'monthly_estimate', 'per_person',
  'actual_spent', 'balance', 'daily_average', 'utilisation_actual', 'utilisation_allocated'
];

export function csvColumns(model) {
  return [
    { key: 'row_type', label: 'row_type', type: 'enum', values: ROW_TYPES },
    { key: 'period', label: 'period', type: 'enum', values: Object.values(PERIOD_CSV) },
    { key: 'household_size', label: 'household_size', type: 'integer' },
    { key: 'category', label: 'category', type: 'text' },
    { key: 'amount', label: 'amount', type: 'decimal' },
    { key: 'currency', label: 'currency', type: 'currency', values: [model.currency] },
    { key: 'percent', label: 'percent', type: 'decimal' },
    { key: 'start_date', label: 'start_date', type: 'date' },
    { key: 'end_date', label: 'end_date', type: 'date' },
    { key: 'as_of_date', label: 'as_of_date', type: 'date' },
    { key: 'remaining_days', label: 'remaining_days', type: 'integer' }
  ];
}

export function csvRows(model) {
  const amount = minor => csvAmount(minor, model.currency);
  const base = { period: PERIOD_CSV[model.period], currency: model.currency };
  const range = model.dateRange ? { start_date: model.dateRange.startDate, end_date: model.dateRange.endDate } : {};
  const rows = [{ ...base, ...range, row_type: 'budget', household_size: model.householdSize, amount: amount(model.budget) }];
  for (const c of model.categories) {
    rows.push({ ...base, row_type: 'category', category: c.label, amount: amount(c.amount), percent: c.points === null ? null : percentText(c.points, { plain: true }) });
  }
  rows.push({ ...base, row_type: 'allocated', amount: amount(model.allocated) });
  rows.push({ ...base, row_type: 'unallocated', amount: amount(model.unallocated) });
  for (const e of equivalents(model)) {
    rows.push({ ...base, row_type: `${e.key}_${e.estimate ? 'estimate' : 'budget'}`, amount: amount(e.amount) });
  }
  if (model.perPerson !== null) rows.push({ ...base, row_type: 'per_person', household_size: model.householdSize, amount: amount(model.perPerson) });
  if (model.actualSpent !== null) {
    rows.push({ ...base, row_type: 'actual_spent', amount: amount(model.actualSpent) });
    // Signed: a negative balance is the amount over budget.
    rows.push({ ...base, row_type: 'balance', amount: amount(model.balance) });
  }
  if (model.daily) {
    const d = model.daily;
    rows.push({ ...base, row_type: 'daily_average', amount: d.amount === null ? null : amount(d.amount), start_date: d.startDate, end_date: d.endDate, as_of_date: d.asOfDate, remaining_days: d.remainingDays });
  }
  rows.push({ ...base, row_type: `utilisation_${model.usage.basis}`, percent: percentText(model.usage.points, { plain: true }) });
  return rows;
}
