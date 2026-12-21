// Error copy for the rent split calculator (plan §8 "Messages"; Wave 1
// refinement R3: every message names the person or bedroom it is about).
// tool.js passes the affected row's visible name as issue.subject ("Alex",
// "person 2", "Bedroom 1"). Lookup: this file (by code, then by path) → the
// shared bank (js/adapters/core-messages.js) → the core's text → generic.

import { messageFor } from '/js/adapters/core-messages.js';

const cap = text => text.charAt(0).toUpperCase() + text.slice(1);
const lowerFirst = text => text.charAt(0).toLowerCase() + text.slice(1);
const subject = issue => issue.subject || 'this person';
const possessive = name => `${name}\u2019s`;

/** "<What it is about>: <the shared message>", e.g. "Alex's income: use no more than 2 decimal places." */
const about = what => issue => `${cap(what(issue))}: ${lowerFirst(messageFor({ code: issue.code, path: issue.path, message: issue.message }))}`;
const income = issue => `${possessive(subject(issue))} income`;
const size = issue => `the size of ${subject(issue)}`;

// Codes about a typed number: name the person's income or the bedroom's size.
const NUMBER = [[/^members\[\d+\]\.income$/, about(income)], [/^rooms\[\d+\]\.weight$/, about(size)]];

export const messages = Object.freeze({
  REQUIRED: [
    [/^amount$/, 'Enter the total rent.'],
    [/^periodLabel$/, 'Describe the period the rent covers, for example every four weeks.'],
    [/^members\[\d+\]\.name$/, issue => `Enter a name for ${subject(issue)}.`],
    [/^members\[\d+\]\.income$/, issue => `Enter ${possessive(subject(issue))} income. Enter 0 if they have no income.`],
    [/^rooms\[\d+\]\.name$/, issue => `Enter a name for ${subject(issue)}.`],
    [/^rooms\[\d+\]\.weight$/, issue => `Enter the size of ${subject(issue)}.`],
    [/^commonPercent$/, 'Enter the shared-space percentage, from 0 to 100.']
  ],
  NOT_POSITIVE: [
    [/^amount$/, 'Enter a rent above zero.'],
    [/^rooms\[\d+\]\.weight$/, issue => `Enter a size above zero for ${subject(issue)}.`]
  ],
  INVALID_DECIMAL: [
    [/^amount$/, 'Enter the rent using digits and an optional decimal point, for example 1250 or 1,250.00.'],
    [/^members\[\d+\]\.income$/, issue => `Enter ${possessive(subject(issue))} income using digits and an optional decimal point, for example 2500.00.`],
    [/^rooms\[\d+\]\.weight$/, issue => `Enter the size of ${subject(issue)} as a number, for example 12.5.`]
  ],
  EXCESS_PRECISION: NUMBER,
  AMOUNT_LIMIT: NUMBER,
  INVALID_TEXT: [[/^members\[\d+\]\.name$/, issue => `Enter ${possessive(subject(issue))} name on a single line.`]],
  NAME_TOO_LONG: [[/^members\[\d+\]\.name$/, issue => `Shorten ${possessive(subject(issue))} name to 40 characters or fewer.`]],
  DUPLICATE_NAME: issue => `${cap(subject(issue))} is listed more than once. Give each person a different name.`,
  DUPLICATE_ROOM_NAME: issue => `More than one bedroom is called ${subject(issue)}. Give each bedroom a different name.`,
  ZERO_INCOME: 'At least one person needs an income above zero to split by income.',
  ROOM_REQUIRED: issue => `Choose a bedroom for ${subject(issue)}.`,
  EMPTY_ROOM: issue => `Nobody is in ${subject(issue)}. Choose it for someone, or remove it.`,
  // The core reports an empty bedroom as a short occupant list (mapped to the bedroom's name field).
  INVALID_COUNT: [[/^rooms\[\d+\]\.name$/, issue => `Nobody is in ${subject(issue)}. Choose it for someone, or remove it.`]],
  UNASSIGNED: 'Choose a bedroom for every person.',
  MULTIPLE_ROOMS: issue => `Choose one bedroom only for ${subject(issue)}.`,
  INVALID_PERCENT: 'Enter the shared-space percentage as a whole number from 0 to 100.'
});
