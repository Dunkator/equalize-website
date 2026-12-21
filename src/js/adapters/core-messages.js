// Shared copy for core error codes (v1, decision B5; contract request C-2).
//
// Lookup order for one issue (messageFor):
//   1. the tool's own messages.js entry for the code (optionally by path);
//   2. this shared bank;
//   3. the core's own message text;
//   4. the generic message.
// tests/framework/adapters.test.cjs collects every code the cores can emit
// (fail('CODE'), unique(..., 'CODE'), coreValue overrides, warnings) and fails
// if one is missing here, so a new core code cannot reach a page without copy.
//
// An entry is a string, or a function of the issue for copy that depends on
// numbers only the core knows (limits, decimal places). Functions read the
// core message, never user text.

import { UNEXPECTED } from '../ui/errors.js';

export const GENERIC = UNEXPECTED;

// "Use at most 2 decimal places." → 2; null when the core text changes shape.
const numbers = message => (String(message).match(/\d[\d,]*/g) || []).map(n => n.replaceAll(',', ''));
const orFallback = (text, fallback) => (text ? text : fallback);

// Codes a correct page cannot produce (types, identifiers, internal records).
// If one ever reaches a person, they see the generic message, entries kept.
const INTERNAL = [
  'INVALID_MINOR', 'INVALID_DIVISOR', 'INVALID_WEIGHT', 'INVALID_ID', 'INVALID_OBJECT',
  'INVALID_RECORD', 'INVALID_LIST', 'MISSING_ROW', 'INVALID_ORDER', 'INVALID_LOCALE',
  'INVALID_COMPLETION', 'IDENTITY_LIMIT', 'DUPLICATE_ID', 'DUPLICATE_INDEX',
  'DUPLICATE_CREATION_INDEX', 'DUPLICATE_ASSIGNMENT_INDEX', 'DUPLICATE_OCCURRENCE',
  'DUPLICATE_TASK_DATE', 'DUPLICATE_SOURCE', 'UNKNOWN_CATALOGUE_TASK', 'INVALID_MODE',
  'INVALID_CADENCE', 'INVALID_CHOICE', 'INVALID_RECURRENCE', 'DATE_RANGE'
];

export const coreMessages = Object.freeze({
  ...Object.fromEntries(INTERNAL.map(code => [code, GENERIC])),

  // Amounts and numbers
  REQUIRED: 'Enter a value.',
  INVALID_DECIMAL: 'Enter an amount using digits and an optional decimal point, for example 1250.50.',
  EXCESS_PRECISION: issue => {
    const [places] = numbers(issue.message);
    if (places === '0') return 'Enter a whole amount, with no decimal places.';
    return orFallback(places && `Use no more than ${places} decimal place${places === '1' ? '' : 's'}.`, issue.message);
  },
  AMOUNT_LIMIT: 'Enter an amount no larger than 999,999,999.',
  NOT_POSITIVE: 'Enter an amount greater than zero.',
  INVALID_INTEGER: issue => {
    const [min, max] = numbers(issue.message);
    return orFallback(min !== undefined && max !== undefined && `Enter a whole number from ${min} to ${max}.`, issue.message);
  },
  INVALID_PERCENT: issue => (/whole/i.test(issue.message) ? 'Enter a whole percentage from 0 to 100.' : 'Enter a percentage from 0 to 100, with up to two decimal places.'),
  OVER_ALLOCATED: 'The amounts add up to more than the total. Lower one or more of them.',
  OVER_ALLOCATED_PERCENT: 'The percentages add up to more than 100%. Lower one or more of them.',
  ZERO_WEIGHTS: 'At least one share needs to be greater than zero.',
  ZERO_INCOME: 'At least one income needs to be greater than zero.',
  DERIVED_INCOME: 'Leave this income blank. It is worked out from the combined income.',
  NEGATIVE_RESIDUAL: 'The combined income is less than the incomes entered for each person. Check the amounts.',

  // Currency
  INVALID_CURRENCY: 'Choose a currency from the list.',
  CURRENCY_MISMATCH: 'Use the same currency for every amount.',

  // Rows and lists
  EMPTY: 'Add at least one entry before calculating.',
  INVALID_COUNT: issue => {
    const [min, max] = numbers(issue.message);
    return orFallback(min !== undefined && max !== undefined && `Add between ${min} and ${max} entries.`, issue.message);
  },
  ITEM_LIMIT: issue => {
    const [max] = numbers(issue.message);
    return orFallback(max && `You can add up to ${max} entries.`, issue.message);
  },

  // Text and names
  INVALID_TEXT: 'Enter this as a single line of text.',
  TEXT_LIMIT: issue => {
    const [max] = numbers(issue.message);
    return orFallback(max && `Use ${max} characters or fewer.`, issue.message);
  },
  NAME_TOO_LONG: 'Use 40 characters or fewer.',
  DUPLICATE_NAME: 'Give each person a different name.',
  DUPLICATE_MEMBER_NAME: 'Give each person a different name.',
  DUPLICATE_LABEL: 'Give each category a different name.',
  DUPLICATE_ROOM_NAME: 'Give each room a different name.',
  DUPLICATE_TASK: 'This room already has a task with that name.',
  DUPLICATE_MEMBER: 'Choose each person only once.',

  // People, rooms and tasks
  MULTIPLE_ROOMS: 'Put each person in one room only.',
  UNASSIGNED: 'Put every person in a room.',
  UNKNOWN_MEMBER: 'Choose someone from the list of people.',
  UNKNOWN_ROOM: 'Choose a room from the list.',
  UNKNOWN_TASK: 'Choose a task from the list.',
  ROOM_REQUIRED: 'Choose a room for this task.',
  INELIGIBLE_ASSIGNEE: 'The fixed person must also be one of the people who can do this task.',

  // Dates
  INVALID_DATE: 'Enter a real date, for example 2026-03-31.',
  INVALID_MONTH: 'Choose a month.',
  REVERSED_DATES: 'Choose an end date on or after the start date.',
  PERIOD_LENGTH: 'The dates need to cover the whole period you chose.',
  START_NOT_WEEK_BOUNDARY: 'Start on the first day of the week you chose.',
  DUPLICATE_WEEKDAY: 'Choose each day only once.',
  WEEKDAY_NOT_PREFERRED: 'Pick days that are among your cleaning days.'
});

// Non-blocking warnings (household workload). Shown beside a result, never as errors.
export const coreWarnings = Object.freeze({
  INCOMPLETE_ESTIMATES: 'Time totals only include tasks with a time estimate.',
  TIME_GUIDE_EXCEEDED: 'Some days go over the daily time guide you set.'
});

// Placement reasons on cleaning-schedule occurrences (not errors).
export const coreReasons = Object.freeze({
  MONTH_END_CLAMP: 'Moved to the last day of a shorter month.',
  PREFERRED_WEEKDAY: 'Moved to your nearest cleaning day.'
});

function resolve(entry, issue) {
  if (typeof entry === 'string') return entry;
  if (typeof entry === 'function') return entry(issue) || null;
  if (Array.isArray(entry)) {
    // Path-specific copy: [[/^members\[\d+\]\.income$/, 'Enter an income.'], ..., 'default']
    for (const item of entry) {
      if (Array.isArray(item) && item[0] instanceof RegExp && item[0].test(issue.path || '')) return resolve(item[1], issue);
      if (!Array.isArray(item)) return resolve(item, issue);
    }
  }
  return null;
}

/** Plain-English message for one core issue ({ code, path, message }). */
export function messageFor(issue, toolMessages = {}) {
  const own = Object.hasOwn(toolMessages, issue.code) ? resolve(toolMessages[issue.code], issue) : null;
  if (own) return own;
  const shared = Object.hasOwn(coreMessages, issue.code) ? resolve(coreMessages[issue.code], issue) : null;
  if (shared) return shared;
  return typeof issue.message === 'string' && issue.message ? issue.message : GENERIC;
}

/** Message for a warning ({ code, ... }); tool copy first. */
export function warningFor(warning, toolMessages = {}) {
  return resolve(toolMessages[warning.code], warning) || coreWarnings[warning.code] || warning.message || '';
}
