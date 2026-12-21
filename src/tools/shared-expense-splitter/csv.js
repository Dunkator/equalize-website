// Two CSV files (W06-P01 B "Settlement: separate balance and transfer exports").
// Typed columns from the result model; text is formula-guarded by js/ui/csv.js.
// Balances carry signed decimals (positive receives, negative pays) beside a
// word, so the file reads without knowing the sign convention.

import { csvAmount } from '/js/adapters/money.js';
import { POSITION } from './text.js';

export const BALANCES_FILE = 'expense-balances.csv'; // also front matter tool.csvFilename
export const TRANSFERS_FILE = 'expense-payments.csv';

export function balanceColumns(model) {
  return [
    { key: 'person', label: 'Person', type: 'text' },
    { key: 'paid', label: 'Paid', type: 'decimal' },
    { key: 'share', label: 'Fair share', type: 'decimal' },
    { key: 'balance', label: 'Balance', type: 'decimal' },
    { key: 'position', label: 'Position', type: 'enum', values: Object.values(POSITION) },
    { key: 'currency', label: 'Currency', type: 'currency', values: [model.currency] }
  ];
}

export const balanceRows = model => model.people.map(person => ({
  person: person.name,
  paid: csvAmount(person.paid, model.currency),
  share: csvAmount(person.share, model.currency),
  balance: csvAmount(person.balance, model.currency),
  position: POSITION[person.position],
  currency: model.currency
}));

export function transferColumns(model) {
  return [
    { key: 'order', label: 'Payment', type: 'integer' },
    { key: 'from', label: 'From', type: 'text' },
    { key: 'to', label: 'To', type: 'text' },
    { key: 'amount', label: 'Amount', type: 'decimal' },
    { key: 'currency', label: 'Currency', type: 'currency', values: [model.currency] }
  ];
}

/** One row per payment, in the core's order. An already balanced ledger gives the heading row only. */
export const transferRows = model => model.transfers.map((transfer, i) => ({
  order: i + 1,
  from: transfer.from,
  to: transfer.to,
  amount: csvAmount(transfer.amount, model.currency),
  currency: model.currency
}));
