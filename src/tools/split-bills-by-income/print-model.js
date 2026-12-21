// "Bills: equal or by income?" printout (W04-P03 §4.2, the approved bills page in
// prototypes/w04-print-v2/png/bills-*.png). Built from the shared p.* primitives plus
// a comparison card per person and the bill table's group heading, styled in
// tool-print.css. No calculation: every figure is the core's, through the model.
//
// Privacy (C2.7, W04-P03 Q5): incomes and income percentages are not printed unless
// the person ticks "shares" or "incomes"; the privacy note says what the page shows.
// Layout: two or three people get paired Equal / By income columns; four or more get
// one stacked column each (equal above, by income below), in tables of at most six
// people so 20 people still fit the page width. Cards: two columns for two or four
// people, otherwise three. Long tables continue with repeated headings and the
// running title "Bills: equal or by income? · continued".

import { h } from '/js/ui/dom.js';
import { p, initials } from '/js/ui/print.js';
import { today } from '/js/ui/today.js';
import { formatMoney } from '/js/adapters/money.js';
import { formatShare } from '/js/adapters/shares.js';
import { BASIS, periodText, billsOf, plural, differenceShort, unitText } from './text.js';

const TITLE = 'Bills: equal or by income?';
const CHUNK = 6;
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, ...children) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  el.append(...children);
  return el;
};
let ids = 0;

const displayDate = iso => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'));

/** Header names: first names where they are unique, else the full name. */
function shortNames(people) {
  const first = people.map(person => person.name.split(/\s+/)[0]);
  return people.map((person, i) => (first.filter(f => f.toLowerCase() === first[i].toLowerCase()).length === 1 ? first[i] : person.name));
}

/** Outlined bar = equal split, filled bar = by income; widths to scale (display only). With
    background graphics off they still print (SVG); ink-saving hatches the filled bar. */
function bars(person, max) {
  const width = amount => (max > 0n ? (Number((amount * 100000n) / max) / 100000) * 316 : 0);
  const id = `p-cmp-hatch-${++ids}`;
  const filled = svg('rect', { class: 'p-bar-pr', x: 2, y: 14, width: Math.max(0, width(person.proportional)).toFixed(1), height: 9, rx: 3 });
  filled.style.setProperty('--ink-fill', `url(#${id})`);
  return svg('svg', { class: 'p-bars', viewBox: '0 0 320 24', 'aria-hidden': 'true', focusable: 'false' },
    svg('defs', {}, svg('pattern', { id, width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' },
      svg('line', { x1: 0, y1: 0, x2: 0, y2: 6, stroke: 'currentColor', 'stroke-width': 2 }))),
    svg('rect', { class: 'p-bar-eq', x: 2, y: 1, width: Math.max(0, width(person.equal)).toFixed(1), height: 9, rx: 3 }),
    filled);
}

/** Direction of the difference as a shape (words carry the meaning too). */
function arrow(difference) {
  const d = difference > 0n ? 'M3 13 13 3M6 3h7v7' : difference < 0n ? 'M3 3l10 10M13 6v7H6' : 'M3 6h10M3 10h10';
  return svg('svg', { class: 'p-delta-ico', viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false' }, svg('path', { d }));
}

export function buildPrint(model, choices = { options: [] }) {
  const options = choices.options || [];
  const showShares = options.includes('shares');
  const showIncomes = options.includes('incomes');
  const money = minor => formatMoney(minor, model.currency);
  const period = periodText(model.period);
  const n = model.people.length;
  const share = person => formatShare(person.incomeMinor, model.incomeTotal);

  /* Summary card */
  const facts = [
    { icon: 'people', lead: 'Equal:', text: 'each bill is divided equally' },
    { icon: 'scale', lead: 'By income:', text: `each bill follows ${BASIS[model.incomeBasis]}` }
  ];
  if (model.incomeMode === 'combined') facts.push({ icon: 'money', text: 'Incomes from a combined household total' });
  facts.push({ icon: 'info', text: 'Neither is objectively fairer. Agree which suits you.' });
  const summary = p.summary({
    label: 'Shared bills', figure: money(model.total), unit: period.per,
    note: `${plural(model.bills.length, 'bill')}, ${n} people`, noteIcon: 'receipt',
    factsLabel: 'Two ways to split', facts
  });

  /* A card per person: both figures, the two bars and the difference in words */
  const max = model.people.reduce((m, person) => [m, person.equal, person.proportional].reduce((a, b) => (b > a ? b : a)), 0n);
  const extra = person => {
    const income = `Income ${money(person.incomeMinor)}${person.derived ? ' (worked out)' : ''}`;
    if (showIncomes && showShares) return `${income} \u00b7 ${share(person)}`;
    if (showIncomes) return income;
    if (showShares) return `${share(person)} of household income`;
    return null;
  };
  const cols = n === 2 || n === 4 ? 2 : 3;
  const cards = h('div', { class: cols === 3 ? 'p-cmp p-cmp--3' : 'p-cmp' }, model.people.map(person => h('article', { class: `p-cmp-card p-h${person.hue}` },
    h('p', { class: 'p-pname' }, h('span', { class: 'p-badge', text: initials(person.name) }), h('span', { text: person.name })),
    // On its own line, so a long name never has to share its width.
    extra(person) ? h('p', { class: 'p-cmp-extra', text: extra(person) }) : null,
    h('div', { class: 'p-cmp-row' },
      h('div', {}, h('span', { class: 'p-label', text: 'Equal split' }), h('span', { class: 'p-cmp-v', text: money(person.equal) })),
      h('div', { class: 'p-cmp-hl' }, h('span', { class: 'p-label', text: 'By income' }), h('span', { class: 'p-cmp-v', text: money(person.proportional) }))),
    bars(person, max),
    h('p', { class: 'p-delta' }, arrow(person.difference), h('span', { text: differenceShort(person.difference, model.currency) })))));
  cards.style.setProperty('--cols', String(cols));

  /* Bill by bill */
  const names = shortNames(model.people);
  const muted = text => h('span', { class: 'p-eq', text });
  const pairCell = line => h('span', { class: 'p-pair' }, h('span', { text: money(line.equal) }), h('b', { text: money(line.proportional) }));
  const tables = [];
  if (n <= 3) {
    const table = p.table({
      compact: true,
      columns: [{ label: 'Bill' }, { label: 'Amount', num: true }, ...model.people.flatMap(() => [{ label: 'Equal', num: true }, { label: 'By income', num: true }])],
      rows: model.bills.map(bill => [bill.label, money(bill.amount), ...bill.lines.flatMap(line => [muted(money(line.equal)), money(line.proportional)])]),
      total: ['Total', money(model.total), ...model.people.flatMap(person => [muted(money(person.equal)), money(person.proportional)])]
    });
    // Group heading: each person's name over their two columns.
    const group = table.tHead.insertRow(0);
    group.className = 'p-group';
    group.append(h('td', { colspan: 2 }), ...names.map(name => h('th', { scope: 'colgroup', colspan: 2, class: 'p-num', text: name })));
    tables.push({ table, aside: '' });
  } else {
    for (let start = 0; start < n; start += CHUNK) {
      const chunk = model.people.slice(start, start + CHUNK).map((person, k) => ({ person, index: start + k }));
      const table = p.table({
        compact: true,
        columns: [{ label: 'Bill' }, { label: 'Amount', num: true }, ...chunk.map(({ index }) => ({ label: names[index], num: true }))],
        rows: model.bills.map(bill => [bill.label, money(bill.amount), ...chunk.map(({ index }) => pairCell(bill.lines[index]))]),
        total: ['Total', money(model.total), ...chunk.map(({ person }) => pairCell(person))]
      });
      table.classList.add('p-stack');
      // Each person's heading says which figure is which.
      [...table.tHead.rows[0].cells].slice(2).forEach(th => { th.classList.add('p-pair-h'); th.append(h('span', { text: 'equal' }), h('span', { text: 'by income' })); });
      const range = n > CHUNK ? `people ${start + 1}\u2013${start + chunk.length} of ${n} \u00b7 ` : '';
      tables.push({ table, aside: `${range}each person: equal split above, by income below` });
    }
  }

  const privacy = showIncomes
    ? `Each person\u2019s income${showShares ? ' and percentage of household income are' : ' is'} printed because you chose to include ${showShares ? 'them' : 'it'}. Keep this page somewhere private if that matters to you.`
    : showShares
      ? 'Each person\u2019s percentage of household income is printed because you chose to include it. The incomes themselves are not printed: a reader can see how your incomes compare, but not what they are.'
      : 'Incomes and income percentages are not printed. The by-income amounts are, and they follow each person\u2019s share of household income, so a reader could work out how your incomes compare (the ratio), but not what the incomes are.';
  const rounding = model.currency === 'GBP'
    ? 'Split in whole pence. Leftover pennies go to the largest remainders, so every row adds up.'
    : `Split to the nearest ${unitText(model.currency)} on each bill. Leftover amounts go to the largest remainders, so every row adds up.`;

  const doc = p.doc({},
    p.mast({ title: TITLE, summary: `${billsOf(money(model.total), model.period)} \u00b7 compared for ${n} people`, meta: [['Prepared', displayDate(today())]] }),
    summary,
    p.section({ icon: 'scale', heading: 'Each person, both ways', aside: `${period.per} \u00b7 outlined bar = equal split \u00b7 filled bar = by income` }, cards),
    ...tables.map(({ table, aside }) => p.section({ icon: 'list', heading: 'Bill by bill', aside }, table)),
    p.note({ icon: 'lock', lead: 'What this page shows.', text: privacy }),
    p.endnote(rounding));
  doc.dataset.tool = 'bill-split';
  return { running: TITLE, nodes: [doc] };
}
