// Household bills calculator (W06-P04 C3). Pattern: docs/w05-tool-playbook.md and the
// rent reference. Every amount comes from the Batch 2 core (calculateAnnualisedBills,
// and convertPeriodAmount for each bill's yearly figure), through runCore.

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
import { batch2 } from '/js/adapters/batch2.js';
import { formatMoney, parseAmount, currencyName, currencyUnit, defaultCurrencyFor } from '/js/adapters/money.js';
import { messages } from './messages.js';
import { buildPrint } from './print-model.js';
import { csvColumns, csvRows } from './csv.js';
import { ESTIMATE, EVERY, CAVEAT, CAVEAT_SHORT, billCount, factorsText, frequencyWithFactor, roundingText } from './text.js';

const version = CORE_VERSIONS.batch2;
const form = $('#workspace');
const currencySelect = $('#f-currency');
const identity = createIdentity();
let controller = null;

/* ---------- Form ---------- */

const LABEL = 'input[id$="-label"]';
const AMOUNT = 'input[id$="-amount"]';
const CADENCE = 'select[id$="-cadence"]';

/** The stable generic name the core gives a blank label: "Bill <creationIndex + 1>" (W06-P04 C3.2, F04). */
const fallbackName = row => `Bill ${Number(row.dataset.creationIndex) + 1}`;
/** The name a person sees for a row: what they typed, else the stable generic name (R3, remove buttons, legends). */
const billName = row => $(LABEL, row).value.trim() || fallbackName(row);

const bills = createRows({
  group: $('[data-rows="bills"]', form),
  // The household core's identity sequence has no "bill" kind; "task" gives task-1, task-2, … (ids are never shown).
  allocate: identity.allocator('task'),
  initial: 1,
  labelOf: row => billName(row),
  defaults: { field: LABEL, pattern: 'Bill {n}' },
  onChange: () => controller?.invalidate()
});

// Default currency from the page language, then the browser language (never IP).
currencySelect.value = defaultCurrencyFor([preferredLocale()]);
const currency = bindCurrency({ select: currencySelect, symbolFor: currencyUnit, nameFor: currencyName });

function read() {
  return {
    currency: currencySelect.value,
    bills: bills.entries().map(({ id, creationIndex, el }) => ({
      id, creationIndex,
      label: $(LABEL, el).value,
      subject: billName(el),
      fallback: fallbackName(el),
      amount: $(AMOUNT, el).value.trim(),
      cadence: $(CADENCE, el).value
    }))
  };
}

/* ---------- Checks and calculation ---------- */

/** R3: the bill a path is about, by the name the person sees ("Bill 2" when the name itself is the problem). */
const subjects = input => path => {
  const m = /^bills\[(\d+)\](\.label)?/.exec(path);
  const row = m && input.bills[Number(m[1])];
  return row ? (m[2] ? row.fallback : row.subject) : null;
};
const coreIssues = (input, result) => issuesFrom(result, messages, { subjectFor: subjects(input) });

/**
 * Cheap checks first, so every unfinished row surfaces at once (the core stops at
 * its first issue). The money core parses; the Batch 2 core still validates everything.
 */
function clientIssues(input) {
  const found = [];
  const add = (code, path, subject) => found.push({ path, code, message: messageFor({ code, path, subject }, messages) });
  input.bills.forEach((bill, i) => {
    if ([...bill.label.trim().normalize('NFC')].length > 100) add('TEXT_LIMIT', `bills[${i}].label`, bill.fallback);
    const path = `bills[${i}].amount`;
    if (!bill.amount) { add('REQUIRED', path, bill.subject); return; }
    const parsed = parseAmount(bill.amount, input.currency);
    if (!parsed.ok) found.push(...coreIssues(input, { ...parsed, errors: parsed.errors.map(e => ({ ...e, path })) }));
    else if (parsed.value === 0n) add('NOT_POSITIVE', path, bill.subject);
  });
  return found;
}

const coreInput = input => ({
  currency: input.currency,
  bills: input.bills.map(b => ({ id: b.id, creationIndex: b.creationIndex, label: b.label, amount: b.amount, cadence: b.cadence }))
});

/**
 * The result model: the core's value, joined to the form's rows by stable id.
 * Each bill's yearly figure is the core's own conversion (convertPeriodAmount to
 * yearly, exact). Text-free: BigInts and ids; labels are the core's normalised ones.
 */
function toModel(input, value) {
  const byId = new Map(value.bills.map(b => [b.id, b]));
  const model = {
    currency: value.currency,
    weekly: value.weekly,
    monthly: value.monthly,
    annualised: value.annualised,
    bills: input.bills.map(row => {
      const bill = byId.get(row.id);
      if (!bill) throw new Error('household-bills: a bill is missing from the result');
      const yearly = runCore(batch2().convertPeriodAmount, [{ currency: value.currency, amount: row.amount, from: bill.cadence, to: 'yearly' }], { version });
      if (!yearly.ok) throw new Error('household-bills: yearly conversion failed');
      return { id: bill.id, label: bill.label, cadence: bill.cadence, amount: bill.amount, yearly: yearly.value.amount };
    })
  };
  // A reconciliation guard, not a calculation: never show yearly figures that don't add up to the estimate.
  if (model.bills.length !== value.bills.length
    || model.bills.reduce((sum, bill) => sum + bill.yearly, 0n) !== model.annualised) throw new Error('household-bills: yearly amounts do not reconcile');
  return model;
}

function calculate() {
  const input = read();
  const client = clientIssues(input);
  if (client.length) return { ok: false, issues: client };
  const result = runCore(batch2().calculateAnnualisedBills, [coreInput(input)], { version });
  if (!result.ok) return { ok: false, issues: coreIssues(input, result) };
  const model = toModel(input, result.value);
  const money = minor => formatMoney(minor, model.currency);
  const status = `${billCount(model.bills.length)}: ${money(model.monthly)} in an average month, ${money(model.weekly)} in an average week, and an annualised cost estimate of ${money(model.annualised)}.`;
  return { ok: true, model, status, announcement: 'Result ready. ' + status };
}

/* ---------- Result (text only: h() and textContent) ---------- */

function render(model) {
  const money = minor => formatMoney(minor, model.currency);
  const tile = (label, minor, note, total = false) => h('li', { class: total ? 'tile tile--total' : 'tile' },
    h('span', { class: 'tile__label', text: label }),
    h('span', { class: 'tile__value', text: money(minor) }),
    h('span', { class: 'tile__note', text: note }));
  append(clear($('#result-tiles')),
    tile('Average weekly cost', model.weekly, 'The estimate \u00f7 52'),
    tile('Average monthly cost', model.monthly, 'The estimate \u00f7 12'),
    tile(ESTIMATE, model.annualised, `A year \u00b7 ${billCount(model.bills.length)} \u00b7 ${currencyName(model.currency)}`, true));

  const table = $('#result-table');
  const labels = [...table.tHead.rows[0].cells].map(th => th.textContent);
  const cell = (i, text) => h('td', { class: i >= 2 ? 'num' : null, dataset: { label: labels[i] }, text });
  const body = clear(table.tBodies[0]);
  for (const bill of model.bills) {
    body.append(h('tr', {},
      h('th', { scope: 'row', dataset: { label: labels[0] }, text: bill.label }),
      cell(1, frequencyWithFactor(bill.cadence)), cell(2, money(bill.amount)), cell(3, money(bill.yearly))));
  }
  clear(table.tFoot).append(h('tr', {}, h('th', { scope: 'row', text: ESTIMATE }), cell(1, ''), cell(2, ''), cell(3, money(model.annualised))));

  // How this was worked out (R4: the rounding of the two averages, in words).
  const lines = [
    `Each bill is multiplied by the number of times it is paid in a 52-week year: ${factorsText()}. The yearly amounts add up to the annualised cost estimate of ${money(model.annualised)}, which is exact under these factors.`,
    `The average month is the estimate \u00f7 12 (${money(model.monthly)}) and the average week is the estimate \u00f7 52 (${money(model.weekly)}). ${roundingText(model)}`,
    CAVEAT
  ];
  clear($('#result-method')).append(...lines.map(text => h('p', { text })));
}

/* ---------- Exports ---------- */

function copySummary(model) {
  const money = minor => formatMoney(minor, model.currency);
  return [
    `Household bills (${model.currency}), ${billCount(model.bills.length)}`,
    ...model.bills.map(bill => `${bill.label}: ${money(bill.amount)} ${EVERY[bill.cadence]}`),
    `Average weekly cost: ${money(model.weekly)}`,
    `Average monthly cost: ${money(model.monthly)}`,
    `${ESTIMATE}: ${money(model.annualised)}`,
    `Factors: ${factorsText()}. ${CAVEAT_SHORT}`
  ].join('\n');
}

const printer = createPrint({ build: buildPrint, getState: () => (controller ? { state: controller.state, model: controller.model } : { state: 'empty', model: null }) });

controller = createController({
  calculate,
  render,
  reset() { bills.reset(); currency.reset(); },
  // Untouched default names ("Bill 1") are not work worth confirming.
  hasWork: () => bills.rows().some(row => {
    const label = $(LABEL, row);
    return (label.value.trim() && !isDefault(label)) || $(AMOUNT, row).value.trim();
  }),
  exports: {
    print: () => printer.print(),
    csv: model => downloadCsv($('[data-action="csv"]').dataset.filename, csvColumns(model), csvRows(model)),
    copy: model => copyText(copySummary(model))
  }
});
// Print options change what prints, not the result: rebuild the printout in place.
for (const box of $$('input[name="print-option"]')) box.addEventListener('change', () => printer.rebuild());
