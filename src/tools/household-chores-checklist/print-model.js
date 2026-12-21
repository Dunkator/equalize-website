// Direction B (W04-P03 §4.6). The core owns grouping, order and completion.
import { getChecklistPrintModel } from '/js/core/household/index.mjs';
import { CORE_VERSIONS, runCore } from '/js/adapters/run-core.js';
import { p, printIcon } from '/js/ui/print.js';
import { h } from '/js/ui/dom.js';
import { today } from '/js/ui/today.js';

const title = 'Household chores checklist';
const taskCount = n => n + (n === 1 ? ' task' : ' tasks');

// W04 area colours and line icons. The label only selects decoration. It
// never supplies SVG, a selector, a key for joining records or a class name.
const areas = new Map([
  ['Kitchen', [3, 'M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z M2 10h20M9 6c0-1 1-1.5 1-2.5M14 6c0-1 1-1.5 1-2.5']],
  ['Bathroom', [2, 'M3 12h18v3a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z M6 12V5a2 2 0 0 1 3.5-1.3M7 20l-1 2M17 20l1 2']],
  ['Bedrooms', [4, 'M3 18V6M3 13h18v5M21 18v-5a3 3 0 0 0-3-3h-7v3 M5.4 10a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0']],
  ['Living/shared spaces', [7, 'M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3 M2 13a2 2 0 0 1 4 0v2h12v-2a2 2 0 0 1 4 0v5H2z M5 18v2M19 18v2']],
  ['Laundry', [5, 'M8 3l-5 3 2 4 2-1v12h10V9l2 1 2-4-5-3a4 4 0 0 1-8 0z']],
  ['Food & shopping', [6, 'M3 10h18l-2 10H5z M8 10l3-6M16 10l-3-6M9 14v3M15 14v3']],
  ['Household administration', [8, 'M6 3h8l4 4v14H6z M14 3v4h4M9 12h6M9 16h6']],
  ['Waste/outdoor', [1, 'M4 7h16M10 3h4M6 7l1 14h10l1-14 M10 11v6M14 11v6']],
  ['Pets', [3, 'M5 9a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M10 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M15 9a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M12 12c-3 0-6 4-4.5 6.5 1.2 1.8 3.2.5 4.5.5s3.3 1.3 4.5-.5C18 16 15 12 12 12z']],
  ['Household coordination', [2, 'M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M3 9h18M8 13h3M8 17h6']]
]);
const pencil = 'M4 20l4-1 11-11-3-3L5 16z M14 6l3 3';

function heading(label, count, path) {
  const svg = printIcon('list');
  if (path) {
    const mark = document.createElementNS(svg.namespaceURI, 'path');
    mark.setAttribute('d', path);
    svg.replaceChildren(mark);
  }
  return h('header', { class: 'p-area-head' },
    h('span', { class: 'p-sec-ico' }, svg),
    h('h2', { text: label }), h('small', { text: count }));
}

const blank = () => h('li', { class: 'p-blank' }, p.checkbox(), h('i'));

function taskRow(item, detail) {
  return h('li', { class: 'p-task' }, p.checkbox({ done: item.completed }),
    h('span', {}, item.title,
      detail && h('small', { text: detail }),
      item.note && h('small', { text: item.note })));
}

function personal(household, lines) {
  return h('div', { class: 'p-personal' },
    h('span', { class: 'p-label', text: 'Household' }),
    household ? h('b', { text: household }) : h('span', { class: 'p-write' }),
    h('span', { class: 'p-label', text: 'Week of' }), h('span', { class: 'p-write' }),
    h('small', { text: lines ? 'Tick when done · use the blank lines for your own tasks' : 'Tick when done' }));
}

// At 10.5 pt an exceptionally dense group can exceed even a whole
// Letter column. Repeat its heading rather than shrinking or clipping
// text. Allow roughly 36 lines of 30 characters for these cards.
function cardRows(items, detail) {
  const size = Math.ceil(items.length / Math.ceil(items.length / 9));
  const parts = [];
  let length = 0;
  for (const item of items) {
    const context = detail(item);
    const weight = item.title.length + item.note.length + (context?.length ?? 0);
    if (!parts.length || parts.at(-1).length === size || length + weight > 1080) {
      parts.push([]);
      length = 0;
    }
    parts.at(-1).push(taskRow(item, context));
    length += weight;
  }
  return parts;
}

export function buildPrint(model, { options, household = '' }) {
  const ticks = options.includes('ticks');
  const lines = options.includes('lines');
  const result = runCore(getChecklistPrintModel, [model, ticks], { version: CORE_VERSIONS.household });
  if (!result.ok) throw new Error('Could not prepare the checklist.');
  const { groups, rooms, groupBy, counts } = result.value;
  const roomNames = new Map(rooms.map(room => [room.id, room.name]));
  const detail = item => groupBy === 'room' ? item.category : roomNames.get(item.roomId);
  // Drop group blanks first, then expand the writing block on long
  // checklists. Mid-sized lists can still fit on a single sheet.
  const groupBlanks = lines && counts.total <= 20;
  const extraLines = counts.total > 30 ? 20 : 6;
  const cards = groups.flatMap(({ label, items }, index) => {
    const [hue, path] = areas.get(label) ?? [index % 8 + 1];
    const parts = cardRows(items, detail);
    if (groupBlanks) parts.at(-1).push(blank());
    return parts.map((rows, part) => h('section', { class: 'p-area p-h' + hue },
      heading(label, part ? 'continued' : taskCount(items.length), path),
      h('ul', {}, rows)));
  });

  const prepared = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
  }).format(new Date(today() + 'T00:00:00Z'));
  const summary = taskCount(counts.total) + ' grouped by ' + groupBy + (ticks ? ' · ' + counts.completed + ' completed' : '');
  const doc = p.doc({},
    p.mast({ title, summary, meta: [['Prepared', prepared]] }),
    personal(household, lines),
    h('div', { class: 'p-areas' }, cards),
    h('div', { class: 'p-keep' },
      lines && h('section', { class: 'p-extra' }, heading('Our extra tasks', 'Write your own', pencil),
        h('ul', {}, Array.from({ length: extraLines }, blank))),
      p.endnote(ticks ? 'Includes the tasks you ticked on screen.' : 'All boxes start empty so you can reuse this list.')));
  doc.dataset.tool = 'chores-checklist';
  return { running: title, nodes: [doc] };
}
