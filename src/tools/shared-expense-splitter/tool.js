// Shared expense splitter (W06-P01 C3). Pattern: docs/w05-tool-playbook.md. Every amount comes from the money core.
//
// - People and expenses are repeatable rows with stable ids (identity.js).
// - Each expense has one payer (who may be outside the people sharing it, S2)
//   and a participant checklist keyed by person id, so renames never break it.
//   New expenses start shared by everyone. Someone added later joins only the
//   expenses still shared by everyone; a chosen subset is never widened.
// - Removing a person who paid for or shares an expense asks first, saying
//   what will change (S7). Then their payer choices become blank (the page asks
//   for a new choice) and they leave those participant lists. Nothing is
//   reassigned silently.
// - Joint payments are entered as one expense per paid portion (C3.3).

import '/js/ui/site.js';
import { $, $$, h, append, clear } from '/js/ui/dom.js';
import { createController } from '/js/ui/controller.js';
import { createRows, isDefault } from '/js/ui/repeatable-rows.js';
import { createIdentity } from '/js/ui/identity.js';
import { bindCurrency, preferredLocale } from '/js/ui/money-field.js';
import { downloadCsv } from '/js/ui/csv.js';
import { copyText } from '/js/ui/copy.js';
import { createPrint } from '/js/ui/print.js';
import { runCore, issuesFrom, CORE_VERSIONS } from '/js/adapters/run-core.js';
import { messageFor } from '/js/adapters/core-messages.js';
import { formatMoney, currencyUnit, currencyName, defaultCurrencyFor } from '/js/adapters/money.js';
import { parseMoney, settleExpenses } from '/js/core/money/index.mjs';
import { messages } from './messages.js';
import { buildPrint } from './print-model.js';
import { BALANCES_FILE, TRANSFERS_FILE, balanceColumns, balanceRows, transferColumns, transferRows } from './csv.js';
import { TO_DO, BALANCED_LINE, positionOf, magnitude, joinNames, count, paymentsHeading, transferText, balanceText, sharedText, sharesText, methodLines } from './text.js';

const version = CORE_VERSIONS.financial;
const form = $('#workspace');
const currencySelect = $('#f-currency');
const identity = createIdentity();
let controller = null;

/* ---------- Form ---------- */

const nameOf = (el, i) => $('input[id$="-name"]', el).value.trim() || `person ${i + 1}`;
const labelOf = (el, i) => $('input[id$="-label"]', el).value.trim() || `expense ${i + 1}`;
const payerOf = el => $('select[id$="-payerId"]', el);
const boxesOf = el => $$('[data-shared-list] input[type=checkbox]', el);
const sharedIds = el => boxesOf(el).filter(box => box.checked).map(box => box.value);

const expenses = createRows({
  group: $('[data-rows="expenses"]', form),
  // The shared identity sequence knows task, member and room; expenses use the task sequence (ids only need to be stable).
  allocate: identity.allocator('task'),
  initial: 0, // C3.3: no expenses initially
  defaults: { field: 'input[id$="-label"]', pattern: 'Expense {n}' },
  // Only new expense rows need filling in; the others already match the people list.
  onChange: () => { syncExpenses(expenses.rows().filter(row => !row.dataset.synced)); controller?.invalidate(); }
});

const people = createRows({
  group: $('[data-rows="members"]', form),
  allocate: identity.allocator('member'),
  defaults: { field: 'input[id$="-name"]', pattern: 'Person {n}' },
  references: row => referencesTo(row),
  onChange: () => { syncExpenses(); controller?.invalidate(); }
});

/** S7: what depends on this person, in words, or null. Asked before removal. */
function referencesTo(row) {
  const id = row.dataset.rowId;
  const name = nameOf(row, people.rows().indexOf(row));
  const list = expenses.rows().map((el, i) => ({ label: labelOf(el, i), paid: payerOf(el).value === id, ids: sharedIds(el) }));
  const paid = list.filter(e => e.paid).map(e => e.label);
  const shared = list.filter(e => e.ids.includes(id));
  if (!paid.length && !shared.length) return null;
  const out = [];
  if (paid.length) out.push(`${name} paid for ${joinNames(paid)}. If you remove ${name}, choose who paid for ${paid.length === 1 ? 'it' : 'each of them'} again.`);
  if (shared.length) {
    const alone = shared.filter(e => e.ids.length === 1).map(e => e.label);
    out.push(`${name} shares ${count(shared.length, 'expense')}${alone.length ? '' : ', which will then be split between the others who share them'}.`);
    if (alone.length) out.push(`${name} is the only person sharing ${joinNames(alone)}: choose who shares ${alone.length === 1 ? 'it' : 'them'} instead.${alone.length < shared.length ? ' The rest will be split between the others who share them.' : ''}`);
  }
  out.push('Nothing else is changed for you.');
  return out.join(' ');
}

/**
 * Brings every expense row in step with the people list, by person id:
 * payer options (a removed payer becomes "Choose who paid"), participant
 * checkboxes in the people's order, names after renames, and the summary.
 */
function syncExpenses(rows = expenses.rows()) {
  const list = people.entries().map(({ id, el }, i) => ({ id, name: nameOf(el, i) }));
  for (const row of rows) {
    row.dataset.synced = '1';
    const select = payerOf(row);
    const current = select.value;
    select.replaceChildren(h('option', { value: '', text: 'Choose who paid' }), ...list.map(p => h('option', { value: p.id, text: p.name })));
    select.value = list.some(p => p.id === current) ? current : '';

    const ul = $('[data-shared-list]', row);
    const existing = new Map(boxesOf(row).map(box => [box.value, box.closest('li')]));
    const everyone = row.dataset.everyone !== '0';
    ul.replaceChildren(...list.map(p => {
      const li = existing.get(p.id) || h('li', {}, h('label', { class: 'check' },
        h('input', { type: 'checkbox', value: p.id, checked: everyone, 'data-affects-result': true }), h('span')));
      $('span', li).textContent = p.name;
      return li;
    }));
    paintShared(row);
  }
}

/** The disclosure summary says who shares the expense ("everyone", names, or nobody yet). */
function paintShared(row) {
  const boxes = boxesOf(row);
  const ticked = boxes.filter(box => box.checked);
  row.dataset.everyone = boxes.length && ticked.length === boxes.length ? '1' : '0';
  $('[data-shared-summary]', row).textContent = row.dataset.everyone === '1' ? 'everyone'
    : ticked.length ? joinNames(ticked.map(box => box.nextElementSibling.textContent)) : 'nobody yet';
}

const expenseGroup = $('[data-rows="expenses"]', form);
expenseGroup.addEventListener('change', event => { if (event.target.matches('[data-shared-list] input')) paintShared(event.target.closest('[data-row]')); });
$('[data-rows="members"]', form).addEventListener('input', event => { if (event.target.matches('input[id$="-name"]')) syncExpenses(); });

// Default currency from the page language, then the browser language (never IP).
currencySelect.value = defaultCurrencyFor([preferredLocale()]);
const currency = bindCurrency({ select: currencySelect, symbolFor: currencyUnit, nameFor: currencyName });

function read() {
  return {
    currency: currencySelect.value,
    members: people.entries().map(({ id, creationIndex, el }, i) => ({
      id, creationIndex, name: $('input[id$="-name"]', el).value.trim(), subject: nameOf(el, i)
    })),
    expenses: expenses.entries().map(({ el }, i) => ({
      label: $('input[id$="-label"]', el).value.trim(),
      subject: labelOf(el, i),
      amount: $('input[id$="-amount"]', el).value.trim(),
      payerId: payerOf(el).value,
      participantIds: sharedIds(el)
    }))
  };
}

/* ---------- Checks and calculation ---------- */

/** R3: the person or expense a path is about, by its visible name. */
const subjects = input => path => {
  const m = /^(members|expenses)\[(\d+)\]/.exec(path);
  const row = m && input[m[1]][Number(m[2])];
  return row ? row.subject : null;
};
const issue = (input, code, path) => ({ path, code, message: messageFor({ code, path, message: '', subject: subjects(input)(path) }, messages) });

// Core paths → this form's fields: one participant → that expense's participant list.
const mapPath = path => path.replace(/^(expenses\[\d+\]\.participantIds)\[\d+\]$/, '$1');
const coreIssues = (input, result) => issuesFrom(result, messages, { mapPath, subjectFor: subjects(input) });

const nameKey = name => name.toLowerCase().replace(/\s+/gu, ' ');

/** Cheap checks first, so several problems surface together; the core still validates everything. */
function clientIssues(input) {
  const found = [];
  const add = (code, path) => found.push(issue(input, code, path));

  const seen = new Set();
  input.members.forEach((m, i) => {
    if (!m.name) add('REQUIRED', `members[${i}].name`);
    else if (seen.has(nameKey(m.name))) add('DUPLICATE_NAME', `members[${i}].name`);
    else seen.add(nameKey(m.name));
  });

  if (!input.expenses.length) add('NO_EXPENSES', 'expenses');
  input.expenses.forEach((e, i) => {
    const at = `expenses[${i}]`;
    if (!e.amount) add('REQUIRED', `${at}.amount`);
    else if (e.amount.startsWith('-')) add('NEGATIVE_AMOUNT', `${at}.amount`);
    else {
      const parsed = runCore(parseMoney, [e.amount, input.currency], { version });
      if (!parsed.ok) found.push(...coreIssues(input, { ...parsed, errors: parsed.errors.map(err => ({ ...err, path: `${at}.amount` })) }));
      else if (parsed.value === 0n) add('NOT_POSITIVE', `${at}.amount`);
    }
    if (!e.payerId) add('PAYER_REQUIRED', `${at}.payerId`);
    if (!e.participantIds.length) add('PARTICIPANTS_REQUIRED', `${at}.participantIds`);
  });
  return found;
}

const coreInput = input => ({
  currency: input.currency,
  members: input.members.map(m => ({ id: m.id, creationIndex: m.creationIndex, name: m.name })),
  expenses: input.expenses.map(e => ({ label: e.label, amount: e.amount, payerId: e.payerId, participantIds: e.participantIds }))
});

/** The result model: the core's value, joined to the names on the page by id. Text and BigInts only. */
function toModel(input, value) {
  const person = new Map(input.members.map((m, i) => [m.id, { name: m.name, hue: (i % 8) + 1 }]));
  const balance = new Map(value.balances.map(b => [b.memberId, b]));
  const model = {
    currency: value.currency,
    total: value.total,
    balanced: value.balanced,
    people: input.members.map(m => {
      const b = balance.get(m.id);
      return { id: m.id, name: m.name, hue: person.get(m.id).hue, paid: b.paid, share: b.share, balance: b.balance, position: positionOf(b.balance) };
    }),
    transfers: value.transfers.map(t => ({
      fromId: t.fromId, toId: t.toId, amount: t.amount,
      from: person.get(t.fromId).name, fromHue: person.get(t.fromId).hue,
      to: person.get(t.toId).name, toHue: person.get(t.toId).hue
    })),
    expenses: value.expenses.map((e, i) => ({
      n: i + 1,
      label: e.label,
      amount: e.amount,
      payer: person.get(e.payerId).name,
      everyone: e.allocations.length === input.members.length,
      sharedBy: e.allocations.map(a => person.get(a.memberId).name),
      allocations: e.allocations.map(a => ({ name: person.get(a.memberId).name, amount: a.amount }))
    }))
  };
  reconcile(model, value);
  return model;
}

/**
 * Reconciliation guard (playbook §3), a check and never a calculation: the
 * page refuses to show a ledger whose figures don't agree. Every expense's
 * shares add up to it; paid and shares both add up to the total; balances add
 * up to zero; and applying the payments, in order, leaves every balance at
 * exactly zero with positive amounts only (C3.15, S8).
 */
function reconcile(model, value) {
  const sum = values => values.reduce((a, b) => a + b, 0n);
  const fail = what => { throw new Error('expense-split: ' + what); };
  if (sum(value.expenses.map(e => e.amount)) !== model.total) fail('expenses do not add up to the total');
  for (const e of value.expenses) if (sum(e.allocations.map(a => a.amount)) !== e.amount) fail('an expense does not reconcile');
  if (sum(model.people.map(p => p.paid)) !== model.total || sum(model.people.map(p => p.share)) !== model.total) fail('paid or shares do not add up');
  if (model.people.some(p => p.paid - p.share !== p.balance) || sum(model.people.map(p => p.balance)) !== 0n) fail('balances do not reconcile');
  const open = new Map(model.people.map(p => [p.id, p.balance]));
  for (const t of model.transfers) {
    if (t.amount <= 0n || !open.has(t.fromId) || !open.has(t.toId)) fail('invalid payment');
    open.set(t.fromId, open.get(t.fromId) + t.amount);
    open.set(t.toId, open.get(t.toId) - t.amount);
  }
  if ([...open.values()].some(v => v !== 0n)) fail('payments do not settle every balance');
  if (model.balanced !== (model.transfers.length === 0)) fail('balanced flag disagrees with the payments');
}

function calculate() {
  const input = read();
  const client = clientIssues(input);
  if (client.length) return { ok: false, issues: client };
  const result = runCore(settleExpenses, [coreInput(input)], { version });
  if (!result.ok) return { ok: false, issues: coreIssues(input, result) };
  const model = toModel(input, result.value);
  const status = `${formatMoney(model.total, model.currency)} across ${count(model.expenses.length, 'expense')}, between ${model.people.length} people. ${model.balanced ? BALANCED_LINE : paymentsHeading(model.transfers.length) + '.'}`;
  return { ok: true, model, status, announcement: 'Result ready. ' + status };
}

/* ---------- Result (text only: h() and textContent) ---------- */

function render(model) {
  const money = minor => formatMoney(minor, model.currency);

  $('#transfers-title').textContent = paymentsHeading(model.transfers.length);
  const list = clear($('#result-transfers'));
  if (model.balanced) list.append(h('li', { text: BALANCED_LINE }));
  for (const t of model.transfers) list.append(h('li', {}, `${t.from} pays ${t.to} `, h('strong', { text: money(t.amount) })));

  const tiles = clear($('#result-tiles'));
  for (const p of model.people) {
    append(tiles, h('li', { class: `tile tile--person mc-${p.hue}` },
      h('span', { class: 'tile__label', text: p.name }),
      h('span', { class: 'tile__note', text: TO_DO[p.position] }),
      h('span', { class: 'tile__value', text: money(magnitude(p.balance)) }),
      h('span', { class: 'tile__note', text: `Paid ${money(p.paid)} \u00b7 fair share ${money(p.share)}` })));
  }
  append(tiles, h('li', { class: 'tile tile--total' },
    h('span', { class: 'tile__label', text: 'Total spent' }),
    h('span', { class: 'tile__value', text: money(model.total) }),
    h('span', { class: 'tile__note', text: `${count(model.expenses.length, 'expense')} \u00b7 ${currencyName(model.currency)}` })));

  // Balances: one row per person, in the order they are listed.
  const balances = $('#result-balances');
  const bCell = (label, text, num = true) => h('td', { class: num ? 'num' : null, dataset: { label }, text });
  clear(balances.tBodies[0]).append(...model.people.map(p => h('tr', {},
    h('th', { scope: 'row', dataset: { label: 'Person' }, text: p.name }),
    bCell('Paid', money(p.paid)), bCell('Fair share', money(p.share)), bCell('Balance', balanceText(p, model.currency)))));
  clear(balances.tFoot).append(h('tr', {}, h('th', { scope: 'row', text: 'Total' }), bCell('Paid', money(model.total)), bCell('Fair share', money(model.total)), bCell('Balance', '')));

  // Ledger: each expense, who paid, who shared it and each share (rounded per expense, S3).
  const ledger = $('#result-expenses');
  const eCell = (label, text, num = false) => h('td', { class: num ? 'num' : null, dataset: { label }, text });
  clear(ledger.tBodies[0]).append(...model.expenses.map(e => h('tr', {},
    h('th', { scope: 'row', dataset: { label: 'Expense' }, text: e.label }),
    eCell('Paid by', e.payer), eCell('Split between', sharedText(e)), eCell('Each share', sharesText(e, model.currency)), eCell('Amount', money(e.amount), true))));
  clear(ledger.tFoot).append(h('tr', {}, h('th', { scope: 'row', text: `Total of ${count(model.expenses.length, 'expense')}` }), eCell('Paid by', ''), eCell('Split between', ''), eCell('Each share', ''), eCell('Amount', money(model.total), true)));
  $('#ledger-count').textContent = `(${count(model.expenses.length, 'expense')})`;

  clear($('#result-method')).append(...methodLines(model).map(text => h('p', { text })));
}

/* ---------- Exports ---------- */

function copySummary(model) {
  const money = minor => formatMoney(minor, model.currency);
  const out = [`Settling up: ${money(model.total)} across ${count(model.expenses.length, 'expense')} (${model.currency})`];
  if (model.balanced) out.push(BALANCED_LINE);
  else out.push(`${paymentsHeading(model.transfers.length)}:`, ...model.transfers.map(t => transferText(t, model.currency)));
  out.push('Where everyone stands, before any payments:');
  for (const p of model.people) out.push(`${p.name}: ${balanceText(p, model.currency).toLowerCase()} (paid ${money(p.paid)}, fair share ${money(p.share)})`);
  out.push('A record only: no payments are sent or requested.');
  return out.join('\n');
}

// Two CSV files (balances and payments). The layout has one CSV button, so a
// second one is made from it here, before the controller wires the export bar
// (CR-pending-shared-expense-splitter-1 asks for this in the framework).
const csvButton = $('#result-export [data-action="csv"]');
const transfersButton = csvButton.cloneNode(true);
transfersButton.dataset.action = 'csv-transfers';
transfersButton.dataset.filename = TRANSFERS_FILE;
csvButton.lastChild.textContent = 'Download balances CSV';
transfersButton.lastChild.textContent = 'Download payments CSV';
csvButton.after(transfersButton);

const printer = createPrint({ build: buildPrint, getState: () => (controller ? { state: controller.state, model: controller.model } : { state: 'empty', model: null }) });

controller = createController({
  calculate,
  render,
  reset() {
    expenses.reset(); people.reset(); currency.reset();
    syncExpenses();
  },
  // Untouched default names are not work worth confirming; any expense is.
  hasWork: () => expenses.rows().length > 0
    || people.rows().some(r => { const n = $('input[id$="-name"]', r); return n.value.trim() && !isDefault(n); }),
  exports: {
    print: () => printer.print(),
    csv: model => downloadCsv(csvButton.dataset.filename || BALANCES_FILE, balanceColumns(model), balanceRows(model)),
    'csv-transfers': model => downloadCsv(TRANSFERS_FILE, transferColumns(model), transferRows(model)),
    copy: model => copyText(copySummary(model))
  }
});
// Print options change what prints, not the result: rebuild the printout in place.
for (const box of $$('input[name="print-option"]')) box.addEventListener('change', () => printer.rebuild());

syncExpenses();
