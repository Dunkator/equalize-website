/* App-bridge copy bank (W04 founder decisions §2.5). Available to templates as
   `bridge`; its keys are the only valid `tool.bridge` values (the validator
   reads them in eleventy.config.cjs).

   One contextual message per tool, shown only AFTER a result, below it. Never
   gated, never an email ask, never in print. Claims use verified app features
   only; each entry still needs product confirmation against the live app before
   its tool is released (decision review §3, "App-bridge copy").

   D-9 (founder, 21 Dec 2026): the five household entries below are approved as
   reviewed in Codex's comparison (docs/w06-household-refinement.md), subject to
   product accuracy verification before release (docs/w07-release-readiness.md).
   The money Batch 2 tools (household bills, bill tracker, grocery budget) still
   use interim keys until their copy is approved. */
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
    'Everyone knows what’s theirs to do.',
    'Give each chore an owner in Equalize and follow progress together as people tick jobs off.'),
  'cleaning-schedule': entry(
    'Make your cleaning routine easier to share.',
    'Assign cleaning jobs in Equalize so everyone can see what’s done and what still needs doing.'),
  'first-apartment': entry(
    'Moving in together? Start as you mean to go on.',
    'Share a shopping list for the things you need and assign the jobs that turn a new place into a home.'),
  'shopping-list': entry(
    'One shopping list for your household.',
    'Use a shared list in Equalize so everyone can see who’s buying what as you shop.'),
  'mental-load': entry(
    'Make the work behind the work more visible.',
    'Add planning tasks as chores in Equalize, agree who owns each one and see what’s been done.'),
  'chores-checklist': entry(
    "Your list is ready. Who's doing what?",
    'Assign tasks to people in your household and track completion together.')
});
