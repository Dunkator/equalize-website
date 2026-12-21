// Error copy (R3: names the category, issue.subject). Falls back to the shared bank.
// For date paths, tool.js gives the chosen period as the subject, so a message can
// say what a week, a fortnight or a calendar month needs.

import { messageFor } from '/js/adapters/core-messages.js';

const cap = text => text.charAt(0).toUpperCase() + text.slice(1);
const lowerFirst = text => text.charAt(0).toLowerCase() + text.slice(1);
const subject = issue => issue.subject || 'this category';
const possessive = name => `${name}\u2019s`;

/** "<What it is about>: <the shared message>", e.g. "Produce's amount: use no more than 2 decimal places." */
const about = what => issue => `${cap(typeof what === 'function' ? what(issue) : what)}: ${lowerFirst(messageFor({ code: issue.code, path: issue.path, message: issue.message }))}`;
const amountOf = issue => `${possessive(subject(issue))} amount`;

// Codes about a typed amount: name the field.
const NUMBER = [
  [/^budget$/, about('the budget')],
  [/^actualSpent$/, about('what you\u2019ve spent')],
  [/^categories\[\d+\]\.amount$/, about(amountOf)]
];
const DATE = { startDate: 'start date', endDate: 'end date', asOfDate: 'date you\u2019ve spent up to' };
const dateName = issue => DATE[issue.path.split('.')[1]];
const LENGTH = {
  weekly: 'A week runs for 7 days, counting the start date. Leave the end date blank to use the 7th day, or choose \u201cDates I choose\u201d.',
  biweekly: 'A fortnight runs for 14 days, counting the start date. Leave the end date blank to use the 14th day, or choose \u201cDates I choose\u201d.',
  monthly: 'For a calendar month, use the 1st to the last day of the same month, for example 2027-02-01 to 2027-02-28. Or choose \u201cDates I choose\u201d.'
};

export const messages = Object.freeze({
  REQUIRED: [
    [/^budget$/, 'Enter your grocery budget.'],
    [/^categories\[\d+\]\.label$/, issue => `Enter a name for ${subject(issue)}.`],
    [/^categories\[\d+\]\.amount$/, issue => `Enter an amount for ${subject(issue)}. Enter 0 to leave it at nothing for now.`],
    [/^categories\[\d+\]\.percent$/, issue => `Enter a percentage for ${subject(issue)}. Enter 0 to leave it at nothing for now.`],
    [/^actualSpent$/, 'Enter what you\u2019ve spent so far, or 0, to see a daily amount for these dates. Or clear the dates to plan only.'],
    [/^dateRange\.startDate$/, issue => (issue.subject === 'custom' ? 'Enter the first day your budget covers.' : 'Enter the start date, or clear the end date.')],
    [/^dateRange\.endDate$/, 'Enter the last day your budget covers. Both the first and last days count.'],
    [/^dateRange\.asOfDate$/, 'Enter the date you\u2019ve spent up to, so the days left can be counted.']
  ],
  NOT_POSITIVE: [[/^budget$/, 'Enter a budget above zero.']],
  INVALID_DECIMAL: [
    [/^budget$/, 'Enter the budget using digits and an optional decimal point, for example 100 or 1,250.00.'],
    [/^actualSpent$/, 'Enter what you\u2019ve spent using digits and an optional decimal point, for example 42.50. Leave it blank if you\u2019re only planning.'],
    [/^categories\[\d+\]\.amount$/, issue => `Enter ${possessive(subject(issue))} amount using digits and an optional decimal point, for example 30.00.`]
  ],
  EXCESS_PRECISION: NUMBER,
  AMOUNT_LIMIT: NUMBER,
  INVALID_PERCENT: issue => `Enter ${possessive(subject(issue))} percentage from 0 to 100, with up to two decimal places.`,
  OVER_ALLOCATED: 'The category amounts add up to more than the budget. Lower one or more of them, or raise the budget.',
  OVER_ALLOCATED_PERCENT: 'The category percentages add up to more than 100%. Lower one or more of them.',
  DUPLICATE_LABEL: issue => `More than one category is called ${subject(issue)}. Give each category a different name.`,
  ITEM_LIMIT: 'You can add up to 12 categories.',
  INVALID_TEXT: [
    [/^categories\[\d+\]\.label$/, issue => `Enter ${possessive(subject(issue))} name on a single line.`],
    [/^note$/, 'Write the note on a single line.']
  ],
  TEXT_LIMIT: [
    [/^categories\[\d+\]\.label$/, issue => `Shorten ${possessive(subject(issue))} name to 60 characters or fewer.`],
    [/^note$/, 'Shorten the note to 240 characters or fewer.']
  ],
  INVALID_INTEGER: 'Enter the number of people as a whole number from 1 to 20.',
  INVALID_DATE: issue => `Enter a real ${dateName(issue)} from 2000 to 2100.`,
  // Client code: the core's derived end (start + 6 or 13 days) fell after 2100.
  DERIVED_END_LIMIT: issue => `The ${issue.subject === 'biweekly' ? 'fortnight' : 'week'} would end after 2100. Choose an earlier start date.`,
  REVERSED_DATES: 'Choose an end date on or after the start date.',
  PERIOD_LENGTH: issue => LENGTH[issue.subject] || 'The dates need to cover the whole period you chose.'
});
