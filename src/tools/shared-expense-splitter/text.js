// Display wording shared by the screen result, print, CSV and copy, so the four
// never drift apart. Text only; no calculation (the money core does the maths).

import { formatMoney } from '/js/adapters/money.js';

/** Where someone stands, from the sign of the core's balance (positive receives, negative pays). */
export const positionOf = balance => (balance > 0n ? 'receives' : balance < 0n ? 'pays' : 'even');
export const POSITION = Object.freeze({ receives: 'Receives', pays: 'Pays', even: 'Settled' });
export const TO_DO = Object.freeze({ receives: 'To receive', pays: 'To pay', even: 'Nothing to settle' });

/** The size of a balance, for wording that already says which way it goes ("Pays £45.00"). */
export const magnitude = value => (value < 0n ? -value : value);

/** "Alex", "Alex and Sam", "Alex, Sam and Jo". */
export function joinNames(names) {
  if (names.length <= 1) return names.join('');
  return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
}

/** "1 expense", "3 expenses". */
export const count = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

/** The payments heading: "Already balanced", "1 payment settles everything", "3 payments settle everything". */
export const paymentsHeading = n => (n === 0 ? 'Already balanced' : `${count(n, 'payment')} ${n === 1 ? 'settles' : 'settle'} everything`);
export const BALANCED_LINE = 'Already balanced: nobody needs to pay anyone.';

/** "Sam pays Alex £45.00" (W06-P01 C3.5). */
export const transferText = (transfer, currency) => `${transfer.from} pays ${transfer.to} ${formatMoney(transfer.amount, currency)}`;

/** "Receives £45.00", "Pays £45.00", "Settled". */
export const balanceText = (person, currency) => (person.position === 'even'
  ? POSITION.even
  : `${POSITION[person.position]} ${formatMoney(magnitude(person.balance), currency)}`);

/** Who shared an expense: "Everyone", or the names in the order they are listed. */
export const sharedText = expense => (expense.everyone ? 'Everyone' : joinNames(expense.sharedBy));

/** "Alex £3.34, Sam £3.33, Jo £3.33": each person's share of one expense, from the core's allocations. */
export const sharesText = (expense, currency) => expense.allocations.map(a => `${a.name} ${formatMoney(a.amount, currency)}`).join(', ');

/**
 * R4: the expenses that didn't divide exactly, and who took the leftover units.
 * Read from the core's allocations (people above the smallest share in an
 * expense received one unit each). No recalculation.
 * Returns [{ label, names }] in ledger order.
 */
export function leftovers(model) {
  const out = [];
  for (const expense of model.expenses) {
    const amounts = expense.allocations.map(a => a.amount);
    const least = amounts.reduce((a, b) => (b < a ? b : a));
    const extra = expense.allocations.filter(a => a.amount > least).map(a => a.name);
    if (extra.length) out.push({ label: expense.label, names: extra });
  }
  return out;
}

/** The leftover sentence for the result, or null when every expense divided exactly. */
export function leftoverText(model, { max = Infinity } = {}) {
  const list = leftovers(model);
  if (!list.length) return null;
  const unit = formatMoney(1n, model.currency);
  if (list.length > max) {
    return `${count(list.length, 'expense')} didn't divide exactly. In each, the leftover went ${unit} at a time to the people who shared it, in the order they're listed.`;
  }
  const items = list.map(item => `${item.label} (${joinNames(item.names)})`);
  return list.length === 1
    ? `${list[0].label} didn't divide exactly, so ${joinNames(list[0].names)} ${list[0].names.length === 1 ? 'has' : 'each have'} ${unit} more in their share, because the leftover goes to the people listed first.`
    : `These expenses didn't divide exactly, so the people listed first took the extra ${unit} in each: ${items.join('; ')}.`;
}

/** The rounding rule, currency-agnostic ("£0.01", "JP¥1", "KWD 0.001"). */
export const roundingText = model => `Amounts are worked out to the nearest ${formatMoney(1n, model.currency)}, one expense at a time, so each expense's shares add up to exactly what was paid. Rounding each expense separately can give a slightly different result from splitting the combined total once.`;

/** "How this was worked out", as sentences (screen; print uses a shorter form). */
export function methodLines(model) {
  const lines = ['Each expense is split equally between the people who shared it. A balance is what someone paid minus their fair share: a positive balance receives money, and a negative balance pays.'];
  if (model.balanced) {
    lines.push('Everyone paid exactly their fair share, so there is nothing to settle.');
  } else {
    lines.push('The payments pair the largest amount owed with the largest amount due, one step at a time. So someone may pay a person who didn\u2019t pay for anything they shared. Once every payment is made, everyone is even.');
  }
  lines.push(leftoverText(model) || 'Every expense divided exactly, with nothing left over.');
  lines.push(roundingText(model));
  return lines;
}
