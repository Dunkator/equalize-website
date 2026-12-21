// Display wording shared by the screen result, print, CSV and copy, so the four
// never drift apart. Text only: no dates are worked out here (the cores supply
// every date and weekday) and no amount is calculated (formatMoney only formats
// the core's BigInt minor units).

import { formatMoney } from '/js/adapters/money.js';

/** Cadence ids are the Batch 2 core's (docs/w06-batch2-foundations.md). */
export const CADENCE = Object.freeze({
  weekly: 'Weekly',
  biweekly: 'Every 2 weeks',
  monthly: 'Monthly',
  quarterly: 'Every 3 months',
  yearly: 'Yearly'
});

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** "2027-01" → "January 2027". */
export const monthLabel = month => `${MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;

/** "2027-01" → "January" (for phrases like "due in January"). */
export const monthName = month => MONTHS[Number(month.slice(5, 7)) - 1];

/** Short print date from an ISO date and its core weekday (0 = Monday): "Fri 1 Jan". */
export const shortDate = (date, weekday) => `${DAYS[weekday]} ${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1].slice(0, 3)}`;

/** "Friday 1 January 2027" → "Friday 1 January" (the year is in the heading). */
export const withoutYear = label => label.replace(/ \d{4}$/, '');

/** 31 → "31st", 29 → "29th". Only days 29–31 can move, but any day reads correctly. */
export function ordinal(n) {
  const tens = n % 100;
  const suffix = tens >= 11 && tens <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th';
  return `${n}${suffix}`;
}

/** The adjustment label kept on a clamped occurrence (spec C2 §5). */
export const movedText = anchorDay => `Moved from the ${ordinal(anchorDay)}`;

export const count = (n, noun = 'payment') => `${n} ${noun}${n === 1 ? '' : 's'}`;

/** Status words for one occurrence: never colour alone (spec C2 §6, X01). */
export function statusWords(o) {
  const words = [o.paid ? 'Paid' : o.overdue ? 'Overdue' : o.dueToday ? 'Due today' : null];
  if (o.clamped) words.push(movedText(o.anchorDay));
  return words.filter(Boolean);
}

/** One word for tables and CSV: Paid, Overdue, Due today or Unpaid. */
export const statusWord = o => (o.paid ? 'Paid' : o.overdue ? 'Overdue' : o.dueToday ? 'Due today' : 'Unpaid');

/** "Alex", "Alex and Sam", "Alex, Sam and Jo". */
export function joinList(items) {
  if (items.length <= 1) return items.join('');
  return items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
}

/** "Rent £950.00" (the agenda, calendar and print entries). */
export const entryText = (o, currency) => `${o.name} ${formatMoney(o.amount, currency)}`;

/** The overdue and due-today sentence under the totals. */
export function overdueText(model) {
  const money = minor => formatMoney(minor, model.currency);
  const overdue = model.occurrences.filter(o => o.overdue);
  const today = model.occurrences.filter(o => o.dueToday);
  const parts = [];
  // Only worth saying when some of this month's payments were due before today.
  if (overdue.length === 0) parts.push(model.occurrences.some(o => o.date < model.today) ? 'Nothing this month is overdue.' : '');
  else if (overdue.length <= 3) parts.push(`Overdue: ${joinList(overdue.map(o => `${o.name} ${money(o.amount)}, due ${withoutYear(o.dateLabel)}`))}.`);
  else parts.push(`${overdue.length} payments are overdue. Each one is marked Overdue in the list.`);
  if (today.length) parts.push(`Due today: ${joinList(today.map(o => `${o.name} ${money(o.amount)}`))}.`);
  return parts.filter(Boolean).join(' ');
}

/** The next upcoming payment, in words. */
export const nextText = (next, currency) => (next
  ? `${next.name} ${formatMoney(next.amount, currency)}, due ${next.dateLabel}`
  : 'No unpaid payment falls due from today onwards.');

/** Why dates moved this month, or null. */
export function clampText(model) {
  const moved = model.occurrences.filter(o => o.clamped);
  if (!moved.length) return null;
  const days = [...new Set(moved.map(o => ordinal(o.anchorDay)))];
  return `${monthLabel(model.month)} has no ${joinList(days)}, so ${moved.length === 1 ? 'a payment usually due then is' : 'payments usually due then are'} shown on the last day of the month, marked "Moved". The following months go back to the usual day.`;
}

/** How paid ticks behave (spec C2 §4), shared by the screen and print. */
export const TICKS_TEXT = 'Paid ticks are kept on this page only. Each tick belongs to one payment: its bill, date, amount and currency. Changing a bill\u2019s amount, dates or the currency clears its ticks, and changing it back does not restore them. Refreshing or closing the page clears every tick.';

export const REPEAT_TEXT = 'Payments repeat from each bill\u2019s first due date: every 7 or 14 days, or on the same day every 1, 3 or 12 months. Weekends and public holidays never move a payment.';
