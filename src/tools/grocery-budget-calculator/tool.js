// Grocery budget calculator (W06-P04 C1). Pattern: docs/w05-tool-playbook.md and the
// rent split reference. Every amount, date length and remaining-day count comes from
// the Batch 2 core (calculateGroceryBudget); the page reads, checks, displays.

import '/js/ui/site.js';
import { $, $$, h, clear, icon } from '/js/ui/dom.js';
import { createController } from '/js/ui/controller.js';
import { createRows, isDefault } from '/js/ui/repeatable-rows.js';
import { createIdentity } from '/js/ui/identity.js';
import { bindCurrency, preferredLocale } from '/js/ui/money-field.js';
import { confirmAction } from '/js/ui/confirm.js';
import { announce } from '/js/ui/announce.js';
import { today } from '/js/ui/today.js';
import { downloadCsv } from '/js/ui/csv.js';
import { copyText } from '/js/ui/copy.js';
import { createPrint } from '/js/ui/print.js';
import { runCore, issuesFrom, CORE_VERSIONS } from '/js/adapters/run-core.js';
import { messageFor } from '/js/adapters/core-messages.js';
import { formatMoney, parseAmount, currencyUnit, currencyName, defaultCurrencyFor } from '/js/adapters/money.js';
import { batch2 } from '/js/adapters/batch2.js';
import { messages } from './messages.js';
import { buildPrint } from './print-model.js';
import { csvColumns, csvRows } from './csv.js';
import {
  ESTIMATE_NOTE, MODE_NAME, dailyRounding, percentText, periodWords, datesLine, equivalents, fromText,
  usageText, dailyText, roundingText, rangeText, longDate, dayCount, people
} from './text.js';

const version = CORE_VERSIONS.batch2;
const form = $('#workspace');
const currencySelect = $('#f-currency');
const periodSelect = $('#f-period');
const asOfInput = $('#f-dateRange-asOfDate');
const startInput = $('#f-dateRange-startDate');
const endInput = $('#f-dateRange-endDate');
const dates = $('[data-dates]', form);
const identity = createIdentity();
let controller = null;

/* ---------- Form ---------- */

const value = (selector, root = form) => ($(selector, root) || {}).value || '';
const mode = () => ($('input[name="mode"]:checked', form) || {}).value || 'amount';
const ISO = /^\d{4}-\d{2}-\d{2}$/;

const categories = createRows({
  group: $('[data-rows="categories"]', form),
  // The household core's identity sequence knows task, member and room; categories use
  // the task sequence (ids are internal: "task-3", never shown).
  allocate: identity.allocator('task'),
  initial: 0,
  defaults: { field: 'input[id$="-label"]', pattern: 'Category {n}' },
  onChange: () => { applyMode(); controller?.invalidate(); }
});

/** The visible name of category row i, or "category 2" when blank (messages, R3). */
const categoryName = (el, i) => $('input[id$="-label"]', el).value.trim() || `category ${i + 1}`;
const categoryValues = () => categories.rows().flatMap(row => [$('input[id$="-amount"]', row), $('input[id$="-percent"]', row)]);

/** Amount or percentage fields for the chosen mode; the mode choice shows once a category exists. */
function applyMode() {
  const current = mode();
  for (const el of $$('[data-mode-only]', form)) el.hidden = el.dataset.modeOnly !== current;
  $('[data-mode-choice]', form).hidden = categories.rows().length === 0;
}

const HINTS = {
  monthly: ['The 1st of the month.', 'The last day of the same month.'],
  weekly: ['The first day of the week you\u2019re tracking. Any day works.', 'Leave blank to use the 7th day, counting the start date.'],
  biweekly: ['The first day of the fortnight you\u2019re tracking. Any day works.', 'Leave blank to use the 14th day, counting the start date.'],
  custom: ['The first day your budget covers.', 'The last day it covers, for example the day before your next payday. Both days count.']
};

/** Custom dates sit under the period (they are required); other periods keep them in step 3's options. */
function applyPeriod() {
  const p = periodSelect.value;
  const slot = $(`[data-dates-slot="${p === 'custom' ? 'custom' : 'standard'}"]`, form);
  if (dates.parentElement !== slot) slot.append(dates);
  $('[data-dates-slot="standard"]', form).closest('details').hidden = p === 'custom';
  const [start, end] = HINTS[p];
  $('#f-dateRange-startDate-hint').textContent = start;
  $('#f-dateRange-endDate-hint').textContent = end;
  const optional = p === 'weekly' || p === 'biweekly';
  clear($('label[for="f-dateRange-endDate"]')).append('End date', ...(optional ? [' ', h('span', { class: 'field__optional', text: '(optional)' })] : []));
  paintPreview();
}

/** Both dates in words before calculating (P04 C1: "Show both dates before calculation"). */
function paintPreview() {
  const preview = $('#dates-preview');
  const [start, end] = [startInput.value, endInput.value];
  const ok = ISO.test(start) && ISO.test(end) && end >= start;
  preview.hidden = !ok;
  preview.textContent = ok ? `Your dates: ${rangeText(start, end)}, both days included.` : '';
}
for (const input of [startInput, endInput]) input.addEventListener('input', paintPreview);

// Default currency from the page language, then the browser language (never IP).
if (!value('#f-budget')) currencySelect.value = defaultCurrencyFor([preferredLocale()]);
const currency = bindCurrency({ select: currencySelect, symbolFor: currencyUnit, nameFor: currencyName });

// "Spent up to" starts as today (ui/today.js), and Start over restores it (defaultValue).
asOfInput.defaultValue = today();
asOfInput.value = asOfInput.defaultValue;

const moneyInputs = () => $$('input[data-money]', form);
const filled = input => Boolean(input && input.value.trim());

// A period change clears money and the date range (P04 C1.4), so it asks first; cancelling keeps everything.
let currentPeriod = periodSelect.value;
periodSelect.addEventListener('change', async () => {
  const next = periodSelect.value;
  if (next === currentPeriod) return;
  if (moneyInputs().some(filled) || filled(startInput) || filled(endInput)) {
    periodSelect.value = currentPeriod;
    const ok = await confirmAction({
      title: 'Change the period?',
      body: 'Changing the period clears the amounts and dates you entered. Category names, percentages, household size and your note stay.',
      confirmLabel: 'Change period'
    });
    if (!ok) { periodSelect.focus(); return; }
    periodSelect.value = next;
    for (const input of [...moneyInputs(), startInput, endInput]) input.value = '';
    asOfInput.value = asOfInput.defaultValue;
    announce('Period changed. Amounts and dates cleared.');
  }
  currentPeriod = next;
  applyPeriod();
  controller?.invalidate();
});

// A mode change replaces the category values (P04 C1.4), so it asks first when any exist.
let currentMode = mode();
for (const radio of $$('input[name="mode"]', form)) {
  radio.addEventListener('change', async () => {
    const next = mode();
    if (next === currentMode) return;
    if (categoryValues().some(filled)) {
      const ok = await confirmAction({
        title: next === 'percentage' ? 'Allocate by percentage?' : 'Allocate by amount?',
        body: `Changing how you allocate clears the category ${currentMode === 'amount' ? 'amounts' : 'percentages'} you entered. Category names stay.`,
        confirmLabel: next === 'percentage' ? 'Use percentages' : 'Use amounts'
      });
      if (!ok) { $(`input[name="mode"][value="${currentMode}"]`, form).checked = true; return; }
      for (const input of categoryValues()) input.value = '';
      announce('Category values cleared.');
    }
    currentMode = next;
    applyMode();
    controller?.invalidate();
  });
}

function read() {
  const m = mode();
  return {
    currency: currencySelect.value,
    budget: value('#f-budget').trim(),
    period: periodSelect.value,
    mode: m,
    categories: categories.entries().map(({ id, creationIndex, el }, i) => ({
      id, creationIndex,
      label: $('input[id$="-label"]', el).value.trim(),
      subject: categoryName(el, i),
      amount: $('input[id$="-amount"]', el).value.trim(),
      percent: $('input[id$="-percent"]', el).value.trim()
    })),
    actual: value('#f-actualSpent').trim(),
    start: startInput.value,
    end: endInput.value,
    asOf: asOfInput.value,
    // A partly typed or impossible date leaves an empty value: the browser reports it as bad input.
    bad: { startDate: startInput.validity.badInput, endDate: endInput.validity.badInput, asOfDate: asOfInput.validity.badInput },
    householdSize: value('#f-householdSize').trim(),
    note: $('#f-note').value
  };
}

/* ---------- Checks and calculation ---------- */

/** R3: the category a path is about, by its visible name; for dates, the chosen period. */
const subjects = input => path => {
  const m = /^categories\[(\d+)\]/.exec(path);
  if (m) return input.categories[Number(m[1])]?.subject ?? null;
  return /^dateRange/.test(path) ? input.period : null;
};
const issue = (input, code, path) => ({ path, code, message: messageFor({ code, path, subject: subjects(input)(path) }, messages) });

// Core paths → this form's fields. A rule about all categories goes on the first value field.
const mapPath = input => path => path
  .replace(/^categories$/, `categories[0].${input.mode === 'amount' ? 'amount' : 'percent'}`)
  .replace(/^dateRange$/, 'dateRange.startDate');
const coreIssues = (input, result) => issuesFrom(result, messages, { mapPath: mapPath(input), subjectFor: subjects(input) });

const labelKey = label => label.normalize('NFC').replace(/\s+/gu, ' ').toLowerCase();

/** Cheap checks first, so several problems surface together; the core still validates everything. */
function clientIssues(input) {
  const found = [];
  const add = (code, path) => found.push(issue(input, code, path));
  const parse = (text, path) => {
    const parsed = parseAmount(text, input.currency);
    if (!parsed.ok) found.push(...coreIssues(input, { ...parsed, errors: parsed.errors.map(e => ({ ...e, path })) }));
    return parsed.ok ? parsed.value : null;
  };

  if (!input.budget) add('REQUIRED', 'budget');
  else if (parse(input.budget, 'budget') === 0n) add('NOT_POSITIVE', 'budget');

  const seen = new Set();
  input.categories.forEach((c, i) => {
    if (!c.label) add('REQUIRED', `categories[${i}].label`);
    else if (seen.has(labelKey(c.label))) add('DUPLICATE_LABEL', `categories[${i}].label`);
    else seen.add(labelKey(c.label));
    const field = input.mode === 'amount' ? 'amount' : 'percent';
    if (!c[field]) add('REQUIRED', `categories[${i}].${field}`);
    else if (field === 'amount') parse(c.amount, `categories[${i}].amount`);
  });

  if (input.actual) parse(input.actual, 'actualSpent');
  if (input.householdSize && !/^\d{1,3}$/.test(input.householdSize)) add('INVALID_INTEGER', 'householdSize');

  for (const [key, bad] of Object.entries(input.bad)) if (bad) add('INVALID_DATE', `dateRange.${key}`);
  const custom = input.period === 'custom';
  if (!input.start && !input.bad.startDate && (custom || input.end)) add('REQUIRED', 'dateRange.startDate');
  if (custom && !input.end && !input.bad.endDate) add('REQUIRED', 'dateRange.endDate');
  const dated = custom || input.start || input.end;
  if (dated && input.actual && !input.asOf && !input.bad.asOfDate) add('REQUIRED', 'dateRange.asOfDate');
  return found;
}

function coreInput(input) {
  const out = {
    currency: input.currency,
    budget: input.budget,
    period: input.period,
    mode: input.mode,
    categories: input.categories.map(c => ({
      id: c.id, creationIndex: c.creationIndex, label: c.label,
      ...(input.mode === 'amount' ? { amount: c.amount } : { percent: c.percent })
    }))
  };
  if (input.householdSize) out.householdSize = Number(input.householdSize);
  if (input.note.trim()) out.note = input.note;
  if (input.actual) out.actualSpent = input.actual;
  // Standard periods work without dates; dates are sent only when entered (custom always).
  if (input.period === 'custom' || input.start || input.end) {
    out.dateRange = { startDate: input.start, ...(input.end ? { endDate: input.end } : {}), ...(input.asOf ? { asOfDate: input.asOf } : {}) };
  }
  return out;
}

/** The result model: the core's value, joined to the rows on the page by stable id. Text and BigInts only. */
function toModel(input, v) {
  const byId = new Map(v.categories.map(c => [c.id, c]));
  const model = {
    currency: v.currency,
    period: v.period,
    mode: v.mode,
    budget: v.budget,
    householdSize: v.householdSize,
    note: v.note,
    categories: input.categories.map((c, i) => {
      const row = byId.get(c.id);
      return { id: c.id, hue: (i % 8) + 1, label: row.label, amount: row.amount, points: row.percentBasisPoints ?? null };
    }),
    allocated: v.allocated,
    unallocated: v.unallocated,
    dateRange: v.dateRange,
    weekly: v.weekly,
    monthly: v.monthly,
    perPerson: v.perPerson,
    actualSpent: v.actualSpent,
    balance: v.balance,
    overage: v.overage,
    daily: v.daily,
    usage: { basis: v.utilisation.basis, points: v.utilisation.basisPoints }
  };
  // Reconciliation guards, not calculations: never show figures that don't add up.
  if (model.categories.length !== v.categories.length) throw new Error('grocery: categories do not join');
  if (model.categories.reduce((sum, c) => sum + c.amount, 0n) !== model.allocated) throw new Error('grocery: categories do not reconcile');
  if (model.allocated + model.unallocated !== model.budget) throw new Error('grocery: allocation does not reconcile');
  if (model.actualSpent !== null && model.actualSpent + model.balance !== model.budget) throw new Error('grocery: balance does not reconcile');
  return model;
}

function calculate() {
  const input = read();
  const client = clientIssues(input);
  if (client.length) return { ok: false, issues: client };
  const result = runCore(batch2().calculateGroceryBudget, [coreInput(input)], { version });
  if (!result.ok) {
    // A week or fortnight whose end the core worked out (end left blank) ran past 2100.
    const errors = (result.errors || []).map(e => (e.code === 'INVALID_DATE' && e.path === 'dateRange.endDate' && !input.end ? { ...e, code: 'DERIVED_END_LIMIT' } : e));
    return { ok: false, issues: coreIssues(input, { ...result, errors }) };
  }
  const model = toModel(input, result.value);
  const money = minor => formatMoney(minor, model.currency);
  const n = model.categories.length;
  const status = `${money(model.budget)} ${periodWords(model).after}, ${n ? `${n} categor${n === 1 ? 'y' : 'ies'}` : 'no categories'}, ${money(model.unallocated)} unallocated${model.actualSpent !== null ? `, ${money(model.actualSpent)} spent` : ''}.`;
  return { ok: true, model, status, announcement: 'Result ready. ' + status };
}

/* ---------- Result (text only: h() and textContent) ---------- */

// The budget tile leads (tinted); the others are outlined.
const tile = (key, label, figure, ...notes) => h('li', { class: key === 'budget' ? 'tile' : 'tile tile--total', dataset: { key } },
  h('span', { class: 'tile__label', text: label }),
  h('span', { class: 'tile__value', text: figure }),
  ...notes.filter(Boolean).map(text => h('span', { class: 'tile__note', text })));

function render(model) {
  const money = minor => formatMoney(minor, model.currency);
  const words = periodWords(model);
  const n = model.categories.length;

  // Lead with the budget, its period and the unallocated balance (P04 C1.4).
  const tiles = clear($('#result-tiles'));
  tiles.append(
    tile('budget', words.label, money(model.budget), datesLine(model) || words.per, currencyName(model.currency)),
    tile('unallocated', 'Unallocated', money(model.unallocated), n ? `${money(model.allocated)} allocated to ${n} categor${n === 1 ? 'y' : 'ies'}` : 'No categories added'));
  if (model.actualSpent !== null) {
    const spent = `Spent ${money(model.actualSpent)} of ${money(model.budget)}`;
    tiles.append(model.overage > 0n ? tile('over', 'Over budget', money(model.overage), spent) : tile('left', 'Left to spend', money(model.balance), spent));
  }
  if (model.daily && model.daily.amount !== null) {
    tiles.append(tile('daily', 'Per day', money(model.daily.amount), `${dayCount(model.daily.remainingDays)} left, to ${longDate(model.daily.endDate)}`));
  }
  if (model.perPerson !== null) tiles.append(tile('person', 'Per person', money(model.perPerson), `${words.per}, an average for ${people(model.householdSize)}`));

  // Budget used, in a callout: the bar caps at 100% and is decorative; the text carries the
  // basis and the full value. Over budget is a warning, named in words as well as colour.
  const over = model.overage > 0n;
  const capped = model.usage.points > 10000n ? 10000n : model.usage.points;
  const usage = clear($('#result-usage'));
  usage.className = `callout callout--${over ? 'warning' : 'tip'}`;
  const note = h('div', {},
    h('span', { class: 'callout__label', text: over ? 'Over budget' : model.usage.basis === 'actual' ? 'Budget used' : 'Budget allocated' }),
    h('p', { id: 'result-usage-text', text: usageText(model) }),
    // Over budget: a value above `high` with a low optimum, so browsers draw the full bar as a warning.
    h('meter', { min: '0', max: '10000', value: String(capped), ...(over ? { low: '1', high: '9999', optimum: '0' } : {}), 'aria-hidden': 'true' }));
  const daily = dailyText(model);
  if (daily) note.append(h('p', { id: 'result-daily', text: daily }));
  if (model.daily && model.daily.amount !== null && model.balance > 0n) {
    note.append(h('p', { text: `Left to spend: exactly ${money(model.balance)}. ${dailyRounding(model)}` }));
  }
  usage.append(...(over ? [icon('warning')] : []), note);

  // Allocation table: categories, then the unallocated slice, then the budget.
  const table = $('#result-table');
  const pct = model.mode === 'percentage' && n > 0;
  const columns = pct ? [['Category'], ['Share', true], ['Amount', true]] : [['Category'], ['Amount', true]];
  clear(table.tHead.rows[0]).append(...columns.map(([label, num]) => h('th', { scope: 'col', class: num ? 'num' : null, text: label })));
  const cell = (i, text) => h('td', { class: columns[i][1] ? 'num' : null, dataset: { label: columns[i][0] }, text });
  const row = (label, cells) => h('tr', {}, h('th', { scope: 'row', dataset: { label: 'Category' }, text: label }), ...cells.map((text, i) => cell(i + 1, text)));
  const body = clear(table.tBodies[0]);
  for (const c of model.categories) body.append(row(c.label, pct ? [percentText(c.points, { trim: true }), money(c.amount)] : [money(c.amount)]));
  body.append(row('Unallocated', pct ? ['', money(model.unallocated)] : [money(model.unallocated)]));
  clear(table.tFoot).append(row('Total budget', pct ? ['', money(model.budget)] : [money(model.budget)]));

  // Period equivalents: the original amount first, then the estimates (approved wording).
  const periods = $('#result-periods');
  const pBody = clear(periods.tBodies[0]);
  const pRow = (label, text) => h('tr', {}, h('th', { scope: 'row', dataset: { label: 'Period' }, text: label }), h('td', { class: 'num', dataset: { label: 'Amount' }, text }));
  pBody.append(pRow(model.period === 'custom' ? `Budget for ${datesLine(model)}` : words.label, money(model.budget)));
  for (const e of equivalents(model).filter(x => x.estimate)) pBody.append(pRow(e.label, money(e.amount)));
  clear(periods.tFoot);

  // How this was worked out, in words.
  const lines = [];
  if (!n) lines.push(`No categories were added, so the whole ${money(model.budget)} is unallocated.`);
  else if (model.mode === 'amount') lines.push(`Each category gets the amount you set. The rest of the budget, ${money(model.unallocated)}, is unallocated.`);
  else lines.push(`Each category gets its percentage of the budget. Whatever the percentages don't cover, ${money(model.unallocated)}, is unallocated.`);
  lines.push(roundingText(model));
  lines.push(`${fromText(model)}: ${equivalents(model).filter(x => x.estimate).map(e => `${e.label.toLowerCase()} ${money(e.amount)}`).join(', ')}. ${ESTIMATE_NOTE}`);
  lines.push(model.usage.basis === 'actual'
    ? 'Budget used compares what you\u2019ve spent with the whole budget, including any unallocated part.'
    : 'With no spending entered, budget allocated shows how much of the budget your categories take up.');
  if (model.perPerson !== null) lines.push(`The per-person amount is the budget divided by ${people(model.householdSize)} and rounded once: an average, not what anyone has to spend.`);
  clear($('#result-method')).append(...lines.map(text => h('p', { text })));
}

/* ---------- Exports ---------- */

function copySummary(model) {
  const money = minor => formatMoney(minor, model.currency);
  const words = periodWords(model);
  const out = [`Grocery budget: ${money(model.budget)} ${words.after} (${model.currency})`];
  if (model.dateRange) out.push(`Dates: ${datesLine(model)}`);
  if (model.categories.length) {
    out.push(`Categories (${MODE_NAME[model.mode]}):`);
    for (const c of model.categories) out.push(`- ${c.label}: ${money(c.amount)}${c.points !== null ? ` (${percentText(c.points, { trim: true })})` : ''}`);
  }
  out.push(`Allocated: ${money(model.allocated)}`, `Unallocated: ${money(model.unallocated)}`);
  for (const e of equivalents(model).filter(x => x.estimate)) out.push(`${e.label}: ${money(e.amount)} (${fromText(model).toLowerCase()})`);
  if (equivalents(model).some(x => x.estimate)) out.push(ESTIMATE_NOTE);
  if (model.perPerson !== null) out.push(`Per person: ${money(model.perPerson)} ${words.per} (average for ${people(model.householdSize)})`);
  if (model.actualSpent !== null) {
    out.push(`Spent: ${money(model.actualSpent)}`);
    out.push(model.overage > 0n ? `Over budget: ${money(model.overage)}` : `Left to spend: ${money(model.balance)}`);
  }
  out.push(`${model.usage.basis === 'actual' ? 'Budget used' : 'Budget allocated'}: ${percentText(model.usage.points)}`);
  const daily = dailyText(model);
  if (daily) out.push(daily);
  return out.join('\n');
}

const printer = createPrint({ build: buildPrint, getState: () => (controller ? { state: controller.state, model: controller.model } : { state: 'empty', model: null }) });

controller = createController({
  calculate,
  render,
  reset() {
    categories.reset(); currency.reset();
    currentPeriod = periodSelect.value;
    currentMode = mode();
    applyPeriod(); applyMode();
  },
  // Untouched defaults (Category 1, today's date) are not work worth confirming.
  hasWork: () => Boolean(moneyInputs().some(filled) || filled(startInput) || filled(endInput)
    || asOfInput.value !== asOfInput.defaultValue || filled($('#f-householdSize')) || filled($('#f-note'))
    || categories.rows().some(r => { const l = $('input[id$="-label"]', r); return (l.value.trim() && !isDefault(l)) || filled($('input[id$="-percent"]', r)); })),
  exports: {
    print: () => printer.print(),
    csv: model => downloadCsv($('[data-action="csv"]').dataset.filename, csvColumns(model), csvRows(model)),
    copy: model => copyText(copySummary(model))
  }
});
// Print options change what prints, not the result: rebuild the printout in place.
for (const box of $$('input[name="print-option"]')) box.addEventListener('change', () => printer.rebuild());

applyPeriod(); applyMode();
