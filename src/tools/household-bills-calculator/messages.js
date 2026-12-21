// Error copy (R3: names the bill, issue.subject). Covers every code the page and
// calculateAnnualisedBills can raise for this form; the shared bank is the fallback.
// Identity and record codes (INVALID_ID, DUPLICATE_ID, …) cannot come from a correct
// page and keep the shared generic message.

import { messageFor } from '/js/adapters/core-messages.js';

const cap = text => text.charAt(0).toUpperCase() + text.slice(1);
const lowerFirst = text => text.charAt(0).toLowerCase() + text.slice(1);
const subject = issue => issue.subject || 'this bill';

/** "<Bill>'s amount: <the shared message>", e.g. "Energy: use no more than 2 decimal places." */
const about = issue => `${cap(subject(issue))}: ${lowerFirst(messageFor({ code: issue.code, path: issue.path, message: issue.message }))}`;

const AMOUNT = /^bills\[\d+\]\.amount$/;
const LABEL = /^bills\[\d+\]\.label$/;
const CADENCE = /^bills\[\d+\]\.cadence$/;

export const messages = Object.freeze({
  REQUIRED: [[AMOUNT, issue => `Enter an amount for ${subject(issue)}.`]],
  NOT_POSITIVE: [[AMOUNT, issue => `Enter an amount above zero for ${subject(issue)}, or remove the bill.`]],
  INVALID_DECIMAL: [[AMOUNT, issue => `Enter the amount for ${subject(issue)} using digits and an optional decimal point, for example 42.50.`]],
  EXCESS_PRECISION: [[AMOUNT, about]],
  AMOUNT_LIMIT: [[AMOUNT, about]],
  TEXT_LIMIT: [[LABEL, issue => `Shorten the name of ${subject(issue)} to 100 characters or fewer.`]],
  INVALID_TEXT: [[LABEL, issue => `Enter the name of ${subject(issue)} on a single line.`]],
  // A select cannot normally send an unknown cadence; if one arrives (F03), say where.
  INVALID_CADENCE: [[CADENCE, issue => `Choose how often ${subject(issue)} is paid.`]],
  INVALID_CURRENCY: 'Choose a currency from the list.',
  CURRENCY_MISMATCH: 'Enter every bill in the same currency.',
  EMPTY: 'Add at least one bill.',
  ITEM_LIMIT: 'You can add up to 100 bills.'
});
