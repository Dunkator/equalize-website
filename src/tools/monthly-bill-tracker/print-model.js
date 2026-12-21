// Bill tracker printouts (spec C2 §6, B07; W04-P03 Direction B). No calculation:
// every date, weekday and amount is in the model, from the cores.
//
// - Month calendar (default): a landscape page with a true seven-column month,
//   in the chosen week start, fed from the same layoutWeeks cells as the screen
//   calendar. A day that cannot hold all its payments shows as many as fit and
//   "n more, see below"; the rest follow the grid in a date-linked table, so
//   every payment stays readable and nothing is clipped or shrunk.
// - Agenda: a portrait list of every payment by date, with the totals.
// Status words (Paid, Overdue, Due today, Moved) print beside every payment, so
// grayscale and ink-saving lose nothing. Tick boxes are ticked for paid ones.

import { p } from '/js/ui/print.js';
import { h } from '/js/ui/dom.js';
import { formatMoney } from '/js/adapters/money.js';
import { CADENCE, count, monthName, shortDate, statusWords, statusWord, entryText, nextText, clampText, withoutYear } from './text.js';

/* Calendar cell capacity, in millimetres, measured on the narrowest grid
   (US Letter landscape: 36 mm columns, about 17 characters of 8.5 pt text
   beside a small tick box). Rows grow if content is taller than the cell, which
   could push the month onto a second page, so these estimates are cautious. */
const CELL = { 4: 30, 5: 25, 6: 20 };   // row height for four, five and six-week months
const TOP = 7.5;                         // padding, day number and the gap above the entries
const LINE = 3.7;                        // one line of entry text
const GAP = 1;                           // between entries
const CHARS = 17;                        // characters per line

/** Lines a text needs when wrapped at CHARS (long words break anywhere, as in print CSS). */
export function linesFor(text) {
  let lines = 1;
  let used = 0;
  for (const word of String(text).split(/\s+/).filter(Boolean)) {
    const length = [...word].length;
    if (used && used + 1 + length <= CHARS) { used += 1 + length; continue; }
    if (used) lines++;
    lines += Math.ceil(length / CHARS) - 1;
    used = length % CHARS || CHARS;
  }
  return lines;
}

const height = text => linesFor(text) * LINE;
const printText = (o, currency) => [entryText(o, currency), ...statusWords(o)].join(' \u00b7 ');

/** Splits one day's payments into those that fit in its cell and those continued below. */
export function fitDay(texts, rows) {
  const budget = (CELL[rows] || CELL[6]) - TOP;
  const sizes = texts.map(height);
  const all = sizes.reduce((sum, s, i) => sum + s + (i ? GAP : 0), 0);
  if (all <= budget) return texts.length;
  let used = LINE; // the "n more, see below" line
  let shown = 0;
  while (shown < sizes.length && used + GAP + sizes[shown] <= budget) used += GAP + sizes[shown++];
  return shown;
}

const tick = o => p.checkbox({ size: 'sm', done: o.paid });
const statusCell = o => h('span', { class: 'p-who' }, tick(o), h('span', { text: [statusWord(o), ...statusWords(o).filter(w => w.startsWith('Moved'))].join(' \u00b7 ') }));

function calendarDoc(model, money, endnote) {
  const rows = model.weeks.length;
  const byDate = new Map();
  for (const o of model.occurrences) {
    if (!byDate.has(o.date)) byDate.set(o.date, []);
    byDate.get(o.date).push(o);
  }
  const continued = [];
  const weeks = model.weeks.map(week => week.map(cell => {
    if (cell.out) return cell;
    const list = byDate.get(cell.date) || [];
    const shown = fitDay(list.map(o => printText(o, model.currency)), rows);
    const items = list.slice(0, shown).map(o => ({ text: printText(o, model.currency), box: { size: 'sm', done: o.paid } }));
    if (shown < list.length) {
      const rest = list.slice(shown);
      continued.push(...rest);
      // Short enough for one line in the narrowest column; the continued list is dated row by row.
      items.push({ text: `+${rest.length} more in the list` });
    }
    return { ...cell, items };
  }));

  const summary = model.occurrences.length
    ? `${count(model.counts.total)} \u00b7 ${money(model.total)} scheduled \u00b7 ${money(model.paid)} paid \u00b7 ${money(model.outstanding)} outstanding`
    : `No payments fall due in ${model.monthLabel}`;
  const parts = [
    p.mast({ eyebrow: 'Bills calendar', title: model.monthLabel, summary, meta: [['Status on', model.todayLabel.replace(/^\w+ /, '')]] }),
    p.month({ weekdays: model.weekdays, weeks, cell: `${CELL[rows] || CELL[6]}mm` })
  ];
  parts.push(p.endnote(endnote));
  const docs = [p.doc({ landscape: true }, ...parts)];
  if (continued.length) {
    // Crowded days continue in a portrait list (more rows per sheet than landscape),
    // dated row by row, so every payment stays readable at full size.
    docs.push(p.doc({},
      p.section({ icon: 'calendar', heading: 'More payments by date', aside: `continued from the ${model.monthLabel} calendar` },
        p.table({
          compact: true,
          columns: [{ label: 'Date' }, { label: 'Bill' }, { label: 'How often' }, { label: 'Amount', num: true }, { label: 'Status' }],
          rows: continued.map(o => [shortDate(o.date, o.weekday), o.name, CADENCE[o.cadence], money(o.amount), statusCell(o)])
        }))));
  }
  return docs;
}

function agendaDoc(model, money, endnote) {
  const { counts } = model;
  const parts = [
    p.mast({ eyebrow: 'Bills agenda', title: model.monthLabel, summary: `${count(counts.total)} \u00b7 ${money(model.total)} scheduled`, meta: [['Status on', model.todayLabel.replace(/^\w+ /, '')]] }),
    p.summary({
      label: 'Scheduled', figure: money(model.total), unit: `in ${monthName(model.month)}`,
      note: `${count(counts.total)} from ${count(counts.bills, 'bill')}`, noteIcon: 'receipt',
      factsLabel: 'Paid status',
      facts: [
        { icon: 'check', lead: `${money(model.paid)} paid`, text: `(${count(counts.paid)})` },
        { icon: 'money', lead: `${money(model.outstanding)} outstanding`, text: `(${count(counts.unpaid)}${counts.overdue ? `, ${counts.overdue} overdue` : ''})` },
        { icon: 'calendar', lead: 'Next due:', text: nextText(model.next, model.currency) }
      ]
    })
  ];
  parts.push(p.section({ icon: 'list', heading: 'Payments by date', aside: model.monthLabel },
    model.occurrences.length
      ? p.table({
        compact: true,
        columns: [{ label: 'Date' }, { label: 'Bill' }, { label: 'How often' }, { label: 'Amount', num: true }, { label: 'Status' }],
        rows: model.occurrences.map(o => [shortDate(o.date, o.weekday), o.name, CADENCE[o.cadence], money(o.amount), statusCell(o)]),
        total: ['Total', '', '', money(model.total), '']
      })
      : p.note({ icon: 'info', lead: 'No payments this month.', text: `None of your bills falls due in ${model.monthLabel}.` })));
  const clamp = clampText(model);
  if (clamp) parts.push(p.note({ icon: 'calendar', lead: 'Moved dates.', text: clamp }));
  parts.push(p.endnote(endnote));
  return p.doc({}, ...parts);
}

export function buildPrint(model, choices = { formats: ['calendar'] }) {
  const money = minor => formatMoney(minor, model.currency);
  const formats = choices.formats && choices.formats.length ? choices.formats : ['calendar'];
  const endnote = `Ticked boxes were marked paid on screen. Overdue means unpaid and due before ${withoutYear(model.todayLabel)}. Payments never move for weekends.`;
  const nodes = [];
  if (formats.includes('calendar')) nodes.push(...calendarDoc(model, money, `${endnote} Next due: ${nextText(model.next, model.currency)}.`));
  if (formats.includes('agenda')) nodes.push(agendaDoc(model, money, endnote));
  return { running: `Bills, ${model.monthLabel}`, nodes };
}
