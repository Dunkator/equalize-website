// Error copy (R3: names the bill, issue.subject). Covers every code the Batch 2
// bill core (generateBillOccurrences) and this page's client checks can raise
// on these fields; anything else falls back to the shared bank.

import { messageFor } from '/js/adapters/core-messages.js';

const cap = text => text.charAt(0).toUpperCase() + text.slice(1);
const lowerFirst = text => text.charAt(0).toLowerCase() + text.slice(1);
const subject = issue => issue.subject || 'this bill';
const possessive = name => `${name}\u2019s`;

/** "<Whose amount>: <the shared message>", e.g. "Rent's amount: use no more than 2 decimal places." */
const about = what => issue => `${cap(what(issue))}: ${lowerFirst(messageFor({ code: issue.code, path: issue.path, message: issue.message }))}`;
const amount = issue => `${possessive(subject(issue))} amount`;
const AMOUNT = /^bills\[\d+\]\.amount$/;
const DATE = /^bills\[\d+\]\.firstDueDate$/;
const LABEL = /^bills\[\d+\]\.label$/;
const YEAR = 'Enter a year from 2000 to 2100.';

export const messages = Object.freeze({
  REQUIRED: [
    [/^year$/, 'Enter the year to show, for example 2027.'],
    [AMOUNT, issue => `Enter the amount for ${subject(issue)}.`],
    [DATE, issue => `Enter the date ${subject(issue)} is first due.`]
  ],
  NOT_POSITIVE: [[AMOUNT, issue => `Enter an amount above zero for ${subject(issue)}.`]],
  INVALID_DECIMAL: [[AMOUNT, issue => `Enter the amount for ${subject(issue)} using digits and an optional decimal point, for example 49.99.`]],
  EXCESS_PRECISION: [[AMOUNT, about(amount)]],
  AMOUNT_LIMIT: [[AMOUNT, about(amount)]],
  INVALID_DATE: [[DATE, issue => `Enter a real date from 2000 to 2100 for when ${subject(issue)} is first due.`]],
  // The year field holds the month's year; the core reports a bad month on "month".
  INVALID_YEAR: YEAR,
  INVALID_MONTH: YEAR,
  TEXT_LIMIT: [[LABEL, issue => `Shorten the name of ${subject(issue)} to 100 characters or fewer.`]],
  INVALID_TEXT: [[LABEL, issue => `Enter the name of ${subject(issue)} on a single line.`]],
  EMPTY: 'Add at least one bill.',
  ITEM_LIMIT: 'You can add up to 100 bills.',
  INVALID_CURRENCY: 'Choose a currency from the list.',
  CURRENCY_MISMATCH: 'Use the same currency for every bill.'
});
