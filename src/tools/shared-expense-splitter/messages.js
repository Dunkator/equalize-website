// Error copy (R3: names the person or expense, issue.subject). Falls back to the shared bank.
// Covers every code settleExpenses can return for this form, plus the page's own client codes.

import { messageFor } from '/js/adapters/core-messages.js';

const cap = text => text.charAt(0).toUpperCase() + text.slice(1);
const lowerFirst = text => text.charAt(0).toLowerCase() + text.slice(1);
const subject = issue => issue.subject || 'this expense';
const person = issue => issue.subject || 'this person';
const possessive = name => `${name}\u2019s`;

/** "<What it is about>: <the shared message>", e.g. "The amount for Taxi: use no more than 2 decimal places." */
const about = what => issue => `${cap(what(issue))}: ${lowerFirst(messageFor({ code: issue.code, path: issue.path, message: issue.message }))}`;
const amountOf = issue => `the amount for ${subject(issue)}`;

const AMOUNT = /^expenses\[\d+\]\.amount$/;
const PAYER = /^expenses\[\d+\]\.payerId$/;
const SHARED = /^expenses\[\d+\]\.participantIds$/;
const NAME = /^members\[\d+\]\.name$/;

export const messages = Object.freeze({
  REQUIRED: [
    [AMOUNT, issue => `Enter the amount paid for ${subject(issue)}.`],
    [NAME, issue => `Enter a name for ${person(issue)}.`]
  ],
  NOT_POSITIVE: [[AMOUNT, issue => `Enter an amount above zero for ${subject(issue)}.`]],
  INVALID_DECIMAL: [[AMOUNT, issue => `Enter the amount for ${subject(issue)} using digits and an optional decimal point, for example 24.50 or 1,250.00.`]],
  EXCESS_PRECISION: [[AMOUNT, about(amountOf)]],
  AMOUNT_LIMIT: [[AMOUNT, about(amountOf)]],
  // Client code: a leading minus sign. Refunds and repayments are outside this calculator (C3.11).
  NEGATIVE_AMOUNT: issue => `Enter the amount for ${subject(issue)} without a minus sign. Refunds and repayments can\u2019t be entered: add only what still needs sharing.`,
  PAYER_REQUIRED: issue => `Choose who paid for ${subject(issue)}.`,
  PARTICIPANTS_REQUIRED: issue => `Choose at least one person who shared ${subject(issue)}.`,
  NO_EXPENSES: 'Add at least one expense to work out who owes whom.',
  EMPTY: 'Add at least one expense to work out who owes whom.',
  // The core reports an empty participant list as a count outside 1 to 20.
  INVALID_COUNT: [[SHARED, issue => `Choose at least one person who shared ${subject(issue)}.`]],
  UNKNOWN_MEMBER: [
    [PAYER, issue => `Choose who paid for ${subject(issue)} from the people listed.`],
    [SHARED, issue => `Choose who shared ${subject(issue)} from the people listed.`]
  ],
  DUPLICATE_MEMBER: [[SHARED, issue => `Choose each person only once for ${subject(issue)}.`]],
  INVALID_TEXT: [
    [NAME, issue => `Enter ${possessive(person(issue))} name on a single line.`],
    [/^expenses\[\d+\]\.label$/, issue => `Describe ${subject(issue)} on a single line.`]
  ],
  NAME_TOO_LONG: [[NAME, issue => `Shorten ${possessive(person(issue))} name to 40 characters or fewer.`]],
  DUPLICATE_NAME: issue => `${cap(person(issue))} is listed more than once. Give each person a different name.`
});
