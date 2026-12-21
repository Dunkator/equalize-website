// Income-based bill splitter (W06-P01 C2). Pattern: docs/w05-tool-playbook.md and the
// rent split calculator. Every amount, share and the worked-out income come from the
// money core's compareBills; this page reads the form, checks what only it can know,
// joins the core's output to names by stable id and displays it.

import '/js/ui/site.js';
import { $, $$, h, append, clear } from '/js/ui/dom.js';
import { createController } from '/js/ui/controller.js';
import { createRows, isDefault } from '/js/ui/repeatable-rows.js';
import { createIdentity } from '/js/ui/identity.js';
import { bindCurrency, preferredLocale } from '/js/ui/money-field.js';
import { announce } from '/js/ui/announce.js';
import { clearErrors } from '/js/ui/errors.js';
import { downloadCsv } from '/js/ui/csv.js';
import { copyText } from '/js/ui/copy.js';
import { createPrint } from '/js/ui/print.js';
import { runCore, issuesFrom, CORE_VERSIONS } from '/js/adapters/run-core.js';
import { messageFor } from '/js/adapters/core-messages.js';
import { formatMoney, parseAmount, currencyUnit, currencyName, defaultCurrencyFor } from '/js/adapters/money.js';
import { formatShare } from '/js/adapters/shares.js';
import { compareBills } from '/js/core/money/index.mjs';
import { messages } from './messages.js';
import { buildPrint } from './print-model.js';
import { csvColumns, csvRows } from './csv.js';
import { BASIS, INCOME_PERIOD, periodText, billsOf, incomeWords, plural, joinNames, possessive, differenceText, differenceShort, roundingLines } from './text.js';

const version = CORE_VERSIONS.financial;
const form = $('#workspace');
const currencySelect = $('#f-currency');
const emptyNote = $('#bills-empty');
const identity = createIdentity();
let controller = null;

/* ---------- Form ---------- */

const mode = () => ($('input[name="incomeMode"]:checked', form) || {}).value || 'individual';
const value = (selector, root = form) => ($(selector, root) || {}).value || '';

const bills = createRows({
  group: $('[data-rows="bills"]', form),
  // The identity sequence knows tasks, members and rooms; bill rows use the task sequence
  // (their ids stay in the page: the core's bills carry none).
  allocate: identity.allocator('task'),
  defaults: { field: 'input[id$="-label"]', pattern: 'Bill {n}' },
  onChange: () => { emptyNote.hidden = true; controller?.invalidate(); }
});

const people = createRows({
  group: $('[data-rows="members"]', form),
  allocate: identity.allocator('member'),
  defaults: { field: 'input[id$="-name"]', pattern: 'Person {n}' },
  onChange: () => { applyMode(); controller?.invalidate(); }
});

/** The visible name of row i, or "person 2" / "bill 2" when blank (used in messages, R3). */
const personName = (el, i) => $('input[id$="-name"]', el).value.trim() || `person ${i + 1}`;
const billName = (el, i) => $('input[id$="-label"]', el).value.trim() || `bill ${i + 1}`;

/** A bill row nobody has touched: no amount, and no label beyond its default. */
function billIsBlank(el) {
  const label = $('input[id$="-label"]', el);
  return !$('input[id$="-amount"]', el).value.trim() && (!label.value.trim() || isDefault(label));
}

/* Combined-income mode: the last-created person's income is worked out by the core
   (W06-P01 C2.3). Display order is creation order (rows are only ever appended), so
   that person is the last row. Their entry field is swapped for a read-only one that
   shows the core's figure after a comparison; the swap is announced. */
let derivedId = null;
const derivedInputs = () => $$('input[id$="-derived"]', form);
const clearDerived = () => { for (const input of derivedInputs()) input.value = ''; };

function applyMode() {
  const current = mode();
  for (const el of $$('[data-mode-only]', form)) el.hidden = el.dataset.modeOnly !== current;
  const entries = people.entries();
  const last = entries[entries.length - 1];
  const next = current === 'combined' ? last.id : null;
  for (const { id, el } of entries) {
    $('[data-income-entered]', el).hidden = id === next;
    $('[data-income-derived]', el).hidden = id !== next;
  }
  if (next !== derivedId) {
    clearDerived();
    if (next) announce(`${possessive(personName(last.el, entries.length - 1))} income will be worked out from the combined household income.`);
    derivedId = next;
  }
}
for (const radio of $$('input[name="incomeMode"]', form)) radio.addEventListener('change', applyMode);

function applyPeriod() { $('[data-period-custom]', form).hidden = value('#f-period') !== 'custom'; }
$('#f-period').addEventListener('change', applyPeriod);

/** The "More options" summary says what is inside, so the income basis is always visible. */
function paintHints() {
  const hint = $('.more__hint', form);
  if (hint) hint.textContent = `${INCOME_PERIOD[value('#f-incomePeriod')]} ${BASIS[value('#f-incomeBasis')]}`;
}
form.addEventListener('change', paintHints);

// A worked-out income belongs to the result it came from: any relevant edit clears it.
const onEdit = event => { if (event.target.closest('[data-affects-result]')) clearDerived(); };
form.addEventListener('input', onEdit);
form.addEventListener('change', onEdit);

/* I7: no bills is an empty state, not an error. Comparing with every bill row blank
   shows a note in the bills step and focuses the first amount; nothing is marked
   invalid and no result is made. The click is cancelled before the form submits
   (Enter in a field submits through this same click). */
$('button[type="submit"]', form).addEventListener('click', event => {
  if (!bills.rows().every(billIsBlank)) { emptyNote.hidden = true; return; }
  event.preventDefault();
  clearErrors(form);
  emptyNote.hidden = false;
  $('input[id$="-amount"]', bills.rows()[0]).focus();
  announce('No bills yet. Enter the amount of at least one bill to compare the two ways of splitting.');
});
$('[data-rows="bills"]', form).addEventListener('input', () => { emptyNote.hidden = true; });

// Default currency from the page language, then the browser language (never IP).
currencySelect.value = defaultCurrencyFor([preferredLocale()]);
const currency = bindCurrency({ select: currencySelect, symbolFor: currencyUnit, nameFor: currencyName });

function read() {
  const current = mode();
  const period = value('#f-period');
  const entries = people.entries();
  return {
    currency: currencySelect.value,
    mode: current,
    period: { key: period, label: period === 'custom' ? value('#f-periodLabel').trim() : period },
    incomePeriod: value('#f-incomePeriod'),
    incomeBasis: value('#f-incomeBasis'),
    combinedIncome: value('#f-combinedIncome').trim(),
    members: entries.map(({ id, creationIndex, el }, i) => ({
      id, creationIndex,
      name: $('input[id$="-name"]', el).value.trim(),
      subject: personName(el, i),
      income: $('input[id$="-income"]', el).value.trim(),
      derived: current === 'combined' && i === entries.length - 1
    })),
    bills: bills.entries().map(({ id, el }, i) => ({
      id,
      label: $('input[id$="-label"]', el).value.trim(),
      subject: billName(el, i),
      amount: $('input[id$="-amount"]', el).value.trim(),
      blank: billIsBlank(el)
    }))
  };
}

/* ---------- Checks and calculation ---------- */

/** R3: the person or bill a path is about, by its visible name. For the combined income,
    the incomes it was compared with ("Alex’s income", "the incomes for Alex and Sam added together"). */
const subjects = input => path => {
  if (path === 'combinedIncome') {
    const known = input.members.filter(m => !m.derived).map(m => m.subject);
    return known.length === 1 ? `${possessive(known[0])} income` : `the incomes for ${joinNames(known)} added together`;
  }
  const m = /^(members|bills)\[(\d+)\]/.exec(path);
  const row = m && input[m[1]][Number(m[2])];
  return row ? row.subject : null;
};
const issue = (input, code, path) => ({ path, code, message: messageFor({ code, path, message: '', subject: subjects(input)(path) }, messages) });

// Core paths → this form's fields: the custom period, and household-wide income rules on the first income.
const mapPath = path => path.replace(/^period$/, 'periodLabel').replace(/^members$/, 'members[0].income').replace(/^bills$/, 'bills[0].amount');
const coreIssues = (input, result) => issuesFrom(result, messages, { mapPath, subjectFor: subjects(input) });

const nameKey = name => name.toLowerCase().replace(/\s+/gu, ' ');

/** Cheap checks first, in form order, so several problems surface together; the core still validates everything. */
function clientIssues(input) {
  const found = [];
  const add = (code, path) => found.push(issue(input, code, path));
  const parse = (text, path) => {
    const parsed = parseAmount(text, input.currency);
    if (!parsed.ok) found.push(...coreIssues(input, { ...parsed, errors: parsed.errors.map(e => ({ ...e, path })) }));
    return parsed.ok ? parsed.value : null;
  };

  if (input.period.key === 'custom' && !input.period.label) add('REQUIRED', 'periodLabel');
  input.bills.forEach((bill, i) => {
    const path = `bills[${i}].amount`;
    if (!bill.amount) add(bill.blank ? 'BLANK_BILL' : 'REQUIRED', path);
    else if (parse(bill.amount, path) === 0n) add('NOT_POSITIVE', path);
  });

  if (input.mode === 'combined') {
    if (!input.combinedIncome) add('REQUIRED', 'combinedIncome');
    else if (parse(input.combinedIncome, 'combinedIncome') === 0n) add('NOT_POSITIVE', 'combinedIncome');
  }

  const seen = new Set();
  let positive = false;
  let complete = true;
  input.members.forEach((m, i) => {
    if (!m.name) add('REQUIRED', `members[${i}].name`);
    else if (seen.has(nameKey(m.name))) add('DUPLICATE_NAME', `members[${i}].name`);
    else seen.add(nameKey(m.name));
    if (m.derived) return;
    const path = `members[${i}].income`;
    if (!m.income) { add('REQUIRED', path); complete = false; return; }
    const parsed = parse(m.income, path);
    if (parsed === null) complete = false;
    else if (parsed > 0n) positive = true;
  });
  // Individual incomes need a positive total (C2.3). On the first income field, so the
  // summary link lands where the fix is. A combined total is positive by the check above.
  if (input.mode === 'individual' && complete && !positive) add('ZERO_INCOME', 'members[0].income');
  return found;
}

function coreInput(input) {
  const combined = input.mode === 'combined';
  return {
    currency: input.currency,
    incomeMode: input.mode,
    period: input.period.label,
    incomePeriod: input.incomePeriod,
    incomeBasis: input.incomeBasis,
    ...(combined ? { combinedIncome: input.combinedIncome } : {}),
    // The worked-out income is left out: the core derives it and rejects an entered one.
    members: input.members.map(m => ({ id: m.id, creationIndex: m.creationIndex, name: m.name, ...(m.derived ? {} : { income: m.income }) })),
    // A blank label takes the core's default ("Bill 2").
    bills: input.bills.map(b => ({ label: b.label, amount: b.amount }))
  };
}

const sum = values => values.reduce((a, b) => a + b, 0n);

/** The result model: the core's value, joined to the names on the page by member id.
    Bills carry no id in the core contract and keep input order, so each is paired
    with the row it came from by position, after checking the counts match. */
function toModel(input, value) {
  const byId = new Map(value.contributions.map(c => [c.memberId, c]));
  const share = new Map(value.proportions.map(pr => [pr.memberId, pr]));
  const derived = value.incomeMode === 'combined' ? value.members[value.members.length - 1].id : null;
  if (value.bills.length !== input.bills.length) throw new Error('bills: bill rows do not match');
  if (value.incomeMode === 'combined' && derived !== input.members[input.members.length - 1].id) throw new Error('bills: worked-out income is not the last person');
  const model = {
    currency: value.currency,
    total: value.total,
    period: input.period,
    incomeMode: value.incomeMode,
    incomePeriod: value.incomePeriod,
    incomeBasis: value.incomeBasis,
    incomeTotal: value.proportions[0].denominator,
    derivedId: derived,
    people: input.members.map((m, i) => {
      const c = byId.get(m.id);
      return {
        id: m.id, hue: (i % 8) + 1, name: m.name,
        equal: c.equal, proportional: c.proportional, difference: c.difference,
        incomeMinor: share.get(m.id).numerator, derived: m.id === derived
      };
    }),
    bills: value.bills.map((bill, i) => {
      const lines = new Map(bill.contributions.map(c => [c.memberId, c]));
      return {
        id: input.bills[i].id, label: bill.label, amount: bill.amount,
        lines: input.members.map(m => {
          const c = lines.get(m.id);
          return { memberId: m.id, equal: c.equal, proportional: c.proportional, difference: c.difference };
        })
      };
    })
  };
  // Reconciliation guard, not a calculation: never show figures that don't add up.
  // Each bill under both methods, the totals, each person's lines, and the differences (C2.15).
  const fails = [
    ...model.bills.map(b => sum(b.lines.map(l => l.equal)) !== b.amount || sum(b.lines.map(l => l.proportional)) !== b.amount || sum(b.lines.map(l => l.difference)) !== 0n),
    sum(model.bills.map(b => b.amount)) !== model.total,
    sum(model.people.map(p => p.equal)) !== model.total,
    sum(model.people.map(p => p.proportional)) !== model.total,
    sum(model.people.map(p => p.difference)) !== 0n,
    ...model.people.map((p, i) => sum(model.bills.map(b => b.lines[i].equal)) !== p.equal || sum(model.bills.map(b => b.lines[i].proportional)) !== p.proportional)
  ];
  if (fails.some(Boolean)) throw new Error('bills: amounts do not reconcile');
  return model;
}

function calculate() {
  const input = read();
  const client = clientIssues(input);
  if (client.length) return { ok: false, issues: client };
  const result = runCore(compareBills, [coreInput(input)], { version });
  if (!result.ok) return { ok: false, issues: coreIssues(input, result) };
  const model = toModel(input, result.value);
  const status = `${billsOf(formatMoney(model.total, model.currency), model.period)}, compared for ${model.people.length} people.`;
  return { ok: true, model, status, announcement: 'Result ready. ' + status };
}

/* ---------- Result (text only: h() and textContent) ---------- */

function render(model) {
  const money = minor => formatMoney(minor, model.currency);
  const period = periodText(model.period);
  const incomeShare = person => formatShare(person.incomeMinor, model.incomeTotal);

  const tiles = clear($('#result-tiles'));
  for (const person of model.people) {
    append(tiles, h('li', { class: `tile tile--person mc-${person.hue}` },
      h('span', { class: 'tile__label', text: person.name }),
      h('span', { class: 'tile__note', text: 'By income' }),
      h('span', { class: 'tile__value', text: money(person.proportional) }),
      h('span', { class: 'tile__note', text: `Equal split: ${money(person.equal)}` }),
      h('span', { class: 'tile__note', text: differenceText(person.difference, model.currency) })));
  }
  append(tiles, h('li', { class: 'tile tile--total' },
    h('span', { class: 'tile__label', text: 'Total bills' }),
    h('span', { class: 'tile__value', text: money(model.total) }),
    h('span', { class: 'tile__note', text: `${period.per} \u00b7 ${currencyName(model.currency)}` }),
    h('span', { class: 'tile__note', text: `${plural(model.bills.length, 'bill')}, ${model.people.length} people` })));

  // Each person, both ways (comparison table; stacks into cards on narrow screens).
  const compare = $('#result-people');
  const labels = ['Income share', 'Equal split', 'By income', 'Difference'];
  const cell = (i, text, num = i < 3) => h('td', { class: num ? 'num' : null, dataset: { label: labels[i] }, text });
  clear(compare.tBodies[0]).append(...model.people.map(person => h('tr', {},
    h('th', { scope: 'row', dataset: { label: 'Person' }, text: person.name }),
    cell(0, incomeShare(person)), cell(1, money(person.equal)), cell(2, money(person.proportional)),
    cell(3, differenceText(person.difference, model.currency)))));
  clear(compare.tFoot).append(h('tr', {}, h('th', { scope: 'row', text: 'Total' }),
    cell(0, ''), cell(1, money(model.total)), cell(2, money(model.total)), cell(3, 'Adds up to zero')));

  // Bill by bill: one column per person, each cell both ways.
  const table = $('#result-bills');
  const pair = line => h('span', {}, h('span', { text: `Equal ${money(line.equal)}` }), h('br'), h('span', { text: `By income ${money(line.proportional)}` }));
  clear(table.tHead.rows[0]).append(
    h('th', { scope: 'col', text: 'Bill' }), h('th', { scope: 'col', class: 'num', text: 'Amount' }),
    ...model.people.map(person => h('th', { scope: 'col', class: 'num', text: person.name })));
  const personCell = (person, line) => h('td', { class: 'num', dataset: { label: person.name } }, pair(line));
  clear(table.tBodies[0]).append(...model.bills.map(bill => h('tr', {},
    h('th', { scope: 'row', dataset: { label: 'Bill' }, text: bill.label }),
    h('td', { class: 'num', dataset: { label: 'Amount' }, text: money(bill.amount) }),
    ...model.people.map((person, i) => personCell(person, bill.lines[i])))));
  clear(table.tFoot).append(h('tr', {},
    h('th', { scope: 'row', text: 'Total' }),
    h('td', { class: 'num', dataset: { label: 'Amount' }, text: money(model.total) }),
    ...model.people.map(person => personCell(person, person))));

  // The worked-out income, read-only, from the core (I2).
  const derived = model.people.find(person => person.derived);
  if (derived) {
    const row = people.entries().find(entry => entry.id === derived.id);
    if (row) $('input[id$="-derived"]', row.el).value = money(derived.incomeMinor);
  }

  // How this was worked out, in words (R4: leftovers named where the core's amounts show them).
  const lines = [`Equal split: each bill is divided equally between ${model.people.length} people. By income: each bill is divided in proportion to each person\u2019s share of everyone\u2019s ${incomeWords(model)} added together.`];
  const none = model.people.filter(person => person.incomeMinor === 0n);
  if (none.length) lines.push(`${joinNames(none.map(person => person.name))} ${none.length === 1 ? 'has' : 'have'} no income, so ${none.length === 1 ? 'pays' : 'pay'} nothing by income.`);
  if (derived) lines.push(`${possessive(derived.name)} income, ${money(derived.incomeMinor)}, was worked out from the combined household income of ${money(model.incomeTotal)}, less the incomes entered for everyone else.`);
  lines.push('The difference is the by-income amount minus the equal amount: \u201cmore\u201d means paying more than an equal share. The differences add up to zero. Percentages are rounded for display; the amounts are exact.');
  lines.push(...roundingLines(model));
  clear($('#result-method')).append(...lines.map(text => h('p', { text })));
}

/* ---------- Exports ---------- */

/** Plain-text summary: both ways per person. No incomes or income percentages (C2.7). */
function copySummary(model) {
  const money = minor => formatMoney(minor, model.currency);
  const out = [`Bills: equal or by income? ${billsOf(money(model.total), model.period)} (${model.currency}), ${plural(model.bills.length, 'bill')}, ${model.people.length} people`];
  for (const person of model.people) {
    out.push(`${person.name}: equal ${money(person.equal)}, by income ${money(person.proportional)} (${differenceShort(person.difference, model.currency)})`);
  }
  out.push(`Total: ${money(model.total)} both ways`);
  return out.join('\n');
}

const printer = createPrint({ build: buildPrint, getState: () => (controller ? { state: controller.state, model: controller.model } : { state: 'empty', model: null }) });

controller = createController({
  calculate,
  render,
  reset() {
    bills.reset(); people.reset(); currency.reset();
    derivedId = null;
    emptyNote.hidden = true;
    applyMode(); applyPeriod(); paintHints(); clearDerived();
  },
  // Untouched defaults (Person 1, Bill 1) are not work worth confirming.
  hasWork: () => Boolean(value('#f-combinedIncome').trim()
    || people.rows().some(r => { const n = $('input[id$="-name"]', r); return (n.value.trim() && !isDefault(n)) || $('input[id$="-income"]', r).value.trim(); })
    || bills.rows().some(r => !billIsBlank(r))),
  exports: {
    print: () => printer.print(),
    csv: model => downloadCsv($('[data-action="csv"]').dataset.filename, csvColumns(model), csvRows(model)),
    copy: model => copyText(copySummary(model))
  }
});
// Print options change what prints, not the result: rebuild the printout in place.
for (const box of $$('input[name="print-option"]')) box.addEventListener('change', () => printer.rebuild());

applyMode(); applyPeriod(); paintHints();
