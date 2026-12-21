// Print layout for the fixture tool (plan §9): the result model → Direction B
// primitives from js/ui/print.js. Text only; no layout logic in tool.js.

import { p } from '/js/ui/print.js';
import { today } from '/js/ui/today.js';
import { formatMoney } from '/js/adapters/money.js';

const displayDate = iso => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'));

export function buildPrint(model) {
  const money = minor => formatMoney(minor, model.currency);
  const many = model.people.length;
  return {
    running: 'Shared cost',
    nodes: [p.doc({},
      p.mast({ title: 'Shared cost', summary: `Split ${model.method === 'equal' ? 'equally' : 'by agreed weights'} between ${many} people`, meta: [['Prepared', displayDate(today())]] }),
      p.summary({
        label: 'Total cost', figure: money(model.total), unit: model.currency,
        facts: [{ lead: `${many} people`, text: 'sharing' }, 'Shares add up to the total exactly']
      }),
      p.section({ icon: 'people', heading: 'Who pays what', aside: `${many} people` },
        p.people(model.people.map(person => p.person({ hue: person.hue, name: person.name, amount: money(person.amount), note: person.weight === null ? 'Equal share' : `Weight ${person.weight}` })))),
      p.section({ icon: 'receipt', heading: 'Breakdown' },
        p.table({
          compact: many > 8,
          columns: [{ label: 'Person' }, { label: 'Weight', num: true }, { label: 'Pays', num: true }],
          rows: model.people.map(person => [p.who(person), person.weight === null ? 'Equal' : String(person.weight), money(person.amount)]),
          total: ['Total', '', money(model.total)]
        })),
      p.note({ icon: 'info', lead: 'How it works.', text: 'Shares are worked out in the smallest unit of the currency; leftover amounts go to the largest remainders.' }),
      p.endnote('Amounts are rounded to the smallest unit of the currency.'))]
  };
}
