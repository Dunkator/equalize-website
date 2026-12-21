import { $, h } from '/js/ui/dom.js';
import { revealCalendar, weekdayNames } from '/js/ui/calendar.js';
import { jobs, detail } from './model.js';

// Preserve literal text and add break opportunities for unspaced labels.
export function label(text) {
  return text.split(/(\s+)/u).flatMap(word =>
    word.length < 10 ? word : word.match(/.{1,8}/gu).flatMap(part => [part, h('wbr')]));
}

export function render(model) {
  const { people, weeks, workload, warnings } = model;
  $('#result-tiles').replaceChildren(...workload.byMember.map(total => {
    const owner = people.get(total.memberId);
    return h('li', { class: 'tile tile--person mc-' + owner.hue },
      h('span', { class: 'tile__label' }, label(owner.name)),
      h('span', { class: 'tile__value', text: jobs(total.occurrenceCount) }),
      h('span', { class: 'tile__note', text: total.knownMinutes + ' min' +
        (total.isComplete ? ' estimated' : ' known · ' + total.missingDurationCount + ' without estimates') }));
  }));
  $('#result-warnings').hidden = !warnings.length;
  $('[data-warning-list]').replaceChildren(...warnings.map(text => h('li', { text })));
  $('#week').replaceChildren(...weeks.map((week, i) => h('option', { value: i, text: 'Week ' + week.number })));
  $('#person').replaceChildren(h('option', { value: '', text: 'Everyone' }),
    ...[...people.values()].map(person => h('option', { value: person.id, text: person.name })));
  $('#sort').value = 'added';
  showWeek(model);
}

export function showWeek({ weeks }) {
  const week = weeks[Number($('#week').value)];
  const person = $('#person').value;
  const rows = week.rows.filter(row => !person || row.owner.id === person);
  if ($('#sort').value === 'name') rows.sort((a, b) => a.task.title.localeCompare(b.task.title, 'en'));
  const days = weekdayNames(week.cells[0].weekday);
  const grid = $('#grid');
  grid.caption.textContent = 'Week ' + week.number + ' · ' + week.period;
  grid.tHead.rows[0].replaceChildren(h('th', { scope: 'col', text: 'Chore' }),
    ...week.cells.map((day, i) => h('th', { scope: 'col', text: days[i].short + ' ' + day.day })));
  grid.tBodies[0].replaceChildren(...rows.map(({ owner, mode, task, dates }) =>
    h('tr', {}, h('th', { scope: 'row' }, label(task.title), h('div', { class: 'hint' }, label(detail(task))), h('div', { class: 'hint', text: mode })),
      week.cells.map(day => h('td', {}, dates.has(day.date) ? label(owner.name) : '')))));
  $('#grid-view').hidden = !rows.length;
  revealCalendar($('#grid-view'));
  const entries = week.cells.flatMap(day => rows.filter(row => row.dates.has(day.date)).map(({ owner, mode, task }) =>
    h('li', {}, h('time', { class: 'agenda__date', datetime: day.date, text: day.label }),
      h('strong', {}, label(task.title)), ' · ', h('span', { class: 'job-owner' }, label(owner.name)), ' (' + mode + ')',
      h('div', { class: 'hint' }, label(detail(task))))));
  $('#agenda').replaceChildren(...entries);
  $('#shown').textContent = week.period + ' · ' + (entries.length ? jobs(entries.length) : 'No chores for this person this week.');
}
