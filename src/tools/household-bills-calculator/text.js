// Display wording shared by the screen result, print, CSV and copy, so the four
// never drift apart. Text only; no calculation (the Batch 2 core does the maths,
// and the annual factors themselves come from the core's paymentCadences).

import { paymentCadences } from '/js/core/batch2/calculations.mjs';
import { formatMoney } from '/js/adapters/money.js';

/** Cadence ids in the order the form offers them (W06-P04 C3: five shared cadences). */
export const CADENCES = Object.freeze(['weekly', 'biweekly', 'monthly', 'quarterly', 'yearly']);

/** The core's annual factor for a cadence: 52, 26, 12, 4 or 1. */
export const factorOf = cadence => paymentCadences[cadence].annualFactor;

/** "How often" as the select and the CSV say it. "Biweekly" is avoided: in the UK it can mean
    twice a week. Short enough that the closed select never truncates in a row card (640 px). */
export const FREQUENCY = Object.freeze({
  weekly: 'Weekly',
  biweekly: 'Every 2 weeks',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  yearly: 'Yearly'
});

/** After an amount: "£40.00 a week", "£10.00 every 2 weeks", "£25.00 a quarter". */
export const EVERY = Object.freeze({
  weekly: 'a week',
  biweekly: 'every 2 weeks',
  monthly: 'a month',
  quarterly: 'a quarter',
  yearly: 'a year'
});

/** The five factors in words, from the core: "weekly × 52, every 2 weeks × 26, …". */
export const factorsText = () => CADENCES.map(c => `${FREQUENCY[c].toLowerCase()} \u00d7 ${factorOf(c)}`).join(', ');

export const ESTIMATE = 'Annualised cost estimate';
export const billCount = n => `${n} bill${n === 1 ? '' : 's'}`;

/** "Monthly (× 12)": the frequency with its factor, for tables. */
export const frequencyWithFactor = cadence => `${FREQUENCY[cadence]} (\u00d7 ${factorOf(cadence)})`;

/**
 * The rounding sentence for the two averages. Whether either average was
 * rounded is a check on core output (does it divide exactly?), not a new amount.
 */
export function roundingText(model) {
  const unit = formatMoney(1n, model.currency);
  const week = model.weekly * 52n === model.annualised;
  const month = model.monthly * 12n === model.annualised;
  if (week && month) return 'The estimate divides exactly by 12 and by 52, so neither average needed rounding.';
  const [which, sum] = !week && !month ? ['Each average is', '12 average months or 52 average weeks']
    : !week ? ['The average week is', '52 average weeks'] : ['The average month is', '12 average months'];
  return `${which} rounded once to the nearest ${unit}, with halves rounded up, so ${sum} may not add up to the estimate exactly.`;
}

/** H01: the annualised figure is a planning estimate, not a calendar-year total. */
export const CAVEAT = 'This is a planning estimate, not the total for a particular year. A calendar year is 52 weeks and a day (two in a leap year), so a weekly bill can fall due 53 times in some years and a bill paid every two weeks 27 times. What you actually pay in a given year depends on the payment dates, which this calculator doesn\u2019t use.';

/** The short form of the caveat, for print notes and the copied summary. */
export const CAVEAT_SHORT = 'A planning estimate: an actual year can have 53 weekly or 27 two-weekly payment dates, so a real year\u2019s total can differ.';
