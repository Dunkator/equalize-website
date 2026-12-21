import { $, h } from '/js/ui/dom.js';
import { p } from '/js/ui/print.js';
import { weekdays, count, estimate, total, retained, missing, shortDate } from './text.js';

const hue = { daily: 1, weekly: 2, monthly: 4 };
const headings = { daily: 'Every day', weekly: 'Every week', monthly: 'Once this month' };
const box = (frequency, large = false) => h('span', { class: 'cs-mark p-h' + hue[frequency] },
  p.checkbox({ round: frequency === 'daily', size: large ? '' : 'sm' }));
const heading = f => h('span', { class: 'cs-key p-h' + hue[f] }, box(f, f === 'daily'), h('b', { text: headings[f] }));
const when = (day, f) => h('span', { class: 'cs-when' }, box(f), shortDate(day));
const title = task => h('span', {}, task.title, h('small', { text: task.room + ' · ' + estimate(task.estimatedMinutes) }));
const group = (model, f) => model.tasks.filter(task => task.frequency === f);

function mast(model, eyebrow) {
  return p.mast({ title: model.label, eyebrow, summary: [
    count(model.rooms.length, 'room'), count(model.tasks.length, 'routine'), total(model.time)
  ].join(' · ') });
}

function summary(model) {
  const notes = [];
  if (model.over.length) notes.push('Over the ' + model.guide + '-minute guide on ' + count(model.over.length, 'day') + '. ' + retained);
  if (!model.time.isComplete) notes.push(missing(model.time.missingDurationCount));
  return notes.join(' ');
}

function end(model) {
  return [
    model.changes.length ? p.section({ icon: 'calendar', heading: 'Monthly date changes' },
      model.changes.map(text => h('p', { class: 'cs-change', text }))) : null,
    p.endnote('Daily jobs include unticked days. Only weekly and monthly jobs use preferred days. Times are estimates.')
  ];
}

// For dense dates, keep a finite calendar row and put every remaining
// occurrence in a dated table. Long labels always print in full.
function overview(model) {
  const daily = group(model, 'daily');
  const uniqueTitle = new Set(model.tasks.map(t => t.title)).size === model.tasks.length;
  const name = t => uniqueTitle ? t.title : t.title + ' (' + t.room + ')';
  const list = daily.map(name).join(', ');
  const longKey = list.length > 115;
  const extra = new Map();
  const weeks = model.weeks.map(week => week.map(day => {
    if (day.out) return day;
    const items = [];
    let more = 0;
    for (const task of day.jobs.filter(t => t.frequency !== 'daily')) {
      const text = name(task);
      if (items.length < 5 && text.length <= 55) {
        items.push({ text, hue: hue[task.frequency], box: { size: 'sm' } });
      } else {
        if (!extra.has(task.taskId)) extra.set(task.taskId, { ...task, dates: [] });
        extra.get(task.taskId).dates.push(day);
        more++;
      }
    }
    if (more) items.push({ text: '+' + more + ' in extra jobs' });
    return { ...day, items };
  }));
  const table = p.month({ weekdays, weeks, cell: weeks.length === 6 ? (model.tasks.length > 12 ? '25mm' : '17mm') : '21mm' });
  const legend = h('div', { class: 'cs-legend' },
    daily.length ? heading('daily') : null, heading('weekly'), heading('monthly'));
  const key = h('th', { colspan: 7 }, legend);
  if (daily.length) key.append(h('span', {}, h('b', { text: 'Tick the circle once a day ' }),
    'after finishing ' + (longKey ? 'the daily list below' : list) + ' (' + total(model.daily) + ').'));
  if (summary(model)) key.append(h('span', { class: 'cs-alert', text: summary(model) }));
  table.tHead.prepend(h('tr', { class: 'cs-caption' }, key));
  weeks.flat().forEach((day, i) => {
    if (day.out) return;
    const top = $('.p-d-top', table.tBodies[0].rows[Math.floor(i / 7)].cells[i % 7]);
    if (day.warning) top.append(h('span', { class: 'cs-over', text: total(day.time) }));
    if (daily.length) top.append(box('daily', true));
  });
  return [mast(model, 'Monthly overview'), table,
    longKey ? p.table({ columns: [{ label: 'Daily jobs covered by one circle' }, { label: 'Room' }, { label: 'Estimate' }],
      rows: daily.map(t => [t.title, t.room, estimate(t.estimatedMinutes)]) }) : null,
    ...['weekly', 'monthly'].map(f => jobTable([...extra.values()].filter(t => t.frequency === f), f, 'Extra jobs · ')),
    ...end(model)];
}

// Put the frequency key inside each repeating table heading. Date columns
// use a fixed physical width to keep every daily circle writable on Letter.
function band(table, f, note) {
  table.classList.add('cs-table', 'cs-' + f, 'p-h' + hue[f]);
  const row = h('tr', {}, h('th', { colspan: table.tBodies[0].rows[0].cells.length },
    h('div', { class: 'cs-band' }, heading(f), note)));
  table.tHead.prepend(row);
  // Fixed-layout tables derive widths from their first row. The spanning
  // frequency legend needs explicit columns to reserve space for names.
  table.prepend(h('colgroup', {}, h('col'), h('col', { span: table.tBodies[0].rows[0].cells.length - 1 })));
  return table;
}

function tracker(model) {
  const tasks = group(model, 'daily');
  if (!tasks.length) return null;
  const table = p.table({
    columns: [{ label: 'Routine' }, ...model.days.map(c => ({ label: weekdays[c.weekday].short[0] }))],
    rows: tasks.map(t => [title(t), ...t.dates.map(() => box('daily', true))])
  });
  model.days.forEach((day, i) => {
    const th = table.tHead.rows[0].cells[i + 1];
    th.append(h('strong', { text: day.day }));
    for (const row of table.rows) {
      if (day.weekend) row.cells[i + 1].classList.add('cs-weekend');
      if (day.weekday === 0) row.cells[i + 1].classList.add('cs-start');
    }
  });
  return band(table, 'daily', total(model.daily) + ' per day · including unticked days');
}

function jobTable(tasks, f, prefix = '') {
  if (!tasks.length) return null;
  const table = p.table({ columns: [], rows: tasks.map(t => {
    const marks = h('div', { class: 'cs-dates' }, t.dates.map(d => when(d, f)));
    return f === 'weekly' ? [title(t), marks] : [marks, title(t)];
  }) });
  table.tHead.rows[0].remove();
  if (tasks.length <= 8) table.classList.add('p-keep');
  return band(table, f, prefix + 'Tick each visit');
}

function details(model) {
  const weekly = group(model, 'weekly');
  const monthly = group(model, 'monthly');
  const jobs = [jobTable(weekly, 'weekly'), jobTable(monthly, 'monthly')];
  const parallel = weekly.length && monthly.length && [weekly, monthly].every(group =>
    group.length <= 4 && group.every(t => t.title.length < 42 && t.dates.length <= 6));
  const workload = h('div', { class: 'cs-time' },
    h('h2', { text: 'Time this month' }),
    h('p', {}, h('b', { text: total(model.time) + ' in total. ' }),
      'Week by week · ' + model.weekly.map(w => w.label + ' (' + total(w.time) + ')').join(' · ')),
    summary(model) ? h('p', {}, h('b', { text: summary(model) }), ' ',
      model.over.map(d => shortDate(d) + ' (' + total(d.time) + ')').join(', ')) : null);
  const notes = h('div', { class: 'cs-notes' },
    p.section({ icon: 'pencil', heading: 'Extra jobs and notes' },
      h('div', { class: 'cs-lines' }, Array.from({ length: 6 }, () => h('span', {}, p.checkbox())))));
  return [mast(model, 'Detailed schedule'), tracker(model),
    parallel ? h('div', { class: 'cs-pair' }, jobs) : jobs,
    h('div', { class: 'cs-pair' }, workload, notes), ...end(model)];
}

export function buildPrint(model, { formats }) {
  return {
    running: 'Cleaning schedule · ' + model.label,
    nodes: formats.map(format => {
      const doc = p.doc({ landscape: true }, format === 'overview' ? overview(model) : details(model));
      doc.dataset.tool = 'cleaning-schedule';
      return doc;
    })
  };
}
