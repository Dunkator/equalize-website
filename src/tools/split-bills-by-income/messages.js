// Error copy (R3: names the person or bill, issue.subject). Falls back to the shared bank.
// Covers every compareBills code a person can trigger, plus the page's own client codes
// (BLANK_BILL). Codes only a programming error can produce get the shared generic message.

import { messageFor } from '/js/adapters/core-messages.js';

const cap = text => text.charAt(0).toUpperCase() + text.slice(1);
const lowerFirst = text => text.charAt(0).toLowerCase() + text.slice(1);
const subject = issue => issue.subject || 'this person';
const bill = issue => issue.subject || 'this bill';
const possessive = name => `${name}\u2019s`;

/** "<What it is about>: <the shared message>", e.g. "Alex's income: use no more than 2 decimal places." */
const about = what => issue => `${cap(what(issue))}: ${lowerFirst(messageFor({ code: issue.code, path: issue.path, message: issue.message }))}`;

// Codes about a typed number: name the income, the bill or the combined income.
const NUMBER = [
  [/^members\[\d+\]\.income$/, about(issue => `${possessive(subject(issue))} income`)],
  [/^bills\[\d+\]\.amount$/, about(issue => `the amount for ${bill(issue)}`)],
  [/^combinedIncome$/, about(() => 'the combined household income')]
];

export const messages = Object.freeze({
  REQUIRED: [
    [/^bills\[\d+\]\.amount$/, issue => `Enter the amount for ${bill(issue)}.`],
    [/^periodLabel$/, 'Describe the period the bills cover, for example every quarter.'],
    [/^combinedIncome$/, 'Enter the combined household income.'],
    [/^members\[\d+\]\.name$/, issue => `Enter a name for ${subject(issue)}.`],
    [/^members\[\d+\]\.income$/, issue => `Enter ${possessive(subject(issue))} income. Enter 0 if they have no income.`]
  ],
  // A row left completely blank among real bills: never dropped silently.
  BLANK_BILL: issue => `Enter an amount for ${bill(issue)}, or remove it.`,
  NOT_POSITIVE: [
    [/^bills\[\d+\]\.amount$/, issue => `Enter an amount above zero for ${bill(issue)}.`],
    [/^combinedIncome$/, 'Enter a combined household income above zero.']
  ],
  INVALID_DECIMAL: [
    [/^bills\[\d+\]\.amount$/, issue => `Enter the amount for ${bill(issue)} using digits and an optional decimal point, for example 85 or 1,250.00.`],
    [/^members\[\d+\]\.income$/, issue => `Enter ${possessive(subject(issue))} income using digits and an optional decimal point, for example 2500.00.`],
    [/^combinedIncome$/, 'Enter the combined household income using digits and an optional decimal point, for example 5000 or 5,000.00.']
  ],
  EXCESS_PRECISION: NUMBER,
  AMOUNT_LIMIT: NUMBER,
  INVALID_TEXT: [
    [/^members\[\d+\]\.name$/, issue => `Enter ${possessive(subject(issue))} name on a single line.`],
    [/^bills\[\d+\]\.label$/, issue => `Enter the name of ${bill(issue)} on a single line.`]
  ],
  NAME_TOO_LONG: [[/^members\[\d+\]\.name$/, issue => `Shorten ${possessive(subject(issue))} name to 40 characters or fewer.`]],
  DUPLICATE_NAME: issue => `${cap(subject(issue))} is listed more than once. Give each person a different name.`,
  // On the first income field, so the summary link lands where the fix is.
  ZERO_INCOME: 'At least one person needs an income above zero to split by income.',
  // issue.subject is "Alex’s income" or "the incomes for Alex and Sam added together" (tool.js).
  NEGATIVE_RESIDUAL: issue => `The combined household income is less than ${issue.subject || 'the incomes you entered'}. Check the combined income and each income you entered.`,
  // The page always leaves the worked-out income blank; kept for completeness.
  DERIVED_INCOME: 'This income is worked out from the combined household income, so it stays blank.',
  EMPTY: 'Add at least one bill, with its amount, to compare.'
});
