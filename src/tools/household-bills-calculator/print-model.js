// Household bills printout (W06-P04 C3.3; W04-P03 visual language). Every figure
// comes from the result model (the core's output); nothing is calculated here.
//
//   masthead → summary card (annualised estimate, average month and week)
//   → "Your bills" table with each bill's frequency, factor and yearly estimate
//   → side by side: how the estimate works (the factors, printed as the spec
//     requires) and the H01 caveat → optional space for notes → endnote.
//
// Long lists: the table's headings repeat on every page, continuation pages carry
// "Household bills · continued", and from 9 bills the table is compact.

import { p } from '/js/ui/print.js';
import { pb } from '/js/ui/print-blocks.js';
import { today } from '/js/ui/today.js';
import { formatMoney } from '/js/adapters/money.js';
import { ESTIMATE, FREQUENCY, CAVEAT, billCount, factorOf, factorsText } from './text.js';

const displayDate = iso => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'));
const COMPACT_FROM = 9;

export function buildPrint(model, choices = { options: [] }) {
  const money = minor => formatMoney(minor, model.currency);
  const count = billCount(model.bills.length);
  const notes = (choices.options || []).includes('notes');

  const summary = p.summary({
    label: ESTIMATE, figure: money(model.annualised), unit: 'a year', note: count, noteIcon: 'receipt', factsLabel: 'On average',
    facts: [
      { icon: 'calendar', lead: `${money(model.monthly)} a month`, text: '(the estimate \u00f7 12)' },
      { icon: 'calendar', lead: `${money(model.weekly)} a week`, text: '(the estimate \u00f7 52)' },
      { icon: 'info', text: 'A planning estimate, not a calendar-year total' }
    ]
  });

  const table = p.table({
    compact: model.bills.length >= COMPACT_FROM,
    columns: [{ label: 'Bill' }, { label: 'How often' }, { label: 'Amount', num: true }, { label: 'Factor', num: true }, { label: 'A year (estimate)', num: true }],
    rows: model.bills.map(bill => [bill.label, FREQUENCY[bill.cadence], money(bill.amount), `\u00d7 ${factorOf(bill.cadence)}`, { lead: money(bill.yearly) }]),
    total: [ESTIMATE, '', '', '', money(model.annualised)]
  });

  const method = pb.box({ icon: 'info', heading: 'How the estimate works' }, pb.bullets([
    { lead: 'Factors.', text: `Each bill \u00d7 the times it is paid in a 52-week year: ${factorsText()}. Added up: ${money(model.annualised)}, exact under these factors.` },
    { lead: 'Averages.', text: `A month is the estimate \u00f7 12 and a week the estimate \u00f7 52, each rounded once to the nearest ${money(1n)} (halves up).` }
  ]));

  return {
    running: 'Household bills',
    nodes: [p.doc({},
      p.mast({ title: 'Household bills', summary: `${money(model.annualised)} a year (estimate) \u00b7 ${count} \u00b7 ${model.currency}`, meta: [['Prepared', displayDate(today())]] }),
      summary,
      p.section({ icon: 'receipt', heading: 'Your bills', aside: `${count} \u00b7 amounts in ${model.currency}` }, table),
      pb.duo(method, pb.box({ icon: 'calendar', heading: 'Why it\u2019s an estimate' }, pb.para(CAVEAT))),
      notes ? p.section({ icon: 'pencil', heading: 'Notes' }, p.lines(3)) : null,
      p.endnote('Annualised with fixed factors (52, 26, 12, 4 and 1). Not a calendar-year total.'))]
  };
}
