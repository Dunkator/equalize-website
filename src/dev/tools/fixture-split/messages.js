// Tool copy for core and client codes (plan §8 "Messages"). Lookup order:
// this file (by code, optionally by path pattern) → js/adapters/core-messages.js
// → the core's text → the generic message.
export const messages = Object.freeze({
  REQUIRED: [
    [/^total$/, 'Enter the total cost.'],
    [/^members\[\d+\]\.name$/, 'Enter a name for each person.'],
    'Enter a value.'
  ],
  NOT_POSITIVE: 'Enter a total cost above zero.',
  ZERO_WEIGHTS: 'Give at least one person a weight above zero.',
  DUPLICATE_NAME: 'Give each person a different name.',
  INVALID_INTEGER: [[/\.weight$/, 'Enter a whole number from 0 to 100.']]
});
