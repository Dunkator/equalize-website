/* The four discovery categories (W04 founder decisions §2.3). Available to
   templates as `categories`. Category is a discovery facet, not a work
   boundary: owner is set per tool. A category renders (hub section, chip,
   footer link, homepage band) only when it has at least one released tool.

   Intros: the approved board copy for Money & bills and Chores & cleaning;
   the other two need approved copy before their first release (rendered only
   when present).

   Accents are subtle: buttons, links and focus stay brand green. Mid tones are
   decoration only, never text and never the only cue. Contrast of `strong` on
   white and on `tint` is checked by tests/framework/skeleton.test.cjs. */
'use strict';

module.exports = Object.freeze([
  { id: 'money', name: 'Money & bills', order: 10, anchor: 'money', icon: 'money',
    intro: 'Split rent and bills, or work out who owes whom.',
    accent: { strong: '#2D6A4F', mid: '#52B788', tint: '#EDF7F0', line: '#B7E0C7' } },
  { id: 'chores', name: 'Chores & cleaning', order: 20, anchor: 'chores', icon: 'chores',
    intro: "Decide what needs doing, when it happens and who's responsible.",
    accent: { strong: '#2C5A8C', mid: '#5B8FCB', tint: '#EDF3FA', line: '#BBD0EA' } },
  { id: 'shopping', name: 'Shopping & groceries', order: 30, anchor: 'shopping', icon: 'shopping', intro: null,
    accent: { strong: '#835400', mid: '#D49A2E', tint: '#FCF4E4', line: '#EBD3A2' } },
  { id: 'organisation', name: 'Household organisation', order: 40, anchor: 'organisation', icon: 'organisation', intro: null,
    accent: { strong: '#64489A', mid: '#9277C7', tint: '#F3EFFA', line: '#D2C6EB' } }
].map(Object.freeze));
