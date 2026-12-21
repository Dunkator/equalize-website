// Print layout (plan §9): the result model → Direction B primitives from
// js/ui/print.js. Text only. See src/css/print.css for every primitive and
// src/dev/tools/fixture-split/print-model.js for a fuller example.

import { p } from '/js/ui/print.js';
import { today } from '/js/ui/today.js';
import { formatMoney } from '/js/adapters/money.js';

const displayDate = iso => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'));

export function buildPrint(model) {
  const money = minor => formatMoney(minor, model.currency);
  return {
    running: 'Shared cost',               // the running title on pages after the first
    nodes: [p.doc({},
      p.mast({ title: 'Shared cost', summary: `Split equally between ${model.people.length} people`, meta: [['Prepared', displayDate(today())]] }),
      p.summary({ label: 'Total cost', figure: money(model.total), unit: model.currency, facts: ['Shares add up to the total exactly'] }),
      p.section({ icon: 'receipt', heading: 'Who pays what' },
        p.table({
          columns: [{ label: 'Person' }, { label: 'Pays', num: true }],
          rows: model.people.map(person => [p.who(person), money(person.amount)]),
          total: ['Total', money(model.total)]
        })),
      p.endnote('Amounts are rounded to the smallest unit of the currency.'))]
  };
}
