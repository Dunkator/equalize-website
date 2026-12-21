// Fixture tool: split one shared cost equally or by agreed weights (plan step 9).
// The reference wiring every real tool follows (src/tools/_template/tool.js is
// a trimmed copy):
//   read the form → plain input (money as decimal strings) → client checks →
//   core through runCore → issues (paths mapped to fields) or a model →
//   render (text only) + CSV rows (typed) + copy text + print nodes.

import '/js/ui/site.js';
import { $, $$, h, append, clear } from '/js/ui/dom.js';
import { createController } from '/js/ui/controller.js';
import { createRows } from '/js/ui/repeatable-rows.js';
import { createIdentity } from '/js/ui/identity.js';
import { bindCurrency, preferredLocale } from '/js/ui/money-field.js';
import { downloadCsv } from '/js/ui/csv.js';
import { copyText } from '/js/ui/copy.js';
import { createPrint } from '/js/ui/print.js';
import { runCore, issuesFrom, CORE_VERSIONS } from '/js/adapters/run-core.js';
import { messageFor } from '/js/adapters/core-messages.js';
import { formatMoney, csvAmount, currencyUnit, currencyName, defaultCurrencyFor } from '/js/adapters/money.js';
import { parseMoney, allocateEqual, allocateWeighted } from '/js/core/money/index.mjs';
import { messages } from './messages.js';
import { buildPrint } from './print-model.js';

const version = CORE_VERSIONS.financial;
const form = $('#workspace');
const currencySelect = $('#f-currency');
const identity = createIdentity();
let controller = null;

/* ---------- Form ---------- */

const method = () => ($('input[name="method"]:checked', form) || {}).value || 'equal';
const rows = createRows({
  group: $('[data-rows="members"]', form),
  allocate: identity.allocator('member'),
  onChange: () => { showWeights(); controller?.invalidate(); }
});

function showWeights() {
  const weighted = method() === 'weighted';
  for (const box of $$('[data-weight-field]', form)) box.hidden = !weighted;
}
for (const radio of $$('input[name="method"]', form)) radio.addEventListener('change', showWeights);

// Default currency from the page language, then the browser language (never IP).
if (!$('#f-total', form).value) currencySelect.value = defaultCurrencyFor([preferredLocale()]);
const currency = bindCurrency({ select: currencySelect, symbolFor: currencyUnit, nameFor: currencyName });

function read() {
  return {
    total: $('#f-total', form).value,
    currency: currencySelect.value,
    method: method(),
    members: rows.entries().map(({ id, creationIndex, el }) => ({
      id, creationIndex,
      name: $('input[id$="-name"]', el).value.trim(),
      weight: $('input[id$="-weight"]', el).value.trim()
    }))
  };
}

/* ---------- Checks and calculation ---------- */

const issue = (code, path, message = '') => ({ path, code, message: messageFor({ code, path, message }, messages) });

/** Cheap client checks first, so several problems surface together (plan §8). */
function clientIssues(input) {
  const found = [];
  if (!input.total.trim()) found.push(issue('REQUIRED', 'total'));
  const seen = new Map();
  input.members.forEach((m, i) => {
    if (!m.name) found.push(issue('REQUIRED', `members[${i}].name`));
    else {
      const key = m.name.toLowerCase();
      if (seen.has(key)) found.push(issue('DUPLICATE_NAME', `members[${i}].name`));
      seen.set(key, i);
    }
    if (input.method === 'weighted' && !/^(?:\d|[1-9]\d|100)$/.test(m.weight)) {
      found.push(issue('INVALID_INTEGER', `members[${i}].weight`, 'Enter a whole number from 0 to 100.'));
    }
  });
  return found;
}

// Core paths → this form's fields.
const mapPath = path => path.replace(/^amount$/, 'total').replace(/^recipients/, 'members');
const coreIssues = result => issuesFrom(result, messages).map(i => ({ ...i, path: mapPath(i.path) }));

function calculate() {
  const input = read();
  const client = clientIssues(input);
  if (client.length) return { ok: false, issues: client };

  const parsed = runCore(parseMoney, [input.total, input.currency], { version });
  if (!parsed.ok) return { ok: false, issues: coreIssues(parsed) };
  const total = parsed.value;
  if (total === 0n) return { ok: false, issues: [issue('NOT_POSITIVE', 'total')] };

  const recipients = input.members.map(m => ({ id: m.id, creationIndex: m.creationIndex, weight: input.method === 'weighted' ? BigInt(m.weight) : 1n }));
  const result = runCore(input.method === 'weighted' ? allocateWeighted : allocateEqual, [total, recipients], { version });
  if (!result.ok) return { ok: false, issues: coreIssues(result) };

  const amounts = new Map(result.value.map(r => [r.id, r.amount]));
  const model = {
    currency: input.currency,
    method: input.method,
    total,
    people: input.members.map((m, i) => ({ id: m.id, hue: (i % 8) + 1, name: m.name, weight: input.method === 'weighted' ? Number(m.weight) : null, amount: amounts.get(m.id) }))
  };
  const status = `${formatMoney(total, model.currency)} split ${model.method === 'equal' ? 'equally' : 'by agreed weights'} between ${model.people.length} people.`;
  return { ok: true, model, status, announcement: 'Result ready. ' + status };
}

/* ---------- Result (text only) ---------- */

const money = (minor, model) => formatMoney(minor, model.currency);

function render(model) {
  const tiles = clear($('#result-tiles'));
  append(tiles, h('li', { class: 'tile tile--total' },
    h('span', { class: 'tile__label', text: 'Total cost' }),
    h('span', { class: 'tile__value', text: money(model.total, model) }),
    h('span', { class: 'tile__note', text: currencyName(model.currency) })));
  for (const person of model.people) {
    append(tiles, h('li', { class: `tile tile--person mc-${person.hue}` },
      h('span', { class: 'tile__label', text: person.name }),
      h('span', { class: 'tile__value', text: money(person.amount, model) }),
      h('span', { class: 'tile__note', text: person.weight === null ? 'Equal share' : `Weight ${person.weight}` })));
  }
  const table = $('#result-table');
  const body = clear(table.tBodies[0]);
  for (const person of model.people) {
    body.append(h('tr', {},
      h('th', { scope: 'row', dataset: { label: 'Person' }, text: person.name }),
      h('td', { class: 'num', dataset: { label: 'Weight' }, text: person.weight === null ? 'Equal' : String(person.weight) }),
      h('td', { class: 'num', dataset: { label: 'Pays' }, text: money(person.amount, model) })));
  }
  clear(table.tFoot).append(h('tr', {},
    h('th', { scope: 'row', text: 'Total' }),
    h('td', { class: 'num' }),
    h('td', { class: 'num', dataset: { label: 'Pays' }, text: money(model.total, model) })));
  $('#result-method').textContent = `Shares are worked out to the smallest unit of the currency, and any leftover amount goes to the largest remainders, so they add up to exactly ${money(model.total, model)}.`;
  printer.rebuild();
}

/* ---------- Exports ---------- */

const METHODS = { equal: 'Equal', weighted: 'Weighted' };
const csvColumns = model => [
  { key: 'person', label: 'Person', type: 'text' },
  { key: 'method', label: 'Method', type: 'enum', values: Object.values(METHODS) },
  { key: 'weight', label: 'Weight', type: 'integer' },
  { key: 'share', label: 'Share', type: 'decimal' },
  { key: 'currency', label: 'Currency', type: 'currency', values: [model.currency] }
];
const csvRows = model => model.people.map(person => ({
  person: person.name, method: METHODS[model.method], weight: person.weight,
  share: csvAmount(person.amount, model.currency), currency: model.currency
}));

function copySummary(model) {
  const lines = [`Shared cost: ${money(model.total, model)} (${model.currency}), split ${model.method === 'equal' ? 'equally' : 'by agreed weights'}`];
  for (const person of model.people) lines.push(`${person.name}: ${money(person.amount, model)}${person.weight === null ? '' : ` (weight ${person.weight})`}`);
  return lines.join('\n');
}

const printer = createPrint({ build: buildPrint, getState: () => (controller ? { state: controller.state, model: controller.model } : { state: 'empty', model: null }) });

controller = createController({
  calculate,
  render,
  reset() { rows.reset(); currency.reset(); showWeights(); },
  hasWork: () => Boolean($('#f-total', form).value.trim() || rows.entries().some(r => $('input[id$="-name"]', r.el).value.trim())),
  exports: {
    print: () => printer.print(),
    csv: model => downloadCsv($('[data-action="csv"]').dataset.filename, csvColumns(model), csvRows(model)),
    copy: model => copyText(copySummary(model))
  }
});
showWeights();
