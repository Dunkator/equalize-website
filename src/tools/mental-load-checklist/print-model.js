import { h } from '/js/ui/dom.js';
import { p } from '/js/ui/print.js';
import { count, stageCount, stages, statuses, personLabel, sharedNote } from './text.js';

const hues = { one_owner: 5, shared: 4, unreviewed: 8, no_owner_agreed: 3, not_applicable: 2 };

function mapTable(model, named, codes) {
  function stageCell({ status, owners }) {
    const text = owners.length
      ? owners.map(owner => codes ? owner.code : personLabel(owner, named)).join(', ')
      : statuses[status];
    return h('span', { class: 'p-ml-stage p-h' + hues[status] },
      owners.length ? h('small', { text: statuses[status] }) : null, text);
  }
  const table = p.table({
    columns: ['Responsibility', ...stages].map(label => ({ label })),
    rows: model.rows.map(task => [
      h('span', {}, task.title, h('small', { class: 'p-ml-category', text: task.category })),
      ...task.cells.map(stageCell)
    ])
  });
  table.classList.add('p-ml-map');
  table.prepend(h('colgroup', {}, h('col'), h('col', { span: 3 })));
  // Include the key in the repeating header, even on a continuation page.
  const legend = h('div', { class: 'p-ml-key' });
  for (const status of Object.keys(hues)) {
    legend.append(h('span', { class: 'p-h' + hues[status] }, status === 'not_applicable'
      ? 'N/A (not applicable)' : statuses[status], h('b', { text: model.totals[status].total })));
  }
  table.tHead.prepend(h('tr', {}, h('th', { colspan: 4 }, legend)));
  return table;
}

function memberTable(model, named, codes) {
  const table = p.table({
    compact: true,
    columns: ['Person', ...stages].map(label => ({ label })),
    rows: model.people.map(owner => [
      h('span', {}, codes ? h('b', { text: owner.code + ' · ' }) : null, personLabel(owner, named)),
      ...stages.map(stage => {
        const counts = owner.counts[stage];
        return h('span', {}, h('b', { class: 'p-h5', text: counts.one_owner }), ' solo · ',
          h('b', { class: 'p-h4', text: counts.shared }), ' shared');
      })
    ])
  });
  table.classList.add('p-ml-people');
  return table;
}

export function buildPrint(model, choices) {
  const named = choices.options.includes('names');
  // Explicit references keep even 20 people with 40-character names in
  // proportion. Full names (when requested) stay in the people key.
  const codes = model.rows.some(row => row.cells.some(cell => cell.owners.length > 3));
  const title = 'Mental load checklist';
  const mast = p.mast({
    title, summary: count(model.rows.length) + ' · ' + stageCount(model.reviewed) + ' reviewed',
    meta: [['Prepared', model.date]]
  });
  const members = p.section({ icon: 'people', heading: 'Reported stages by person',
    aside: codes ? 'P numbers identify people in the map' : '' },
    memberTable(model, named, codes),
    p.note({ text: sharedNote + ' Counts describe participation. Time and effort vary.' }));
  const map = p.section({ heading: 'Responsibility map', aside: 'Whole map · stages by status' },
    mapTable(model, named, codes));
  const notes = h('div', { class: 'p-keep' },
    p.section({ icon: 'pencil', heading: 'What needs a conversation?' }, p.lines(3)),
    p.endnote(named ? 'Includes entered names, titles and categories.' :
      'Generic labels in the order added. Titles and categories appear as entered.'));
  return { nodes: [p.doc({}, mast, codes ? [members, map] : [map, members], notes)], running: title };
}
