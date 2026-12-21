// Copy-me tool script (plan §8). The wiring every tool follows:
//   read the form → plain input (money as decimal strings) → client checks →
//   core through runCore → issues (paths mapped to fields) or a model →
//   render (text only) + CSV rows (typed) + copy text + print nodes.
// Never calculate here: the core does the maths; this file only maps.
// Working reference: src/dev/tools/fixture-split/tool.js.

import '/js/ui/site.js';
import { $, h, append, clear } from '/js/ui/dom.js';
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
import { parseMoney, allocateEqual } from '/js/core/money/index.mjs';
import { messages } from './messages.js';
import { buildPrint } from './print-model.js';

const version = CORE_VERSIONS.financial;   // the core contract this page was written against
const form = $('#workspace');
const currencySelect = $('#f-currency');
const identity = createIdentity();
let controller = null;

/* ---------- Form ---------- */

const rows = createRows({
  group: $('[data-rows="members"]', form),
  allocate: identity.allocator('member'),
  onChange: () => controller?.invalidate()
});

// Default currency from the page language, then the browser language (never IP).
if (!$('#f-total', form).value) currencySelect.value = defaultCurrencyFor([preferredLocale()]);
const currency = bindCurrency({ select: currencySelect, symbolFor: currencyUnit, nameFor: currencyName });

function read() {
  return {
    total: $('#f-total', form).value,
    currency: currencySelect.value,
    members: rows.entries().map(({ id, creationIndex, el }) => ({ id, creationIndex, name: $('input[id$="-name"]', el).value.trim() }))
  };
}

/* ---------- Checks and calculation ---------- */

const issue = (code, path, message = '') => ({ path, code, message: messageFor({ code, path, message }, messages) });

/** Cheap client checks first, so several problems surface together. */
function clientIssues(input) {
  const found = [];
  if (!input.total.trim()) found.push(issue('REQUIRED', 'total'));
  const seen = new Set();
  input.members.forEach((m, i) => {
    if (!m.name) found.push(issue('REQUIRED', `members[${i}].name`));
    else if (seen.has(m.name.toLowerCase())) found.push(issue('DUPLICATE_NAME', `members[${i}].name`));
    else seen.add(m.name.toLowerCase());
  });
  return found;
}

// Core paths → this form's field paths (field id = "f-" + path with [i] → -i-).
const mapPath = path => path.replace(/^amount$/, 'total').replace(/^recipients/, 'members');
const coreIssues = result => issuesFrom(result, messages).map(i => ({ ...i, path: mapPath(i.path) }));

function calculate() {
  const input = read();
  const client = clientIssues(input);
  if (client.length) return { ok: false, issues: client };

  const parsed = runCore(parseMoney, [input.total, input.currency], { version });
  if (!parsed.ok) return { ok: false, issues: coreIssues(parsed) };
  if (parsed.value === 0n) return { ok: false, issues: [issue('NOT_POSITIVE', 'total')] };

  const recipients = input.members.map(m => ({ id: m.id, creationIndex: m.creationIndex, weight: 1n }));
  const result = runCore(allocateEqual, [parsed.value, recipients], { version });
  if (!result.ok) return { ok: false, issues: coreIssues(result) };

  const amounts = new Map(result.value.map(r => [r.id, r.amount]));
  const model = {
    currency: input.currency,
    total: parsed.value,
    people: input.members.map((m, i) => ({ id: m.id, hue: (i % 8) + 1, name: m.name, amount: amounts.get(m.id) }))
  };
  const status = `${formatMoney(model.total, model.currency)} split equally between ${model.people.length} people.`;
  return { ok: true, model, status, announcement: 'Result ready. ' + status };
}

/* ---------- Result (text only: h() and textContent; user text is never parsed as HTML) ---------- */

function render(model) {
  const money = minor => formatMoney(minor, model.currency);
  const tiles = clear($('#result-tiles'));
  for (const person of model.people) {
    append(tiles, h('li', { class: `tile tile--person mc-${person.hue}` },
      h('span', { class: 'tile__label', text: person.name }),
      h('span', { class: 'tile__value', text: money(person.amount) })));
  }
  const table = $('#result-table');
  const body = clear(table.tBodies[0]);
  for (const person of model.people) {
    body.append(h('tr', {},
      h('th', { scope: 'row', dataset: { label: 'Person' }, text: person.name }),
      h('td', { class: 'num', dataset: { label: 'Pays' }, text: money(person.amount) })));
  }
  clear(table.tFoot).append(h('tr', {},
    h('th', { scope: 'row', text: 'Total' }),
    h('td', { class: 'num', dataset: { label: 'Pays' }, text: money(model.total) })));
  $('#result-method').textContent = `Shares are worked out to the smallest unit of the currency, so they add up to exactly ${money(model.total)}.`;
  printer.rebuild();
}

/* ---------- Exports ---------- */

// Typed columns: values are checked, and text is guarded against spreadsheet formulas.
const csvColumns = model => [
  { key: 'person', label: 'Person', type: 'text' },
  { key: 'share', label: 'Share', type: 'decimal' },
  { key: 'currency', label: 'Currency', type: 'currency', values: [model.currency] }
];
const csvRows = model => model.people.map(person => ({ person: person.name, share: csvAmount(person.amount, model.currency), currency: model.currency }));

function copySummary(model) {
  const money = minor => formatMoney(minor, model.currency);
  return [`Shared cost: ${money(model.total)} (${model.currency})`, ...model.people.map(person => `${person.name}: ${money(person.amount)}`)].join('\n');
}

const printer = createPrint({ build: buildPrint, getState: () => (controller ? { state: controller.state, model: controller.model } : { state: 'empty', model: null }) });

controller = createController({
  calculate,
  render,
  reset() { rows.reset(); currency.reset(); },
  hasWork: () => Boolean($('#f-total', form).value.trim() || rows.entries().some(r => $('input[id$="-name"]', r.el).value.trim())),
  exports: {
    print: () => printer.print(),
    csv: model => downloadCsv($('[data-action="csv"]').dataset.filename, csvColumns(model), csvRows(model)),
    copy: model => copyText(copySummary(model))
  }
});
