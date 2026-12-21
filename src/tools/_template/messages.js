// Tool copy for core and client codes (plan §8 "Messages"). Lookup order:
// this file (by code, optionally by path pattern) → js/adapters/core-messages.js
// → the core's text → the generic message. Only add what the shared bank does
// not already say well for this tool. A value is a string, a function of the
// issue, or [[/path pattern/, text], …, default].
export const messages = Object.freeze({
  REQUIRED: [
    [/^total$/, 'Enter the total cost.'],
    [/^members\[\d+\]\.name$/, 'Enter a name for each person.'],
    'Enter a value.'
  ],
  NOT_POSITIVE: 'Enter a total cost above zero.',
  DUPLICATE_NAME: 'Give each person a different name.'
});
