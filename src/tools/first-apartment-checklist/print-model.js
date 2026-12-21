import { h } from '/js/ui/dom.js';
import { p, printIcon } from '/js/ui/print.js';
import { today } from '/js/ui/today.js';
import { priorities, kinds, statuses, count } from './model.js';

const title = 'First apartment checklist';
const phases = [
  [2, 'lock'], [4, 'home'], [1, 'calendar'], [3, 'sparkle']
];

function heading(label, icon, aside) {
  return h('header', {},
    h('span', { class: 'p-sec-ico' }, printIcon(icon)),
    h('h2', { text: label }), h('small', { text: aside }));
}

// Keep normal cards together and give each continuation its own heading.
// Bound dense cards independently of the number of entries. Print wraps
// whitespace in notes as prose, including notes with many pasted newlines.
function chunks(items) {
  const cap = Math.ceil(items.length / Math.ceil(items.length / 6));
  const cards = [];
  let length = 0;
  for (const item of items) {
    const cost = item.title.length + item.category.length + item.note.length + 48;
    if (!cards.length || cards.at(-1).length === cap || length + cost > 820) {
      cards.push([]);
      length = 0;
    }
    cards.at(-1).push(item);
    length += cost;
  }
  return cards;
}

function row(item, groupBy, heading, unmarked) {
  const done = !unmarked && ['owned', 'arranged'].includes(item.status);
  const context = groupBy === 'priority' ? item.category : priorities[item.priority];
  // Keep the other grouping when it adds information. Only setup tasks
  // need an explicit type label on a shopping and packing checklist.
  const hints = [];
  if (item.kind === 'setup') hints.push(kinds.setup);
  if (context !== heading) hints.push(context);
  return h('li', { class: 'move-row' },
    p.checkbox({ done }),
    h('div', {}, h('b', { text: item.title }),
      (hints.length > 0 || !unmarked) && h('small', {}, hints.join(' · '),
        hints.length > 0 && !unmarked && ' · ',
        !unmarked && h('strong', { text: statuses[item.status] })),
      item.note && h('span', { text: item.note })));
}

export function buildPrint(model, { options }) {
  const unmarked = options.includes('unmarked');
  const lines = options.includes('lines');
  const { groupBy, groups, counts } = model;
  const prepared = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
  }).format(new Date(today() + 'T00:00:00Z'));
  const length = model.items.length;
  const summary = count(length) + ' grouped by ' + groupBy + ' · ' + (unmarked ? 'Unmarked copy' : 'Current statuses');
  const cards = groups.flatMap(group => {
    const phase = Object.keys(priorities).indexOf(group.items[0].priority);
    const [hue, icon] = phases[phase];
    return chunks(group.items).map((items, index) => h('section', {
      class: 'move-card p-h' + (groupBy === 'priority' ? hue : 8)
    }, heading(group.label, groupBy === 'priority' ? icon : 'list', index ? 'continued' : count(group.items.length)),
    h('ul', {}, items.map(item => row(item, groupBy, group.label, unmarked)))));
  });
  const document = p.doc({},
    p.mast({ title, summary, meta: [['Prepared', prepared], ['Moving day', null]] }),
    !unmarked && h('ul', { class: 'move-counts' },
      ['buy', 'arrange', 'owned', 'arranged', 'unreviewed'].map(key =>
        h('li', {}, h('b', { text: counts[key] }), ' ', statuses[key]))),
    h('div', { class: 'move-groups' }, cards),
    h('div', { class: 'p-keep' },
      lines && h('section', { class: 'move-extra' },
        heading('Still to pack or arrange', 'pencil', 'Add your own'),
        h('ul', {}, Array.from({ length: length > 30 ? 12 : 10 }, () =>
          h('li', { class: 'move-line' }, p.checkbox(), h('i'))))),
      p.endnote(unmarked ? 'Statuses left blank. Notes are included.' : 'Ticks show entries already owned or arranged. Notes are included.')));
  document.dataset.tool = 'first-apartment';
  if (length <= 15) document.classList.add('move-short');
  return { running: title, nodes: [document] };
}
