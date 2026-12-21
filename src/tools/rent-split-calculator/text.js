// Display wording shared by the screen result, print, CSV and copy, so the four
// never drift apart. Text only; no calculation (the money core does the maths).

import { formatMoney } from '/js/adapters/money.js';
import { formatHundredths } from '/js/adapters/shares.js';

export const METHODS = Object.freeze({ equal: 'Equally', income: 'By income', room: 'By room size' });
export const METHOD_PHRASE = Object.freeze({ equal: 'split equally', income: 'split by income', room: 'split by room size' });
export const BASIS = Object.freeze({ 'take-home': 'take-home pay', gross: 'pay before tax' });
export const INCOME_PERIOD = Object.freeze({ monthly: 'Monthly', yearly: 'Yearly', weekly: 'Weekly' });
export const UNITS = Object.freeze({ m2: 'm²', ft2: 'ft²', custom: '' });

/** Period wording. period: { key: 'monthly' | 'weekly' | 'custom', label }. */
export const periodText = period => ({
  // "£1,200.00 a month"
  after: period.key === 'monthly' ? 'a month' : period.key === 'weekly' ? 'a week' : `(${period.label})`,
  // "each month" (section asides)
  each: period.key === 'monthly' ? 'each month' : period.key === 'weekly' ? 'each week' : period.label,
  // "per month" (beside a headline figure)
  per: period.key === 'monthly' ? 'per month' : period.key === 'weekly' ? 'per week' : period.label,
  // CSV and copy
  name: period.key === 'monthly' ? 'Monthly' : period.key === 'weekly' ? 'Weekly' : period.label
});

/** "12 m²", "150 ft²" or "weight 2"; digits pads to line sizes up ("12.0 m²"). */
export function sizeText(hundredths, unit, digits = 0) {
  const value = formatHundredths(hundredths, digits);
  return UNITS[unit] ? `${value} ${UNITS[unit]}` : `weight ${value}`;
}

/** "Alex", "Alex and Sam", "Alex, Sam and Jo". */
export function joinNames(names) {
  if (names.length <= 1) return names.join('');
  return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
}

/** The rounding sentence: currency-agnostic ("£0.01", "JP¥1", "KWD 0.001"). */
export const roundingText = model => model.method === 'room'
  ? `Amounts are worked out to the nearest ${formatMoney(1n, model.currency)}. In the shared-space part, any leftover goes to the people whose exact shares had the largest remainders; in the bedroom part, first to the bedrooms with the largest remainders, then within a shared bedroom to the person listed first. Ties go to whoever or whichever is listed first, so the shares add up to exactly ${formatMoney(model.total, model.currency)}.`
  : `Amounts are worked out to the nearest ${formatMoney(1n, model.currency)}. Any leftover amount goes to the people whose exact shares had the largest remainders (a tie goes to the person listed first), so the shares add up to exactly ${formatMoney(model.total, model.currency)}.`;

/** Column heading and phrase for what bedrooms are measured by. */
export const SIZE_LABEL = unit => (UNITS[unit] ? 'Size' : 'Weight');
export const measuredText = (total, unit, digits) => (UNITS[unit]
  ? `by size (${sizeText(total, unit, digits)} in all)`
  : `by agreed weight (a total weight of ${formatHundredths(total, digits)})`);

/**
 * R4 in the result: who received leftover units in an EQUAL split, read from the
 * core's amounts (people above the smallest amount received one unit each). No
 * recalculation. Returns a sentence, or null when the split was exact.
 */
export function leftoverText(people, pick, currency, what) {
  const amounts = people.map(pick);
  const least = amounts.reduce((a, b) => (b < a ? b : a));
  const extra = people.filter((p, i) => amounts[i] > least);
  if (!extra.length) return null;
  const unit = formatMoney(1n, currency);
  const left = formatMoney(BigInt(extra.length), currency);
  return `${what} didn't divide exactly, so ${left} was left over. ${joinNames(extra.map(p => p.name))} ${extra.length === 1 ? 'pays' : 'each pay'} ${unit} more, because ties go to the person listed first.`;
}
