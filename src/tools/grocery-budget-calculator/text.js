// Display wording shared by the screen result, print, CSV and copy, so the four
// never drift apart. Text only: no calculation (the Batch 2 core does the maths)
// and no date arithmetic (dates are compared as ISO strings, never counted).

import { formatMoney } from '/js/adapters/money.js';

/** The approved estimate wording (P04 C1, "Approved estimate wording"), verbatim. */
export const ESTIMATE_NOTE = 'We use 52 weeks per year to estimate an average month. Your spending in a particular month may differ.';

/** Period names: the select, CSV and print. biweekly is the core's id for a fortnight. */
export const PERIOD_NAME = Object.freeze({ monthly: 'Calendar month', weekly: 'Week', biweekly: 'Fortnight', custom: 'Dates you chose' });
export const PERIOD_CSV = Object.freeze({ monthly: 'monthly', weekly: 'weekly', biweekly: 'fortnightly', custom: 'custom' });
export const MODE_NAME = Object.freeze({ amount: 'by amount', percentage: 'by percentage' });

const LONG = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const parts = iso => Object.fromEntries(LONG.formatToParts(new Date(iso + 'T00:00:00Z')).map(p => [p.type, p.value]));

/** "2027-01-05" → "5 January 2027" (named month, never shifted by time zone). */
export const longDate = iso => LONG.format(new Date(iso + 'T00:00:00Z'));

/** "1 to 7 January 2027", "29 April to 1 May 2027", "22 December 2027 to 25 January 2028", or one date. */
export function rangeText(start, end) {
  if (start === end) return longDate(start);
  const a = parts(start);
  const b = parts(end);
  if (a.year !== b.year) return `${longDate(start)} to ${longDate(end)}`;
  if (a.month !== b.month) return `${a.day} ${a.month} to ${longDate(end)}`;
  return `${a.day} to ${longDate(end)}`;
}

export const dayCount = n => `${n} day${n === 1 ? '' : 's'}`;
export const people = n => `${n} ${n === 1 ? 'person' : 'people'}`;

/** Basis points as a display percentage: 11429n → "114.29%"; trim: 3500n → "35%". */
export function percentText(points, { trim = false, plain = false } = {}) {
  const p = BigInt(points);
  let text = `${p / 100n}.${(p % 100n).toString().padStart(2, '0')}`;
  if (trim) text = text.replace(/\.?0+$/, '');
  return plain ? text : text + '%';
}

/** Wording for the budget's own period. */
export function periodWords(model) {
  const range = model.dateRange;
  switch (model.period) {
    case 'weekly': return { after: 'a week', per: 'per week', label: 'Weekly budget' };
    case 'biweekly': return { after: 'a fortnight', per: 'per fortnight', label: 'Fortnightly budget' };
    case 'monthly': return { after: 'a month', per: 'per month', label: 'Monthly budget' };
    default: return { after: `for ${rangeText(range.startDate, range.endDate)}`, per: `for ${dayCount(range.days)}`, label: 'Budget for your dates' };
  }
}

/** The dates line under the budget: "1 to 7 January 2027 (7 days)", or null without dates. */
export const datesLine = model => (model.dateRange ? `${rangeText(model.dateRange.startDate, model.dateRange.endDate)} (${dayCount(model.dateRange.days)})` : null);

/**
 * Weekly and monthly figures with the approved labels: the amount entered keeps
 * its own name ("Monthly budget"); a converted amount is an estimate ("Estimated
 * monthly equivalent"). The core supplies both amounts.
 */
export function equivalents(model) {
  return [
    { key: 'weekly', estimate: model.period !== 'weekly', amount: model.weekly,
      label: model.period === 'weekly' ? 'Weekly budget' : 'Estimated weekly equivalent' },
    { key: 'monthly', estimate: model.period !== 'monthly', amount: model.monthly,
      label: model.period === 'monthly' ? 'Monthly budget' : 'Estimated monthly equivalent' }
  ];
}

/** "From £100.00 a week" or "From £350.00 for 22 December 2027 to 25 January 2028": the original beside an estimate. */
export const fromText = model => `From ${formatMoney(model.budget, model.currency)} ${periodWords(model).after}`;

/** Utilisation in words, with its basis and the full value (the bar caps; the text never does). */
export function usageText(model) {
  const money = minor => formatMoney(minor, model.currency);
  const pct = percentText(model.usage.points);
  if (model.usage.basis === 'allocated') {
    return `${pct} of the budget is allocated to categories (${money(model.allocated)} of ${money(model.budget)}).`;
  }
  if (model.overage > 0n) return `${pct} of the budget spent: ${money(model.actualSpent)} of ${money(model.budget)}, ${money(model.overage)} over budget.`;
  return `${pct} of the budget spent: ${money(model.actualSpent)} of ${money(model.budget)}.`;
}

/** The daily line, or null when there is no dated spending comparison. */
export function dailyText(model) {
  const daily = model.daily;
  if (!daily) return null;
  const money = minor => formatMoney(minor, model.currency);
  if (daily.amount === null) return `The period ended on ${longDate(daily.endDate)}, so there is no daily amount.`;
  const from = daily.asOfDate > daily.startDate ? daily.asOfDate : daily.startDate;
  const span = rangeText(from, daily.endDate);
  if (model.overage > 0n || model.balance === 0n) return `${money(daily.amount)} a day: nothing is left to spend for the ${dayCount(daily.remainingDays)} left (${span}).`;
  const lead = daily.asOfDate < daily.startDate ? 'The period hasn\u2019t started yet, so every day is left: ' : '';
  return `${lead}${money(daily.amount)} a day for the ${dayCount(daily.remainingDays)} left (${span}).`;
}

/** Why the daily amount may not multiply back to the balance (shown beside the exact balance). */
export const dailyRounding = model => `The daily amount is rounded once, to the nearest ${formatMoney(1n, model.currency)}, so the days added together may differ slightly from the exact amount left.`;

/** The rounding sentence, currency-agnostic ("£0.01", "JP¥1", "KWD 0.001"). */
export const roundingText = model => (model.mode === 'percentage' && model.categories.length
  ? `Amounts are worked out to the nearest ${formatMoney(1n, model.currency)}. Percentages share the budget out exactly: leftover units go to the largest remainders, a tie goes to the category listed first and the unallocated part comes last, so everything adds up to ${formatMoney(model.budget, model.currency)}.`
  : `Amounts are worked out to the nearest ${formatMoney(1n, model.currency)}, and the categories plus the unallocated amount add up to ${formatMoney(model.budget, model.currency)} exactly.`);
