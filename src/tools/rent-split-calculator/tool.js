// Rent split calculator (W06-P01 C1). Pattern: docs/w05-tool-playbook.md. Every amount comes from the money core.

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
import { formatShare, hundredthsDigits } from '/js/adapters/shares.js';
import { parseMoney, splitRent } from '/js/core/money/index.mjs';
import { messages } from './messages.js';
import { buildPrint } from './print-model.js';
import { csvColumns, csvRows } from './csv.js';
import { METHOD_PHRASE, BASIS, INCOME_PERIOD, UNITS, SIZE_LABEL, periodText, sizeText, measuredText, joinNames, roundingText, leftoverText } from './text.js';

const version = CORE_VERSIONS.financial;
const form = $('#workspace');
const currencySelect = $('#f-currency');
const identity = createIdentity();
let controller = null;

/* ---------- Form ---------- */

const method = () => ($('input[name="method"]:checked', form) || {}).value || 'equal';
const value = (selector, root = form) => ($(selector, root) || {}).value || '';

const rooms = createRows({
  group: $('[data-rows="rooms"]', form),
  allocate: identity.allocator('room'),
  initial: 2,
  defaults: { field: 'input[id$="-name"]', pattern: 'Bedroom {n}' },
  // Removing a bedroom someone is in: confirm, then those people choose again (never silently reassigned).
  references: row => {
    const names = people.entries().filter(p => $('select[id$="-room"]', p.el).value === row.dataset.rowId).map(p => personName(p.el, people.rows().indexOf(p.el)));
    return names.length ? `${joinNames(names)} ${names.length === 1 ? 'is' : 'are'} in this bedroom. If you remove it, choose another bedroom for ${names.length === 1 ? 'them' : 'each of them'}.` : null;
  },
  onChange: () => { paintUnits(); syncRoomSelects(); controller?.invalidate(); }
});

const people = createRows({
  group: $('[data-rows="members"]', form),
  allocate: identity.allocator('member'),
  defaults: { field: 'input[id$="-name"]', pattern: 'Person {n}' },
  onChange: () => { applyMethod(); syncRoomSelects(); controller?.invalidate(); }
});

/** The visible name of row i, or "person 2" / "Bedroom 2" when blank (used in messages, R3). */
function personName(el, i) { return $('input[id$="-name"]', el).value.trim() || `person ${i + 1}`; }
function roomName(el, i) { return $('input[id$="-name"]', el).value.trim() || `bedroom ${i + 1}`; }

/** Show the fields the chosen method needs; hidden inputs are kept but never checked (C1.3). */
function applyMethod() {
  const current = method();
  for (const el of $$('[data-method-only]', form)) el.hidden = el.dataset.methodOnly !== current;
  // Step numbers follow the visible steps.
  $$('.wstep', form).filter(step => !step.closest('[hidden]')).forEach((step, i) => {
    const number = $('.wstep__n', step);
    const label = $('.wstep__n + .sr-only', step);
    if (number) number.textContent = String(i + 1);
    if (label) label.textContent = `Step ${i + 1}: `;
  });
}
for (const radio of $$('input[name="method"]', form)) radio.addEventListener('change', applyMethod);

function applyPeriod() { $('[data-period-custom]', form).hidden = value('#f-period') !== 'custom'; }
$('#f-period').addEventListener('change', applyPeriod);

/** Bedroom unit beside every size field ("m²", "ft²"; agreed weights have none). */
function paintUnits() {
  const unit = UNITS[value('#f-roomUnit')] || '';
  for (const row of rooms.rows()) {
    const tag = $('[data-unit]', row);
    tag.textContent = unit;
    tag.hidden = !unit;
    $('label[for$="-weight"]', row).textContent = unit ? 'Size' : 'Weight';
  }
}
$('#f-roomUnit').addEventListener('change', paintUnits);

/** Each person's bedroom select lists the current bedrooms by stable id; a choice survives renames. */
function syncRoomSelects() {
  const list = rooms.entries().map(({ id, el }, i) => ({ id, name: roomName(el, i) }));
  people.entries().forEach(({ el }, i) => {
    const select = $('select[id$="-room"]', el);
    const fresh = select.dataset.ready !== '1';
    const current = fresh ? (list[i] ? list[i].id : '') : select.value;
    select.replaceChildren(h('option', { value: '', text: 'Choose a bedroom' }), ...list.map(room => h('option', { value: room.id, text: room.name })));
    select.value = list.some(room => room.id === current) ? current : '';
    select.dataset.ready = '1';
  });
}
$('[data-rows="rooms"]', form).addEventListener('input', event => { if (event.target.matches('input[id$="-name"]')) syncRoomSelects(); });

/** "More options" summaries say what is inside, so the 50% assumption is always visible. */
function paintHints() {
  const [income, room] = $$('.more__hint', form);
  if (income) income.textContent = `${INCOME_PERIOD[value('#f-incomePeriod')]} ${BASIS[value('#f-incomeBasis')]}`;
  const percent = value('#f-commonPercent').trim();
  if (room) room.textContent = `Shared space: ${/^\d{1,3}$/.test(percent) ? percent + '%' : '(check the value)'} of the rent`;
}
form.addEventListener('input', paintHints);
form.addEventListener('change', paintHints);

// Default currency from the page language, then the browser language (never IP).
if (!value('#f-amount')) currencySelect.value = defaultCurrencyFor([preferredLocale()]);
const currency = bindCurrency({ select: currencySelect, symbolFor: currencyUnit, nameFor: currencyName });

function read() {
  const m = method();
  const period = value('#f-period');
  return {
    amount: value('#f-amount'),
    currency: currencySelect.value,
    method: m,
    period: { key: period, label: period === 'custom' ? value('#f-periodLabel').trim() : period },
    incomePeriod: value('#f-incomePeriod'),
    incomeBasis: value('#f-incomeBasis'),
    roomUnit: value('#f-roomUnit'),
    commonPercent: value('#f-commonPercent').trim(),
    members: people.entries().map(({ id, creationIndex, el }, i) => ({
      id, creationIndex,
      name: $('input[id$="-name"]', el).value.trim(),
      subject: personName(el, i),
      income: $('input[id$="-income"]', el).value.trim(),
      roomId: $('select[id$="-room"]', el).value
    })),
    rooms: rooms.entries().map(({ id, creationIndex, el }, i) => ({
      id, creationIndex,
      name: $('input[id$="-name"]', el).value.trim(),
      subject: roomName(el, i),
      weight: $('input[id$="-weight"]', el).value.trim()
    }))
  };
}

/* ---------- Checks and calculation ---------- */

/** R3: the person or bedroom a path is about, by its visible name. */
const subjects = input => path => {
  const m = /^(members|rooms)\[(\d+)\]/.exec(path);
  const row = m && input[m[1]][Number(m[2])];
  return row ? row.subject : null;
};
const issue = (input, code, path, message = '') => ({ path, code, message: messageFor({ code, path, message, subject: subjects(input)(path) }, messages) });

// Core paths → this form's fields: the custom period, an empty bedroom's name, everyone's bedroom choices.
const mapPath = path => path.replace(/^period$/, 'periodLabel').replace(/^(rooms\[\d+\])\.occupantIds.*$/, '$1.name').replace(/^rooms$/, 'members');
const coreIssues = (input, result) => issuesFrom(result, messages, { mapPath, subjectFor: subjects(input) });

const nameKey = name => name.toLowerCase().replace(/\s+/gu, ' ');

/** Cheap checks first, so several problems surface together; the core still validates everything. */
function clientIssues(input) {
  const found = [];
  const add = (code, path) => found.push(issue(input, code, path));
  const parse = (text, path) => {
    const parsed = runCore(parseMoney, [text, input.currency], { version });
    if (!parsed.ok) found.push(...coreIssues(input, { ...parsed, errors: parsed.errors.map(e => ({ ...e, path })) }));
    return parsed.ok ? parsed.value : null;
  };

  if (!input.amount.trim()) add('REQUIRED', 'amount');
  else if (parse(input.amount, 'amount') === 0n) add('NOT_POSITIVE', 'amount');
  if (input.period.key === 'custom' && !input.period.label) add('REQUIRED', 'periodLabel');

  const seen = new Set();
  input.members.forEach((m, i) => {
    if (!m.name) add('REQUIRED', `members[${i}].name`);
    else if (seen.has(nameKey(m.name))) add('DUPLICATE_NAME', `members[${i}].name`);
    else seen.add(nameKey(m.name));
  });

  if (input.method === 'income') {
    let positive = false;
    let complete = true;
    input.members.forEach((m, i) => {
      if (!m.income) { add('REQUIRED', `members[${i}].income`); complete = false; return; }
      const parsed = parse(m.income, `members[${i}].income`);
      if (parsed === null) complete = false;
      else if (parsed > 0n) positive = true;
    });
    // On the first income field, so the summary link lands where the fix is.
    if (complete && !positive) add('ZERO_INCOME', 'members[0].income');
  }

  if (input.method === 'room') {
    if (!/^\d{1,3}$/.test(input.commonPercent) || Number(input.commonPercent) > 100) {
      add(input.commonPercent ? 'INVALID_PERCENT' : 'REQUIRED', 'commonPercent');
    }
    const roomNames = new Set();
    input.rooms.forEach((r, i) => {
      if (!r.name) add('REQUIRED', `rooms[${i}].name`);
      else if (roomNames.has(nameKey(r.name))) add('DUPLICATE_ROOM_NAME', `rooms[${i}].name`);
      else roomNames.add(nameKey(r.name));
      if (!r.weight) add('REQUIRED', `rooms[${i}].weight`);
    });
    input.members.forEach((m, i) => { if (!m.roomId) add('ROOM_REQUIRED', `members[${i}].room`); });
    input.rooms.forEach((r, i) => { if (!input.members.some(m => m.roomId === r.id)) add('EMPTY_ROOM', `rooms[${i}].name`); });
  }
  return found;
}

function coreInput(input) {
  const base = {
    currency: input.currency,
    amount: input.amount,
    method: input.method,
    period: input.period.label,
    members: input.members.map(m => ({ id: m.id, creationIndex: m.creationIndex, name: m.name, ...(input.method === 'income' ? { income: m.income } : {}) }))
  };
  if (input.method === 'income') return { ...base, incomePeriod: input.incomePeriod, incomeBasis: input.incomeBasis };
  if (input.method === 'room') {
    return {
      ...base,
      roomUnit: input.roomUnit,
      commonPercent: Number(input.commonPercent),
      rooms: input.rooms.map(r => ({ id: r.id, creationIndex: r.creationIndex, weight: r.weight, occupantIds: input.members.filter(m => m.roomId === r.id).map(m => m.id) }))
    };
  }
  return base;
}

/** The result model: the core's value, joined to the names on the page. Text and BigInts only. */
function toModel(input, value) {
  const byId = new Map(value.contributions.map(c => [c.memberId, c]));
  const roomById = new Map((value.rooms || []).map(r => [r.id, r]));
  const roomInput = new Map(input.rooms.map(r => [r.id, r]));
  const share = new Map((value.proportions || []).map(pr => [pr.memberId, pr]));
  const model = {
    currency: value.currency,
    total: value.total,
    method: value.method,
    period: input.period,
    incomePeriod: input.incomePeriod,
    incomeBasis: input.incomeBasis,
    roomUnit: value.roomUnit || null,
    commonPercent: value.commonPercent ?? null,
    commonTotal: value.commonTotal ?? null,
    privateTotal: value.privateTotal ?? null,
    incomeTotal: value.method === 'income' ? value.proportions[0].denominator : null,
    people: input.members.map((m, i) => {
      const c = byId.get(m.id);
      const room = c.roomId ? roomById.get(c.roomId) : null;
      return {
        id: m.id, hue: (i % 8) + 1, name: m.name,
        amount: c.amount, common: c.common ?? null, private: c.private ?? null,
        incomeMinor: value.method === 'income' ? share.get(m.id).numerator : null,
        roomId: c.roomId || null,
        roomName: room ? roomInput.get(room.id).name : null,
        roomSize: room ? room.weightHundredths : null,
        sharesRoom: room ? room.occupantIds.length > 1 : false
      };
    })
  };
  model.rooms = (value.rooms || []).map(room => ({
    id: room.id, name: roomInput.get(room.id).name, hundredths: room.weightHundredths, privateTotal: room.privateTotal,
    occupants: room.occupantIds.map(id => model.people.find(person => person.id === id).name)
  }));
  model.totalSize = model.rooms.reduce((sum, room) => sum + room.hundredths, 0n);
  // Sizes share one number of decimal places, so they line up ("11.0 m²" beside "14.5 m²").
  model.sizeDigits = Math.max(0, ...model.rooms.map(room => hundredthsDigits(room.hundredths)));
  // A reconciliation guard, not a calculation: never show shares that don't add up.
  if (model.people.reduce((sum, person) => sum + person.amount, 0n) !== model.total) throw new Error('rent: shares do not reconcile');
  return model;
}

function calculate() {
  const input = read();
  const client = clientIssues(input);
  if (client.length) return { ok: false, issues: client };
  const result = runCore(splitRent, [coreInput(input)], { version });
  if (!result.ok) return { ok: false, issues: coreIssues(input, result) };
  const model = toModel(input, result.value);
  const status = `${formatMoney(model.total, model.currency)} ${periodText(model.period).after}, ${METHOD_PHRASE[model.method]} between ${model.people.length} people.`;
  return { ok: true, model, status, announcement: 'Result ready. ' + status };
}

/* ---------- Result (text only: h() and textContent) ---------- */

const COLUMNS = {
  equal: [['Person'], ['Share of rent', true], ['Pays', true]],
  income: [['Person'], ['Income share', true], ['Pays', true]],
  room: [['Person'], ['Bedroom'], ['Size', true], ['Shared space', true], ['Bedroom part', true], ['Pays', true]]
};

function render(model) {
  const money = minor => formatMoney(minor, model.currency);
  const period = periodText(model.period);
  const rentShare = person => formatShare(person.amount, model.total);

  const tiles = clear($('#result-tiles'));
  for (const person of model.people) {
    const detail = model.method === 'equal' ? 'Equal share'
      : model.method === 'income' ? `${formatShare(person.incomeMinor, model.incomeTotal)} of household income`
        : `${person.roomName}, ${sizeText(person.roomSize, model.roomUnit, model.sizeDigits)}${person.sharesRoom ? ' (shared)' : ''}`;
    append(tiles, h('li', { class: `tile tile--person mc-${person.hue}` },
      h('span', { class: 'tile__label', text: person.name }),
      h('span', { class: 'tile__value', text: money(person.amount) }),
      h('span', { class: 'tile__note', text: `${rentShare(person)} of the rent` }),
      h('span', { class: 'tile__note', text: detail })));
  }
  append(tiles, h('li', { class: 'tile tile--total' },
    h('span', { class: 'tile__label', text: 'Total rent' }),
    h('span', { class: 'tile__value', text: money(model.total) }),
    h('span', { class: 'tile__note', text: `${period.per} \u00b7 ${currencyName(model.currency)}` })));

  const table = $('#result-table');
  const columns = model.method === 'room' ? COLUMNS.room.map(([label, num]) => [label === 'Size' ? SIZE_LABEL(model.roomUnit) : label, num]) : COLUMNS[model.method];
  clear(table.tHead.rows[0]).append(...columns.map(([label, num]) => h('th', { scope: 'col', class: num ? 'num' : null, text: label })));
  const cell = (i, text) => h('td', { class: columns[i][1] ? 'num' : null, dataset: { label: columns[i][0] }, text });
  const body = clear(table.tBodies[0]);
  for (const person of model.people) {
    const cells = model.method === 'room'
      ? [person.roomName, sizeText(person.roomSize, model.roomUnit, model.sizeDigits), money(person.common), money(person.private), money(person.amount)]
      : [model.method === 'income' ? formatShare(person.incomeMinor, model.incomeTotal) : rentShare(person), money(person.amount)];
    body.append(h('tr', {}, h('th', { scope: 'row', dataset: { label: 'Person' }, text: person.name }), ...cells.map((text, i) => cell(i + 1, text))));
  }
  const totals = model.method === 'room' ? ['', '', money(model.commonTotal), money(model.privateTotal), money(model.total)] : ['', money(model.total)];
  clear(table.tFoot).append(h('tr', {}, h('th', { scope: 'row', text: 'Total' }), ...totals.map((text, i) => cell(i + 1, text))));

  // How this was worked out, in words (R4: leftovers named where the core's amounts show them).
  const lines = [];
  if (model.method === 'equal') {
    lines.push(`The rent is split equally between ${model.people.length} people.`);
    lines.push(leftoverText(model.people, x => x.amount, model.currency, 'The rent') || 'It divides exactly, with nothing left over.');
  } else if (model.method === 'income') {
    lines.push(`Each person pays in proportion to their share of everyone's ${INCOME_PERIOD[model.incomePeriod].toLowerCase()} ${BASIS[model.incomeBasis]} added together. Someone with no income pays nothing. Percentages are rounded for display; the amounts are exact.`);
  } else {
    lines.push(`${model.commonPercent}% of the rent (${money(model.commonTotal)}) is for shared space and is split equally between ${model.people.length} people. The other ${money(model.privateTotal)} is split between bedrooms ${measuredText(model.totalSize, model.roomUnit, model.sizeDigits)}.`);
    for (const room of model.rooms.filter(r => r.occupants.length > 1)) {
      lines.push(`${joinNames(room.occupants)} share ${room.name}, so they split its ${money(room.privateTotal)} equally.`);
      const inRoom = leftoverText(model.people.filter(person => person.roomId === room.id), x => x.private, model.currency, `${room.name}'s part`);
      if (inRoom) lines.push(inRoom);
    }
    const left = leftoverText(model.people, x => x.common, model.currency, 'The shared-space part');
    if (left) lines.push(left);
  }
  lines.push(roundingText(model));
  clear($('#result-method')).append(...lines.map(text => h('p', { text })));
}

/* ---------- Exports ---------- */

function copySummary(model) {
  const money = minor => formatMoney(minor, model.currency);
  const out = [`Rent split: ${money(model.total)} ${periodText(model.period).after} (${model.currency}), ${METHOD_PHRASE[model.method]}`];
  if (model.method === 'room') out.push(`Shared space: ${model.commonPercent}% (${money(model.commonTotal)}), split equally`);
  for (const person of model.people) {
    const detail = model.method === 'room' ? ` (${person.roomName}, ${sizeText(person.roomSize, model.roomUnit, model.sizeDigits)})`
      : model.method === 'income' ? ` (${formatShare(person.incomeMinor, model.incomeTotal)} of household income)` : '';
    out.push(`${person.name}: ${money(person.amount)}${detail}`);
  }
  out.push(`Total: ${money(model.total)}`);
  return out.join('\n');
}

const printer = createPrint({ build: buildPrint, getState: () => (controller ? { state: controller.state, model: controller.model } : { state: 'empty', model: null }) });

controller = createController({
  calculate,
  render,
  reset() {
    rooms.reset(); people.reset(); currency.reset();
    applyMethod(); applyPeriod(); paintUnits(); syncRoomSelects(); paintHints();
  },
  // Untouched defaults (Person 1, Bedroom 1, 50%) are not work worth confirming.
  hasWork: () => Boolean(value('#f-amount').trim()
    || people.rows().some(r => { const n = $('input[id$="-name"]', r); return (n.value.trim() && !isDefault(n)) || $('input[id$="-income"]', r).value.trim(); })
    || rooms.rows().some(r => { const n = $('input[id$="-name"]', r); return (n.value.trim() && !isDefault(n)) || $('input[id$="-weight"]', r).value.trim(); })),
  exports: {
    print: () => printer.print(),
    csv: model => downloadCsv($('[data-action="csv"]').dataset.filename, csvColumns(model), csvRows(model)),
    copy: model => copyText(copySummary(model))
  }
});
// Print options change what prints, not the result: rebuild the printout in place.
for (const box of $$('input[name="print-option"]')) box.addEventListener('change', () => printer.rebuild());

applyMethod(); applyPeriod(); paintUnits(); syncRoomSelects(); paintHints();
