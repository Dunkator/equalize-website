// Display wording shared by the screen result, print, CSV and copy, so the four
// never drift apart. Text only; no calculation (the money core does the maths).
// Explanations may read the core's amounts (who received a leftover penny), never
// re-derive them.

import { formatMoney } from '/js/adapters/money.js';

export const BASIS = Object.freeze({ 'take-home': 'take-home pay', gross: 'pay before tax' });
export const INCOME_PERIOD = Object.freeze({ monthly: 'Monthly', yearly: 'Yearly', weekly: 'Weekly' });

const PERIODS = Object.freeze({
  monthly: { after: 'a month', each: 'each month', per: 'per month', name: 'Monthly', of: 'monthly' },
  weekly: { after: 'a week', each: 'each week', per: 'per week', name: 'Weekly', of: 'weekly' },
  yearly: { after: 'a year', each: 'each year', per: 'per year', name: 'Yearly', of: 'yearly' }
});

/** Bill period wording. period: { key: 'monthly' | 'weekly' | 'yearly' | 'custom', label }. */
export const periodText = period => PERIODS[period.key] || {
  after: `(${period.label})`, each: period.label, per: period.label, name: period.label, of: null
};

/** "£418.97 of monthly bills" or "£418.97 of bills (every quarter)". */
export const billsOf = (amount, period) => {
  const words = periodText(period);
  return words.of ? `${amount} of ${words.of} bills` : `${amount} of bills ${words.after}`;
};

/** "monthly take-home pay", "yearly pay before tax". */
export const incomeWords = model => `${INCOME_PERIOD[model.incomePeriod].toLowerCase()} ${BASIS[model.incomeBasis]}`;

export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

/** "Alex", "Alex and Sam", "Alex, Sam and Jo". */
export function joinNames(names) {
  if (names.length <= 1) return names.join('');
  return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
}

export const possessive = name => `${name}\u2019s`;

/**
 * The signed difference in words (never colour alone): positive means more than
 * an equal share (W06-P01 C2.4). "£100.00 more than an equal share".
 */
export function differenceText(difference, currency) {
  if (difference === 0n) return 'The same as an equal share';
  const size = formatMoney(difference < 0n ? -difference : difference, currency);
  return `${size} ${difference > 0n ? 'more' : 'less'} than an equal share`;
}

/** Shorter form for print cards and copy: "£31.03 more than an equal split". */
export function differenceShort(difference, currency) {
  if (difference === 0n) return 'The same either way';
  const size = formatMoney(difference < 0n ? -difference : difference, currency);
  return `${size} ${difference > 0n ? 'more' : 'less'} than an equal split`;
}

/** The smallest unit as money: "£0.01", "JP¥1", "KWD 0.001". */
export const unitText = currency => formatMoney(1n, currency);

/** "pence" for pounds; otherwise the smallest unit as an amount. */
export const nearestText = currency => (currency === 'GBP' ? 'whole pence' : `units of ${unitText(currency)}`);

/**
 * R4 for the equal split, read from the core's per-bill amounts: on a bill that
 * didn't divide exactly, everyone above the smallest share received one leftover
 * unit. Returns [{ person, count }] for people who received any, in creation order,
 * and the number of bills that didn't divide exactly. No recalculation.
 */
export function equalLeftovers(model) {
  const counts = new Map(model.people.map(p => [p.id, 0]));
  let uneven = 0;
  for (const bill of model.bills) {
    const amounts = bill.lines.map(line => line.equal);
    const least = amounts.reduce((a, b) => (b < a ? b : a));
    const extra = bill.lines.filter(line => line.equal > least);
    if (!extra.length) continue;
    uneven++;
    for (const line of extra) counts.set(line.memberId, counts.get(line.memberId) + 1);
  }
  return { uneven, people: model.people.filter(p => counts.get(p.id) > 0).map(person => ({ person, count: counts.get(person.id) })) };
}

/** The per-line rounding explanation (I5), with the equal split's leftovers named. */
export function roundingLines(model) {
  const unit = unitText(model.currency);
  const lines = [`Each bill is split on its own, to the nearest ${unit}, and then the bills are added up. On every bill, both ways add up to the bill exactly: any leftover goes to the people whose exact shares had the largest remainders, and a tie goes to the person listed first.`];
  const { uneven, people } = equalLeftovers(model);
  if (uneven) {
    const who = people.map(({ person, count }) => `${formatMoney(BigInt(count), model.currency)} for ${person.name}`);
    lines.push(`With an equal split, ${uneven === 1 ? '1 bill didn\u2019t' : `${uneven} bills didn\u2019t`} divide exactly. Across ${uneven === 1 ? 'it' : 'them'}, the leftovers came to ${joinNames(who)}.`);
  }
  if (model.bills.length > 1) {
    lines.push(`Because each bill is rounded separately, the totals can differ by a few ${model.currency === 'GBP' ? 'pennies' : `units of ${unit}`} from splitting all the bills as one amount.`);
  }
  return lines;
}
