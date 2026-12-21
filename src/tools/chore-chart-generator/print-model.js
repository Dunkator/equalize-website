import { h } from '/js/ui/dom.js';
import { p, initials } from '/js/ui/print.js';
import { weekdayNames } from '/js/ui/calendar.js';
import { detail, jobs } from './model.js';

// Use a given name where it identifies one person. Where even the surname
// initial collides, the numbered key is unique and repeated on every sheet.
function namesFor(people, generic) {
  const names = [...people.values()].map(p => generic ? p.generic : p.name);
  const first = names.map(name => name.split(/\s+/u)[0]);
  const unique = (list, item) => list.filter(value => value.toLowerCase() === item.toLowerCase()).length === 1;
  const short = names.map((name, i) => {
    if (generic) return name;
    const words = name.split(/\s+/u);
    return words.length > 1 && !unique(first, first[i]) ? first[i] + ' ' + Array.from(words.at(-1))[0] : first[i];
  });
  return new Map([...people.values()].map(({ id, hue }, i) => {
    const code = !unique(short, short[i]) || Array.from(short[i]).length > 9 || /^#\d+$/.test(short[i]);
    return [id, { hue, name: names[i], cell: code ? '#' + (i + 1) : short[i], code }];
  }));
}

function legend(week, names) {
  const count = names.size;
  return h('ul', { class: 'cc-key' + (count > 3 ? ' cc-many' : '') }, week.workload.byMember.map(total => {
    const { hue, name, cell, code } = names.get(total.memberId);
    return h('li', { class: 'p-h' + hue },
      count <= 3 && h('b', { class: 'p-badge', text: initials(name) }),
      h('strong', { text: code ? cell + ' · ' + name : name }),
      h('span', { text: jobs(total.occurrenceCount) + ' · ' + total.knownMinutes + (total.isComplete ? ' min' : ' known min') }));
  }));
}

function tally(week, names) {
  return h('div', { class: 'cc-tally' }, h('b', { class: 'p-label', text: 'Done this week' }),
    week.workload.byMember.map(total => {
      const { hue, cell, name } = names.get(total.memberId);
      return h('span', { class: 'p-h' + hue }, names.size <= 3 && h('b', { class: 'p-badge', text: initials(name) }),
        h('b', { text: cell }), h('i'), 'of ' + total.occurrenceCount);
    }), h('span', { class: 'p-label', text: 'Notes' }), h('div', { class: 'p-write' }));
}

// Group normal rows in twelves. Reserve space for wrapped titles, large
// rosters and tallies. Balance the final sheets to avoid a lone last task.
function sheets(rows, names) {
  const longNames = [...names.values()].some(owner => owner.name.length > 18);
  const capacity = names.size > 10 ? (longNames ? 4 : 7) : names.size > 5 || longNames ? 9 : 12;
  const weight = ({ task }) => 1 + Math.floor((task.title.length - 1) / 21) * 0.6 + Math.floor((detail(task).length - 1) / 30) * 0.6;
  const pages = [[]];
  let used = 0;
  for (const row of rows) {
    if (used && used + weight(row) > capacity) {
      pages.push([]);
      used = 0;
    }
    pages.at(-1).push(row);
    used += weight(row);
  }
  if (pages.length > 1 && pages.at(-1).length === 1 && pages.at(-2).length > 3) {
    const last = pages.at(-1);
    if (weight(last[0]) + weight(pages.at(-2).at(-1)) <= capacity) last.unshift(pages.at(-2).pop());
  }
  return pages;
}

function assignment({ hue, cell }, mode) {
  const size = cell.length >= 9 ? ' cc-small' : cell.length === 8 ? ' cc-medium' : '';
  return h('div', { class: 'cc-job p-h' + hue + size },
    h('span', {}, cell, mode === 'fixed' ? h('small', { text: 'every week' }) : null),
    p.checkbox({ size: 'lg' }));
}

function chart(week, rows, names) {
  const days = weekdayNames(week.cells[0].weekday);
  const table = p.table({
    columns: [{ label: 'Chore' }, ...days.map(day => ({ label: day.short }))],
    rows: rows.map(row => [h('div', {}, row.task.title, h('small', { text: detail(row.task) })),
      ...week.cells.map(day => row.dates.has(day.date) ? assignment(names.get(row.owner.id), row.mode) : null)])
  });
  table.classList.add('cc-table');
  table.prepend(h('colgroup', {}, h('col'), h('col', { span: 7 })));
  week.cells.forEach((day, i) => table.tHead.rows[0].cells[i + 1].append(h('b', { text: day.day })));
  table.tHead.prepend(h('tr', {}, h('td', { colspan: 8, class: 'cc-symbols' },
    'Tick each box when done. “Every week” marks a fixed owner. Other chores rotate.')));
  return table;
}

export function buildPrint(model, choices) {
  const names = namesFor(model.people, choices.options.includes('generic'));
  const nodes = model.weeks.flatMap(week => {
    const parts = sheets(week.rows, names);
    return parts.map((rows, i) => {
      const mast = p.mast({ title: 'Week ' + week.number + ' of ' + model.weeks.length,
        summary: parts.length === 1 ? '' : 'Sheet ' + (i + 1) + ' of ' + parts.length + ' · Totals cover the whole week' });
      mast.querySelector('.p-title').append(h('span', { text: ' · ' + week.period }));
      const doc = p.doc({ landscape: true }, mast, legend(week, names), chart(week, rows, names),
        h('div', { class: 'p-keep' }, i === parts.length - 1 && tally(week, names),
          rows.length <= 7 && names.size <= 5 && parts.length === 1 ? p.lines(Math.min(5, 9 - rows.length)) : null,
          p.endnote('Each tick counts once. Minutes cover estimated jobs only. Planning and effort can vary.')));
      doc.dataset.tool = 'chore-chart';
      doc.classList.add('cc-sheet');
      if (rows.length <= 7 && names.size <= 5 && parts.length === 1) doc.classList.add('cc-roomy');
      if (rows.length > 10 || names.size > 5) doc.classList.add('cc-dense');
      return doc;
    });
  });
  return { nodes };
}
