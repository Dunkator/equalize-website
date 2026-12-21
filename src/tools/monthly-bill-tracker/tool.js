// Monthly bill tracker (W06-P04 C2). Pattern: docs/w05-tool-playbook.md.
//
// - Every occurrence, date and amount comes from the Batch 2 core
//   (generateBillOccurrences, through runCore). Every weekday and month step
//   comes from the household core. The page never calculates an amount or a
//   date: it joins core output to the rows by stable bill id.
// - The tool adapter owns the session paid state and the next-payment rule, as
//   the foundations hand over (docs/w06-batch2-foundations.md, "Anchored bills"):
//   paid marks live in memory only, keyed by bill id and ISO date with the
//   amount and currency, and are reconciled after every valid build.
// - The agenda is the primary view and holds every control (paid ticks). The
//   shared screen calendar (D-6) repeats the same entries as text only.

import '/js/ui/site.js';
import { $, $$, h, append, clear } from '/js/ui/dom.js';
import { createController } from '/js/ui/controller.js';
import { createRows, isDefault } from '/js/ui/repeatable-rows.js';
import { createIdentity } from '/js/ui/identity.js';
import { bindCurrency, preferredLocale } from '/js/ui/money-field.js';
import { downloadCsv } from '/js/ui/csv.js';
import { copyText, exportStatus } from '/js/ui/copy.js';
import { createPrint } from '/js/ui/print.js';
import { announce } from '/js/ui/announce.js';
import { today as localToday, thisMonth } from '/js/ui/today.js';
import { weekdayNames, longDate, layoutWeeks, renderCalendar, revealCalendar } from '/js/ui/calendar.js';
import { runCore, issuesFrom, CORE_VERSIONS } from '/js/adapters/run-core.js';
import { messageFor } from '/js/adapters/core-messages.js';
import { formatMoney, currencyUnit, currencyName, defaultCurrencyFor, parseAmount } from '/js/adapters/money.js';
import { batch2 } from '/js/adapters/batch2.js';
import { datesInMonth, weekday, addDays } from '/js/core/household/index.mjs';
import { messages } from './messages.js';
import { buildPrint } from './print-model.js';
import { csvColumns, csvRows } from './csv.js';
import { CADENCE, monthLabel, count, statusWords, entryText, overdueText, nextText, clampText, withoutYear, TICKS_TEXT, REPEAT_TEXT } from './text.js';

const form = $('#workspace');
const currencySelect = $('#f-currency');
const identity = createIdentity();
const FIRST_MONTH = '2000-01';
const LAST_MONTH = '2100-12';
let controller = null;

/* ---------- Core calls ---------- */

/** Household calendar primitives for valid input; a failure here is a programming error. */
function household(fn, ...args) {
  const result = runCore(fn, args, { version: CORE_VERSIONS.household });
  if (!result.ok) throw new Error('bill tracker: household core rejected ' + fn.name);
  return result.value;
}
const occurrencesFor = (input, month) => runCore(batch2().generateBillOccurrences, [{ ...input, month }], { version: CORE_VERSIONS.batch2 });
const monthDates = month => household(datesInMonth, month);
const weekdayOf = date => household(weekday, date);

/** The month before or after, from the household core's day steps (null outside 2000–2100). */
function stepMonth(month, step) {
  const dates = monthDates(month);
  const result = runCore(addDays, [step < 0 ? dates[0] : dates[dates.length - 1], step < 0 ? -1 : 1], { version: CORE_VERSIONS.household });
  if (!result.ok) return null;
  const next = result.value.slice(0, 7);
  return next >= FIRST_MONTH && next <= LAST_MONTH ? next : null;
}

/* ---------- Paid marks (memory only, spec C2 §4) ---------- */

/** occurrence id ("bill-1@2027-01-01") → { billId, date, amount, currency }. Never stored or sent. */
const marks = new Map();

const isPaid = (o, currency) => {
  const mark = marks.get(o.id);
  return Boolean(mark) && mark.amount === o.amount && mark.currency === currency;
};

/**
 * After a valid committed build: keep a mark only if its bill still has an
 * occurrence on that date with the same amount and currency, in whichever month
 * it was made. Anything else is deleted, so a later edit can never revive it.
 */
function reconcileMarks(input) {
  const months = new Set([...marks.values()].map(m => m.date.slice(0, 7)));
  const current = new Map();
  for (const month of months) {
    const result = occurrencesFor(input, month);
    if (result.ok) for (const o of result.value.occurrences) current.set(o.id, o.amount);
  }
  for (const [id, mark] of marks) {
    if (current.get(id) !== mark.amount || mark.currency !== input.currency) marks.delete(id);
  }
}

/** A confirmed removal clears that bill's marks straight away (spec C2 §4). */
function forgetMarksFor(billIds) {
  for (const [id, mark] of marks) if (billIds.has(mark.billId)) marks.delete(id);
}

/* ---------- Form ---------- */

const value = (selector, root = form) => ($(selector, root) || {}).value || '';
const billName = (el, i) => {
  const label = $('input[id$="-label"]', el).value.trim();
  // Long names make poor message subjects; "bill 3" still says which row.
  return label && [...label].length <= 40 ? label : `bill ${i + 1}`;
};
const marksFor = billId => [...marks.values()].filter(m => m.billId === billId).length;

const bills = createRows({
  group: $('[data-rows="bills"]', form),
  // The household identity sequence has task, member and room kinds; bills use
  // 'task' ids ("task-3"), which are internal and never shown.
  allocate: identity.allocator('task'),
  initial: 1,
  defaults: { field: 'input[id$="-label"]', pattern: 'Bill {n}' },
  references: row => {
    const n = marksFor(row.dataset.rowId);
    const name = billName(row, bills.rows().indexOf(row));
    return n ? `${name} has ${count(n)} ticked as paid. Removing it clears ${n === 1 ? 'that tick' : 'those ticks'}.` : null;
  },
  onChange: () => {
    const live = new Set(bills.entries().map(b => b.id));
    forgetMarksFor(new Set([...marks.values()].map(m => m.billId).filter(id => !live.has(id))));
    controller?.invalidate();
  }
});

// Default currency from the page language, then the browser language (never IP);
// a confirmed currency change clears the amounts and every paid tick.
currencySelect.value = defaultCurrencyFor([preferredLocale()]);
const currency = bindCurrency({ select: currencySelect, symbolFor: currencyUnit, nameFor: currencyName, onCleared: () => marks.clear() });

/** Monday for the UK, Sunday for the US (spec C2 §2); the select changes it. */
const defaultWeekStart = () => (preferredLocale() === 'en-US' ? '6' : '0');
const weekStartsOn = () => Number(value('#f-weekStart'));

function applyDefaults() {
  const month = thisMonth();
  $('#f-month').value = month.slice(5, 7);
  $('#f-year').value = month.slice(0, 4);
  $('#f-weekStart').value = defaultWeekStart();
}

function read() {
  return {
    currency: currencySelect.value,
    monthNumber: value('#f-month'),
    year: value('#f-year').trim(),
    bills: bills.entries().map(({ id, creationIndex, el }, i) => ({
      id, creationIndex,
      label: $('input[id$="-label"]', el).value,
      subject: billName(el, i),
      amount: $('input[id$="-amount"]', el).value.trim(),
      cadence: $('select[id$="-cadence"]', el).value,
      firstDueDate: $('input[id$="-firstDueDate"]', el).value
    }))
  };
}

/* ---------- Checks ---------- */

const subjects = input => path => {
  const m = /^bills\[(\d+)\]/.exec(path);
  const row = m && input.bills[Number(m[1])];
  return row ? row.subject : null;
};
const issue = (input, code, path) => ({ path, code, message: messageFor({ code, path, message: '', subject: subjects(input)(path) }, messages) });
// The core reports the month on "month"; the person fixes it in the year field.
const mapPath = path => path.replace(/^month(\..*)?$/, 'year');
const coreIssues = (input, result) => issuesFrom(result, messages, { mapPath, subjectFor: subjects(input) });

/** Cheap checks first, so several problems surface together; the core still validates everything. */
function clientIssues(input) {
  const found = [];
  const add = (code, path) => found.push(issue(input, code, path));
  if (!input.year) add('REQUIRED', 'year');
  else if (!/^\d{4}$/.test(input.year) || input.year < '2000' || input.year > '2100') add('INVALID_YEAR', 'year');
  input.bills.forEach((b, i) => {
    const at = `bills[${i}]`;
    if ([...b.label.trim().normalize('NFC')].length > 100) add('TEXT_LIMIT', `${at}.label`);
    if (!b.amount) add('REQUIRED', `${at}.amount`);
    else {
      const parsed = parseAmount(b.amount, input.currency);
      if (!parsed.ok) found.push(...coreIssues(input, { ...parsed, errors: parsed.errors.map(e => ({ ...e, path: `${at}.amount` })) }));
      else if (parsed.value === 0n) add('NOT_POSITIVE', `${at}.amount`);
    }
    // A date input holds "" for anything incomplete or impossible.
    if (!b.firstDueDate) add('REQUIRED', `${at}.firstDueDate`);
  });
  return found;
}

const coreInput = input => ({
  month: `${input.year}-${input.monthNumber}`,
  currency: input.currency,
  bills: input.bills.map(b => ({ id: b.id, creationIndex: b.creationIndex, label: b.label, amount: b.amount, cadence: b.cadence, firstDueDate: b.firstDueDate }))
});

/* ---------- The model: core output joined to the rows, plus session status ---------- */

/**
 * Next upcoming (spec C2 §3): the earliest unpaid occurrence on or after today
 * across the committed schedules, in normal tie order, even beyond the selected
 * month. Months are scanned from today's month (or the earliest first due date,
 * if later) until one has an unpaid occurrence from today on.
 */
function nextUpcoming(input, todayIso) {
  const todayMonth = todayIso.slice(0, 7);
  if (todayMonth > LAST_MONTH) return null;
  const earliest = input.bills.map(b => b.firstDueDate.slice(0, 7)).sort()[0];
  let month = [todayMonth, earliest, FIRST_MONTH].sort()[2];
  while (month) {
    const result = occurrencesFor(input, month);
    if (!result.ok) return null;
    const found = result.value.occurrences.find(o => o.date >= todayIso && !isPaid(o, input.currency));
    if (found) return { name: found.label, amount: found.amount, date: found.date, dateLabel: longDate(found.date, weekdayOf(found.date)) };
    month = stepMonth(month, 1);
  }
  return null;
}

function buildModel(committed, value) {
  const todayIso = localToday();
  const start = weekStartsOn();
  const dates = monthDates(value.month);
  const weeks = layoutWeeks({ dates, firstWeekday: weekdayOf(dates[0]), weekStartsOn: start });
  const cells = new Map(weeks.flat().filter(c => !c.out).map(c => [c.date, c]));
  const rows = new Map(committed.bills.map(b => [b.id, b]));
  const occurrences = value.occurrences.map(o => {
    const row = rows.get(o.billId);
    const paid = isPaid(o, value.currency);
    return {
      id: o.id, billId: o.billId, name: o.label, date: o.date,
      dateLabel: cells.get(o.date).label, weekday: cells.get(o.date).weekday,
      cadence: o.cadence, amount: o.amount, clamped: o.clamped,
      anchorDay: Number(row.firstDueDate.slice(8, 10)),
      hue: (row.creationIndex % 8) + 1,
      paid, overdue: !paid && o.date < todayIso, dueToday: !paid && o.date === todayIso
    };
  });
  const sum = list => list.reduce((total, o) => total + o.amount, 0n);
  const paid = sum(occurrences.filter(o => o.paid));
  const outstanding = sum(occurrences.filter(o => !o.paid));
  // Reconciliation guard, not a calculation: paid and outstanding must split the core's total exactly.
  if (sum(occurrences) !== value.total || paid + outstanding !== value.total) throw new Error('bill tracker: totals do not reconcile');
  return {
    snapshot: { committed, value },
    month: value.month,
    monthLabel: monthLabel(value.month),
    currency: value.currency,
    today: todayIso,
    todayLabel: longDate(todayIso, weekdayOf(todayIso)),
    weekStartsOn: start,
    weekdays: weekdayNames(start),
    weeks,
    occurrences,
    total: value.total,
    paid,
    outstanding,
    counts: {
      total: occurrences.length,
      paid: occurrences.filter(o => o.paid).length,
      unpaid: occurrences.filter(o => !o.paid).length,
      overdue: occurrences.filter(o => o.overdue).length,
      bills: new Set(occurrences.map(o => o.billId)).size
    },
    next: nextUpcoming(committed.input, todayIso),
    prevMonth: stepMonth(value.month, -1),
    nextMonth: stepMonth(value.month, 1)
  };
}

const statusText = model => `${model.monthLabel}: ${count(model.counts.total)}, ${formatMoney(model.total, model.currency)} scheduled. Paid status as of today, ${model.todayLabel}.`;

function calculate() {
  const input = read();
  const client = clientIssues(input);
  if (client.length) return { ok: false, issues: client };
  const core = coreInput(input);
  const result = occurrencesFor(core, core.month);
  // An invalid draft never touches the marks (spec C2 §4, B06).
  if (!result.ok) return { ok: false, issues: coreIssues(input, result) };
  reconcileMarks(core);
  const model = buildModel({ input: core, bills: core.bills }, result.value);
  const status = statusText(model);
  return { ok: true, model, status, announcement: 'Schedule ready. ' + status };
}

/* ---------- Result (text only: h() and textContent) ---------- */

const tile = (label, value, ...notes) => h('li', { class: 'tile' },
  h('span', { class: 'tile__label', text: label }),
  h('span', { class: 'tile__value', text: value }),
  notes.filter(Boolean).map(text => h('span', { class: 'tile__note', text })));

function renderTiles(model) {
  const money = minor => formatMoney(minor, model.currency);
  const overdue = model.counts.overdue ? `${model.counts.overdue} overdue` : null;
  append(clear($('#result-tiles')),
    tile('Scheduled', money(model.total), `${count(model.counts.total)} in ${model.monthLabel}`),
    tile('Paid', money(model.paid), count(model.counts.paid)),
    tile('Outstanding', money(model.outstanding), count(model.counts.unpaid), overdue),
    model.next
      ? tile('Next payment due', money(model.next.amount), model.next.name, model.next.dateLabel)
      : tile('Next payment due', 'None', nextText(null)));
}

function renderNav(model) {
  for (const button of $$('[data-month-step]')) {
    const target = Number(button.dataset.monthStep) < 0 ? model.prevMonth : model.nextMonth;
    button.dataset.target = target || '';
    clear(button).append(target ? (Number(button.dataset.monthStep) < 0 ? `\u2190 ${monthLabel(target)}` : `${monthLabel(target)} \u2192`) : (Number(button.dataset.monthStep) < 0 ? 'No earlier month' : 'No later month'));
    button.hidden = !target;
  }
}

/** Calendar entries repeat the agenda as text: the state is in words (D-6 contract rule 5). */
function renderCalendarView(model) {
  const byDate = new Map();
  for (const o of model.occurrences) {
    if (!byDate.has(o.date)) byDate.set(o.date, []);
    byDate.get(o.date).push({ text: entryText(o, model.currency), note: statusWords(o).join(' \u00b7 ') || null, tone: o.paid ? 'done' : o.overdue ? 'alert' : null, hue: o.hue });
  }
  renderCalendar($('#result-calendar'), {
    weekdays: model.weekdays,
    weeks: model.weeks.map(week => week.map(cell => (cell.out ? cell : { ...cell, items: byDate.get(cell.date) || [] }))),
    today: model.today,
    caption: `${model.monthLabel}, weeks starting on ${model.weekdays[0].label}`
  });
  revealCalendar($('[data-calendar-view]'));
}

const detailText = o => [CADENCE[o.cadence], ...statusWords(o)].join(' \u00b7 ');
let agendaKey = '';

/** The agenda: every payment, by date, each with its own paid tick. Rebuilt only when the payments change. */
function renderAgenda(model) {
  const agenda = $('#result-agenda');
  const key = model.month + '|' + model.today + '|' + model.occurrences.map(o => o.id + o.name + o.amount).join(',');
  if (key === agendaKey) {
    // A tick changed: update states and words in place, so focus stays on the tick.
    for (const o of model.occurrences) {
      const item = agenda.querySelector(`[data-occurrence="${CSS.escape(o.id)}"]`);
      item.querySelector('input').checked = o.paid;
      item.querySelector('[data-detail]').textContent = detailText(o);
    }
    return;
  }
  agendaKey = key;
  clear(agenda);
  if (!model.occurrences.length) {
    agenda.append(h('li', { text: `No payments fall due in ${model.monthLabel}.` }));
    return;
  }
  const byDate = new Map();
  for (const o of model.occurrences) {
    if (!byDate.has(o.date)) byDate.set(o.date, []);
    byDate.get(o.date).push(o);
  }
  for (const [date, list] of byDate) {
    agenda.append(h('li', { dataset: { date } },
      h('span', { class: 'agenda__date', text: list[0].dateLabel + (date === model.today ? ' (today)' : '') }),
      h('ul', { class: 'checks', role: 'list' }, list.map(o => h('li', { dataset: { occurrence: o.id } },
        h('label', { class: 'check' },
          h('input', { type: 'checkbox', autocomplete: 'off', checked: o.paid, dataset: { paid: o.id } }),
          h('span', {},
            h('span', { class: 'sr-only', text: 'Paid: ' }),
            h('strong', { text: o.name }), ' ' + formatMoney(o.amount, model.currency),
            h('span', { class: 'tile__note', dataset: { detail: '' }, text: detailText(o) }))))))));
  }
}

function render(model) {
  renderTiles(model);
  $('#result-status').textContent = statusText(model);
  $('#result-overdue').textContent = overdueText(model);
  $('#result-overdue').hidden = !$('#result-overdue').textContent;
  renderNav(model);
  renderCalendarView(model);
  renderAgenda(model);
  const lines = [REPEAT_TEXT, clampText(model), `Overdue means not ticked as paid and due before today, ${model.todayLabel}. The next payment due is ${nextText(model.next, model.currency)}.`, TICKS_TEXT];
  clear($('#result-method')).append(...lines.filter(Boolean).map(text => h('p', { text })));
  syncResultControls();
}

/** Ticks and month buttons act on the current result only; a stale result keeps them disabled. */
function syncResultControls() {
  const live = controller ? controller.state === 'result' : false;
  for (const el of $$('#result-agenda input[type=checkbox], [data-month-step]')) el.disabled = !live;
}
new MutationObserver(syncResultControls).observe(form, { attributes: true, attributeFilter: ['data-state'] });

/** Re-derive the status-dependent parts of the model (ticks, today, week start) in place. */
const refreshModel = (snapshot = controller.model.snapshot) => controller.refresh(buildModel(snapshot.committed, snapshot.value));

$('#result-agenda').addEventListener('change', event => {
  const box = event.target.closest('input[data-paid]');
  if (!box || controller.state !== 'result') return;
  const o = controller.model.occurrences.find(x => x.id === box.dataset.paid);
  if (!o) return;
  // Explicit unmarking removes the mark (spec C2 §4).
  if (box.checked) marks.set(o.id, { billId: o.billId, date: o.date, amount: o.amount, currency: controller.model.currency });
  else marks.delete(o.id);
  refreshModel();
  const m = controller.model;
  announce(`${o.name} on ${withoutYear(o.dateLabel)} ${box.checked ? 'ticked as paid' : 'no longer ticked as paid'}. Outstanding ${formatMoney(m.outstanding, m.currency)}.`);
});

// Month navigation shows the same committed bills for another month, in place,
// and keeps the form's month in step (programmatic values fire no input events).
for (const button of $$('[data-month-step]')) {
  button.addEventListener('click', () => {
    const target = button.dataset.target;
    if (!target || controller.state !== 'result') return;
    const { committed } = controller.model.snapshot;
    const input = { ...committed.input, month: target };
    const result = occurrencesFor(input, target);
    if (!result.ok) return;
    $('#f-month').value = target.slice(5, 7);
    $('#f-year').value = target.slice(0, 4);
    refreshModel({ committed: { ...committed, input }, value: result.value });
    const m = controller.model;
    if (button.hidden) $(`[data-month-step="${-Number(button.dataset.monthStep)}"]`)?.focus();
    announce(`Showing ${m.monthLabel}: ${count(m.counts.total)}, ${formatMoney(m.total, m.currency)} scheduled.`);
  });
}

// The week start only changes how the month is laid out: update in place.
$('#f-weekStart').addEventListener('change', () => { if (controller.state === 'result') refreshModel(); });

/* ---------- Exports ---------- */

function copySummary(model) {
  const money = minor => formatMoney(minor, model.currency);
  const out = [`Bills for ${model.monthLabel} (${model.currency}), paid status as of ${model.todayLabel}`];
  if (!model.occurrences.length) out.push(`No payments fall due in ${model.monthLabel}.`);
  else {
    out.push(`Scheduled: ${money(model.total)} (${count(model.counts.total)})`);
    out.push(`Paid: ${money(model.paid)} (${count(model.counts.paid)})`);
    out.push(`Outstanding: ${money(model.outstanding)} (${count(model.counts.unpaid)}${model.counts.overdue ? `, ${model.counts.overdue} overdue` : ''})`);
  }
  out.push(`Next payment due: ${nextText(model.next, model.currency)}`);
  for (const o of model.occurrences) out.push(`${o.dateLabel}: ${o.name} ${money(o.amount)} (${[CADENCE[o.cadence].toLowerCase(), ...statusWords(o).map(w => w.toLowerCase())].join(', ')}${o.paid || o.overdue || o.dueToday ? '' : ', unpaid'})`);
  return out.join('\n');
}

function downloadSchedule(model) {
  const done = downloadCsv($('[data-action="csv"]').dataset.filename, csvColumns(model), csvRows(model));
  // A valid empty month still downloads its headings, and says why there are no rows (spec C2 §6, B07).
  if (done && !model.occurrences.length) exportStatus(`No payments fall due in ${model.monthLabel}, so the CSV has its column headings and no payment rows.`);
}

const printer = createPrint({ build: buildPrint, getState: () => (controller ? { state: controller.state, model: controller.model } : { state: 'empty', model: null }) });

controller = createController({
  calculate,
  render,
  reset() {
    bills.reset(); currency.reset(); marks.clear(); applyDefaults();
    agendaKey = '';
  },
  // An untouched "Bill 1" is not work worth confirming.
  hasWork: () => bills.rows().some(r => {
    const label = $('input[id$="-label"]', r);
    return (label.value.trim() && !isDefault(label)) || $('input[id$="-amount"]', r).value.trim() || $('input[id$="-firstDueDate"]', r).value;
  }),
  exports: {
    print: () => printer.print(),
    csv: model => downloadSchedule(model),
    copy: model => copyText(copySummary(model))
  }
});

applyDefaults();
syncResultControls();
