/* App-bridge copy bank (W04 founder decisions §2.5). Available to templates as
   `bridge`; its keys are the only valid `tool.bridge` values (the validator
   reads them in eleventy.config.cjs).

   One contextual message per tool, shown only AFTER a result, below it. Never
   gated, never an email ask, never in print. Claims use verified app features
   only; each entry still needs product confirmation against the live app before
   its tool is released (decision review §3, "App-bridge copy").

   Batch 2 tools (household bills, bill tracker, grocery budget, mental load,
   shopping list, first apartment) have no approved copy yet: add an entry here,
   with founder approval, before registering their bridge key. */
'use strict';

const CLOSING = 'One subscription covers your whole household.';

const entry = (heading, explanation, noun = 'tool') => Object.freeze({
  heading,
  explanation,
  closing: CLOSING,
  reassurance: `This ${noun} stays free. Your result isn't saved or sent anywhere.`,
  action: 'See how the app helps'
});

module.exports = Object.freeze({
  'rent-split': entry(
    "You've split the rent. What about everything else?",
    'Bills, groceries and one-off costs add up. Equalize keeps a running balance of shared spending, so everyone can see where they stand.',
    'calculator'),
  'bill-split': entry(
    "You've compared the bills. Want it to stay fair every month?",
    'Log shared bills as they arrive and split them equally, by percentage or by custom amounts.',
    'calculator'),
  'expense-split': entry(
    'All settled. Want to skip the spreadsheet next time?',
    'Add expenses as they happen and see a running balance, then settle up when it suits you.'),
  'chore-chart': entry(
    'Your chart is ready. Want everyone to tick chores off on their phone?',
    'Assign chores in the app and track completion together.'),
  'cleaning-schedule': entry(
    'Your plan is ready. Want to share the jobs out?',
    "Turn routines into assigned chores and see what's done."),
  'chores-checklist': entry(
    "Your list is ready. Who's doing what?",
    'Assign tasks to people in your household and track completion together.')
});
