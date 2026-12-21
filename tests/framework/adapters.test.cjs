/* Adapters and exports (plan §9, §11; contract C-1, C-2; decision B5, P1).
   Node can load the browser modules directly (src/js is "type": "module"). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const paths = require('../helpers/paths.cjs');

const load = rel => import('file:///' + path.join(paths.root, 'src/js', rel).replace(/\\/g, '/'));
const CORE = path.join(paths.root, 'src/js/core');
const coreSources = () => fs.readdirSync(CORE, { recursive: true, withFileTypes: true })
  .filter(e => e.isFile() && e.name.endsWith('.mjs'))
  .map(e => {
    const file = path.join(e.parentPath || e.path, e.name);
    return { file: path.relative(CORE, file).split(path.sep).join('/'), source: fs.readFileSync(file, 'utf8') };
  });

/* Every code a core can put in an error envelope:
   fail('CODE', …); unique(…, 'CODE') in household; unique(seen, v, 'CODE', …)
   in Batch 2; coreValue(…, 'CODE') overrides; plus the defaults of household
   unique() (DUPLICATE_ID). Warnings come from warnings.push({ code: 'CODE' … })
   or a following `code: 'CODE'` line. */
function collectCodes(source) {
  const errors = new Set();
  const warnings = new Set();
  const add = (set, re) => { for (const m of source.matchAll(re)) set.add(m[1]); };
  add(errors, /\bfail\(\s*'([A-Z][A-Z0-9_]+)'/g);
  add(errors, /\bunique\([^;]*?'([A-Z][A-Z0-9_]+)'/g);
  add(errors, /\bcoreValue\([^;]*?'([A-Z][A-Z0-9_]+)'\s*\)/g);
  add(errors, /function unique\([^)]*code\s*=\s*'([A-Z][A-Z0-9_]+)'/g);
  add(warnings, /warnings\.push\(\{\s*(?:\n\s*)?code:\s*'([A-Z][A-Z0-9_]+)'/g);
  return { errors, warnings };
}

function allCoreCodes() {
  const errors = new Set();
  const warnings = new Set();
  for (const { source } of coreSources()) {
    const found = collectCodes(source);
    for (const c of found.errors) errors.add(c);
    for (const c of found.warnings) warnings.add(c);
  }
  return { errors, warnings };
}

// Each code with every message text the cores attach to it.
function coreMessagesByCode() {
  const map = new Map();
  for (const { source } of coreSources()) {
    for (const m of source.matchAll(/\bfail\(\s*'([A-Z][A-Z0-9_]+)',[^;]*?,\s*('(?:[^'\\]|\\.)*'|`[^`]*`)\s*\)/g)) {
      if (!map.has(m[1])) map.set(m[1], new Set());
      map.get(m[1]).add(m[2].slice(1, -1).replace(/\$\{[^}]+\}/g, '2'));
    }
  }
  return map;
}

test('C-2 collector self-test: fail, both unique() styles, coreValue overrides, defaults and warnings', () => {
  const sample = [
    "fail('ALPHA', path, 'x');",
    "unique(rooms.map(r => r.id), 'rooms', 'BETA');",
    "unique(seenIds, row.id, 'GAMMA', `${at}.id`, 'y');",
    "const d = coreValue(household.parseDate(v), path, 'DELTA');",
    "const n = coreValue(household.daysInMonth(y, m), 'month');",
    "export function unique(values, path, code = 'EPSILON') {",
    "warnings.push({ code: 'ZETA', path: 'x' });",
    "warnings.push({\n    code: 'ETA', path: 'y' });",
    "reasons: ['NOT_AN_ERROR']"
  ].join('\n');
  const { errors, warnings } = collectCodes(sample);
  assert.deepEqual([...errors].sort(), ['ALPHA', 'BETA', 'DELTA', 'EPSILON', 'GAMMA']);
  assert.deepEqual([...warnings].sort(), ['ETA', 'ZETA']);
});

test('C-2: every error and warning code the cores can emit has shared copy', async () => {
  const { coreMessages, coreWarnings } = await load('adapters/core-messages.js');
  const { errors, warnings } = allCoreCodes();
  assert.ok(errors.size >= 60, `collector found only ${errors.size} codes`);
  // Codes reached only indirectly, kept explicit so the collector cannot miss them.
  for (const code of ['DUPLICATE_ID', 'DUPLICATE_INDEX', 'DUPLICATE_LABEL', 'DUPLICATE_WEEKDAY', 'INVALID_DATE', 'INVALID_MONTH']) {
    assert.ok(errors.has(code), 'collector missed ' + code);
  }
  assert.deepEqual([...errors].filter(c => !Object.hasOwn(coreMessages, c)).sort(), [], 'codes without copy');
  assert.deepEqual([...warnings].sort(), Object.keys(coreWarnings).sort(), 'warning codes');
  // No stale entries: every bank key is still a code some core can emit.
  assert.deepEqual(Object.keys(coreMessages).filter(c => !errors.has(c)).sort(), [], 'copy for codes no core emits');
});

test('C-2: cleaning placement reasons have copy', async () => {
  const { coreReasons } = await load('adapters/core-messages.js');
  const cleaning = fs.readFileSync(path.join(CORE, 'household/cleaning.mjs'), 'utf8');
  const reasons = new Set([...cleaning.matchAll(/\['([A-Z][A-Z_]+)'\]/g)].map(m => m[1]));
  assert.deepEqual([...reasons].sort(), Object.keys(coreReasons).sort());
});

test('C-2: shared copy is plain English for every message a core attaches to a code', async () => {
  const { messageFor, GENERIC } = await load('adapters/core-messages.js');
  const jargon = /BigInt|minor units|Expected|identifier|record|boolean|ASCII|Gregorian|undefined|null|NaN|YYYY/;
  for (const [code, messages] of coreMessagesByCode()) {
    for (const message of messages) {
      const text = messageFor({ code, path: 'x', message });
      assert.ok(typeof text === 'string' && text.length > 5, `${code}: empty`);
      assert.ok(!jargon.test(text), `${code} → "${text}"`);
      assert.ok(/[.!]$/.test(text), `${code}: full sentence → "${text}"`);
      if (text === GENERIC) continue;
      assert.ok(/^[A-Z]/.test(text), `${code} → "${text}"`);
    }
  }
});

test('messages: parameterised copy keeps the core numbers; unparseable text falls back to the core message', async () => {
  const { messageFor } = await load('adapters/core-messages.js');
  assert.equal(messageFor({ code: 'EXCESS_PRECISION', path: 'amount', message: 'Use at most 3 decimal places.' }), 'Use no more than 3 decimal places.');
  assert.equal(messageFor({ code: 'EXCESS_PRECISION', path: 'amount', message: 'Use at most 1 decimal places.' }), 'Use no more than 1 decimal place.');
  assert.equal(messageFor({ code: 'EXCESS_PRECISION', path: 'amount', message: 'Use at most 0 decimal places.' }), 'Enter a whole amount, with no decimal places.');
  assert.equal(messageFor({ code: 'INVALID_INTEGER', path: 'n', message: 'Expected a whole number from 1 to 1000000.' }), 'Enter a whole number from 1 to 1000000.');
  assert.equal(messageFor({ code: 'TEXT_LIMIT', path: 'n', message: 'Use at most 80 characters.' }), 'Use 80 characters or fewer.');
  assert.equal(messageFor({ code: 'ITEM_LIMIT', path: 'n', message: 'Use at most 1,000 rows.' }), 'You can add up to 1000 entries.');
  assert.equal(messageFor({ code: 'TEXT_LIMIT', path: 'n', message: 'Too long.' }), 'Too long.');
  assert.equal(messageFor({ code: 'INVALID_PERCENT', path: 'p', message: 'Use a whole percentage from 0 to 100.' }), 'Enter a whole percentage from 0 to 100.');
});

test('messages: tool copy (by code, then by path) beats the shared bank, which beats the core text, then generic', async () => {
  const { messageFor, GENERIC } = await load('adapters/core-messages.js');
  const tool = {
    REQUIRED: [[/^members\[\d+\]\.name$/, 'Enter a name for each person.'], [/^total$/, i => 'Enter the total rent.'], 'Fill in this field.'],
    NOT_POSITIVE: 'Enter rent above zero.'
  };
  assert.equal(messageFor({ code: 'REQUIRED', path: 'members[3].name', message: 'Enter a value.' }, tool), 'Enter a name for each person.');
  assert.equal(messageFor({ code: 'REQUIRED', path: 'total', message: 'Enter a value.' }, tool), 'Enter the total rent.');
  assert.equal(messageFor({ code: 'REQUIRED', path: 'other', message: 'Enter a value.' }, tool), 'Fill in this field.');
  assert.equal(messageFor({ code: 'NOT_POSITIVE', path: 'total', message: 'x' }, tool), 'Enter rent above zero.');
  assert.equal(messageFor({ code: 'UNASSIGNED', path: 'rooms', message: 'x' }, tool), 'Put every person in a room.');
  assert.equal(messageFor({ code: 'NEW_CODE', path: 'x', message: 'A future core message.' }), 'A future core message.');
  assert.equal(messageFor({ code: 'NEW_CODE', path: 'x' }), GENERIC);
  assert.equal(messageFor({ code: 'INVALID_MINOR', path: 'x', message: 'Use nonnegative BigInt minor units.' }), GENERIC);
  // Inherited property names are not codes.
  assert.equal(messageFor({ code: 'toString', path: 'x', message: 'm.' }), 'm.');
});

test('runCore: envelopes pass through; exceptions, wrong versions and malformed envelopes become one generic failure', async () => {
  const { runCore, issuesFrom, warningsFrom, CORE_VERSIONS } = await load('adapters/run-core.js');
  const { GENERIC } = await load('adapters/core-messages.js');
  const money = await load('core/money/index.mjs');
  const household = await load('core/household/index.mjs');
  assert.equal(money.VERSION, CORE_VERSIONS.financial);
  assert.equal(household.VERSION, CORE_VERSIONS.household);

  const ok = runCore(money.parseMoney, ['1,250.50', 'GBP'], { version: CORE_VERSIONS.financial });
  assert.equal(ok.ok, true);
  assert.equal(ok.value, 125050n);
  assert.deepEqual(issuesFrom(ok), []);

  const bad = runCore(money.parseMoney, ['12.345', 'GBP'], { version: CORE_VERSIONS.financial });
  assert.deepEqual(issuesFrom(bad), [{ code: 'EXCESS_PRECISION', path: 'amount', message: 'Use no more than 2 decimal places.' }]);

  const wrongVersion = runCore(money.parseMoney, ['1', 'GBP'], { version: CORE_VERSIONS.household });
  assert.equal(wrongVersion.ok, false);
  assert.equal(wrongVersion.reason, 'version');
  assert.deepEqual(issuesFrom(wrongVersion), [{ code: 'UNEXPECTED', path: '', message: GENERIC }]);
  assert.equal(runCore(() => ({ ok: true, version: 'financial-core/2', value: 1 })).reason, 'version');

  const original = console.error;
  console.error = () => {};
  try {
    assert.equal(runCore(() => { throw new Error('boom'); }).reason, 'exception');
  } finally {
    console.error = original;
  }
  assert.equal(runCore(() => 42).reason, 'envelope');
  assert.equal(runCore(() => ({ ok: false, version: 'household-core/1', errors: [] })).reason, 'envelope');

  const warned = { ok: true, version: 'household-core/1', value: {}, warnings: [{ code: 'INCOMPLETE_ESTIMATES', path: 'occurrences', message: 'core text' }] };
  assert.deepEqual(warningsFrom(runCore(() => warned)), ['Time totals only include tasks with a time estimate.']);
  assert.deepEqual(warningsFrom(runCore(() => warned), { INCOMPLETE_ESTIMATES: 'Tool copy.' }), ['Tool copy.']);
});

test('money adapter: display through the core with grouping and unit; CSV amounts ungrouped at full precision', async () => {
  const m = await load('adapters/money.js');
  assert.equal(m.formatMoney(123450n, 'GBP'), '£1,234.50');
  assert.equal(m.formatMoney(5n, 'GBP'), '£0.05');
  assert.equal(m.formatMoney(-500n, 'GBP'), '-£5.00');
  assert.equal(m.formatMoney(99999999999n, 'USD'), 'US$999,999,999.99');
  assert.equal(m.formatMoney(1234567n, 'JPY'), 'JP¥1,234,567');
  assert.equal(m.formatMoney(1250n, 'KWD'), 'KWD\u00a01.250');
  assert.equal(m.csvAmount(123450n, 'GBP'), '1234.50');
  assert.equal(m.csvAmount(-7n, 'KWD'), '-0.007');
  assert.equal(m.csvAmount(1234567n, 'JPY'), '1234567');
  assert.throws(() => m.formatMoney(12, 'GBP'), /INVALID_MINOR/);
  assert.throws(() => m.formatMoney(1n, 'XYZ'), /INVALID_CURRENCY/);
  assert.equal(m.parseAmount('10.5', 'GBP').value, 1050n);
  assert.equal(m.defaultCurrencyFor(['en-US']), 'USD');
  assert.equal(m.defaultCurrencyFor(['fr-FR', 'en-GB']), 'GBP');
  assert.equal(m.defaultCurrencyFor(['de-DE']), 'GBP');
});

test('C-1: the currency list comes from the core, in its order, each with a unit and a name', async () => {
  const m = await load('adapters/money.js');
  const { currencyPrecision } = await load('core/money/index.mjs');
  const list = m.currencies();
  assert.deepEqual(list.map(c => c.code), Object.keys(currencyPrecision));
  for (const c of list) {
    assert.equal(c.precision, currencyPrecision[c.code]);
    assert.ok(c.unit && c.name && c.name !== c.code, c.code);
  }
  const data = require(path.join(paths.root, 'src/_data/currencies.js'))();
  assert.deepEqual(data.map(c => c.code), Object.keys(currencyPrecision));
  assert.equal(data[0].label, 'British pound (GBP)');
});

test('Batch 2 factory: built once from the approved namespaces; calls go through runCore', async () => {
  const { batch2 } = await load('adapters/batch2.js');
  const { runCore, CORE_VERSIONS } = await load('adapters/run-core.js');
  const b = batch2();
  assert.equal(batch2(), b);
  assert.ok(Object.isFrozen(b));
  assert.deepEqual(Object.keys(b).sort(), ['calculateAnnualisedBills', 'calculateGroceryBudget', 'convertPeriodAmount', 'generateBillOccurrences']);
  const r = runCore(b.convertPeriodAmount, [{ currency: 'USD', amount: '100', from: 'weekly', to: 'monthly' }], { version: CORE_VERSIONS.batch2 });
  assert.equal(r.ok, true);
  assert.equal(r.value.amount, 43333n);
});

test('identity: stable ids and zero-based creationIndex from the household core, never reused', async () => {
  const { createIdentity } = await load('ui/identity.js');
  const ids = createIdentity();
  assert.deepEqual(ids.next('member'), { id: 'member-1', creationIndex: 0 });
  assert.deepEqual(ids.next('member'), { id: 'member-2', creationIndex: 1 });
  assert.deepEqual(ids.next('task'), { id: 'task-1', creationIndex: 0 });
  const nextRoom = ids.allocator('room');
  assert.deepEqual(nextRoom(), { id: 'room-1', creationIndex: 0 });
  assert.deepEqual(nextRoom(), { id: 'room-2', creationIndex: 1 });
  assert.throws(() => ids.next('pet'), /INVALID_CHOICE/);
});

/* ---------- CSV (plan §11) ---------- */

const COLUMNS = [
  { key: 'member', label: 'Person', type: 'text' },
  { key: 'method', label: 'Method', type: 'enum', values: ['Equal', 'By income'] },
  { key: 'share', label: 'Share', type: 'decimal' },
  { key: 'count', label: 'Rooms', type: 'integer' },
  { key: 'date', label: 'Due', type: 'date' },
  { key: 'currency', label: 'Currency', type: 'currency', values: ['GBP', 'JPY', 'KWD'] }
];

test('CSV: byte-order mark (P1), header from labels, CRLF after every row, columns in spec order', async () => {
  const { toCsv, BOM } = await load('ui/csv.js');
  const out = toCsv(COLUMNS, [{ currency: 'GBP', member: 'Sam', share: '400.00', method: 'Equal', count: 1, date: '2026-01-31', extra: 'not exported' }]);
  assert.equal(BOM, '\ufeff');
  assert.ok(out.startsWith('\ufeffPerson,Method,Share,Rooms,Due,Currency\r\n'));
  assert.equal(out, '\ufeffPerson,Method,Share,Rooms,Due,Currency\r\nSam,Equal,400.00,1,2026-01-31,GBP\r\n');
  assert.ok(!out.includes('not exported'));
  assert.equal(Buffer.from(out, 'utf8').subarray(0, 3).toString('hex'), 'efbbbf');
});

test('CSV: every formula-leading character in text cells gets an apostrophe, including full-width forms', async () => {
  const { toCsv } = await load('ui/csv.js');
  const cols = [{ key: 't', label: 'Label', type: 'text' }];
  const cell = value => toCsv(cols, [{ t: value }]).split('\r\n')[1];
  for (const lead of ['=', '+', '-', '@', '\t', '\uff1d', '\uff0b', '\uff0d', '\uff20']) {
    assert.equal(cell(lead + 'SUM(A1:A9)'), "'" + lead + 'SUM(A1:A9)', JSON.stringify(lead));
  }
  assert.equal(cell('\rcmd'), '"\'\rcmd"');
  assert.equal(cell('=HYPERLINK("http://x","y")'), '"\'=HYPERLINK(""http://x"",""y"")"');
  assert.equal(cell('Rent = fair'), 'Rent = fair');
  assert.equal(cell('<b>Sam</b>'), '<b>Sam</b>');
  assert.equal(cell('Zoë 🏠 Ünal'), 'Zoë 🏠 Ünal');
  // Headers are guarded too.
  assert.equal(toCsv([{ key: 't', label: '=Label', type: 'text' }], []).slice(1), "'=Label\r\n");
});

test('CSV: RFC 4180 quoting for commas, quotes, CR and LF', async () => {
  const { toCsv } = await load('ui/csv.js');
  const cols = [{ key: 't', label: 'Label', type: 'text' }];
  assert.equal(toCsv(cols, [{ t: 'Flat 2, Rose St' }]).split('\r\n')[1], '"Flat 2, Rose St"');
  assert.equal(toCsv(cols, [{ t: 'The "big" room' }]).split('\r\n')[1], '"The ""big"" room"');
  assert.equal(toCsv(cols, [{ t: 'two\nlines' }]).slice(1), 'Label\r\n"two\nlines"\r\n');
});

test('CSV: numbers and dates are validated and written raw; enums and currencies come from fixed lists', async () => {
  const { toCsv } = await load('ui/csv.js');
  const m = await load('adapters/money.js');
  const row = over => ({ member: 'A', method: 'Equal', share: '1.00', count: 1, date: '2026-02-28', currency: 'GBP', ...over });
  const line = over => toCsv(COLUMNS, [row(over)]).split('\r\n')[1];
  assert.equal(line({ share: '-12.50' }), 'A,Equal,-12.50,1,2026-02-28,GBP');
  assert.equal(line({ share: m.csvAmount(1234567n, 'JPY'), currency: 'JPY' }), 'A,Equal,1234567,1,2026-02-28,JPY');
  assert.equal(line({ share: m.csvAmount(1250n, 'KWD'), currency: 'KWD' }), 'A,Equal,1.250,1,2026-02-28,KWD');
  assert.equal(line({ count: 12n }), 'A,Equal,1.00,12,2026-02-28,GBP');
  assert.equal(line({ share: null, date: '' }), 'A,Equal,,1,,GBP');
  for (const bad of [{ share: '1,234.50' }, { share: '=1+1' }, { share: '£5' }, { count: '1.5' }, { date: '31/01/2026' },
    { method: 'Custom' }, { currency: 'gbp' }, { currency: 'USD' }]) {
    assert.throws(() => line(bad), /csv: \w+ is not a valid/, JSON.stringify(bad));
  }
  assert.throws(() => toCsv([{ key: 'x', label: 'X', type: 'html' }], []), /unknown type/);
  assert.throws(() => toCsv([{ key: 'x', type: 'text' }], []), /needs a label/);
  assert.throws(() => toCsv([{ key: 'x', label: 'X', type: 'enum' }], [{ x: 'a' }]), /not a valid enum/);
});

test('CSV: filenames are generic slugs, checked before anything is built', async () => {
  const { downloadCsv } = await load('ui/csv.js');
  for (const name of ['Sam rent.csv', '../x.csv', 'rent-split.txt', 'rent_split.csv', 'Rent.csv', '-x.csv']) {
    assert.throws(() => downloadCsv(name, COLUMNS, []), /filename/, name);
  }
});

test('exports: the CSV writer and copy module use the safe primitives only', () => {
  const read = f => fs.readFileSync(path.join(paths.root, 'src/js/ui', f), 'utf8');
  const csv = read('csv.js');
  assert.match(csv, /URL\.revokeObjectURL\(url\)/);
  assert.match(csv, /new Blob\(\[text\], \{ type: 'text\/csv;charset=utf-8' \}\)/);
  const copy = read('copy.js');
  assert.match(copy, /clipboard\.writeText/);
  assert.doesNotMatch(copy, /clipboard\.read/);
  for (const f of ['csv.js', 'copy.js', 'identity.js']) {
    const imports = [...read(f).matchAll(/from\s+'([^']+)'/g)].map(m => m[1]);
    assert.ok(imports.every(s => s.startsWith('./') || s.startsWith('../')), f);
  }
});

test('v1.1 display helpers: exact BigInt percentages (half up) and hundredths without trailing zeros', async () => {
  const { formatShare, formatHundredths, hundredthsDigits } = await load('adapters/shares.js');
  assert.equal(formatShare(80000n, 120000n), '66.7%');
  assert.equal(formatShare(40000n, 120000n), '33.3%');
  assert.equal(formatShare(1n, 8n), '12.5%');
  assert.equal(formatShare(1n, 16n), '6.3%');       // 6.25 rounds half up
  assert.equal(formatShare(0n, 3n), '0.0%');
  assert.equal(formatShare(3n, 3n), '100.0%');
  assert.equal(formatShare(2n, 3n, { digits: 0 }), '67%');
  assert.equal(formatShare(61679n, 165000n, { plain: true }), '37.4');
  assert.throws(() => formatShare(1n, 0n), RangeError);
  assert.equal(formatHundredths(1450n), '14.5');
  assert.equal(formatHundredths(1200n), '12');
  assert.equal(formatHundredths(1234n), '12.34');
  assert.equal(formatHundredths(5n), '0.05');
  assert.equal(formatHundredths(123456700n), '1,234,567');
  // minDigits pads for a column, and never rounds away a digit.
  assert.equal(formatHundredths(1100n, 1), '11.0');
  assert.equal(formatHundredths(1450n, 2), '14.50');
  assert.equal(formatHundredths(1234n, 1), '12.34');
  assert.deepEqual([1200n, 1450n, 1234n, 5n].map(hundredthsDigits), [0, 1, 2, 2]);
});

test('R3: issuesFrom maps paths and passes the affected person or room to tool copy as issue.subject', async () => {
  const { issuesFrom } = await load('adapters/run-core.js');
  const result = { ok: false, version: 'financial-core/1', errors: [{ code: 'REQUIRED', path: 'members[1].income', message: 'Enter a value.' }] };
  const messages = { REQUIRED: [[/\.income$/, issue => `Enter ${issue.subject}'s income.`]] };
  const issues = issuesFrom(result, messages, { mapPath: p => p.replace('income', 'pay'), subjectFor: p => (/^members\[1\]/.test(p) ? 'Alex' : null) });
  // The path is mapped before copy is chosen: ".income" no longer matches ".pay", so the shared bank answers.
  assert.deepEqual(issues, [{ code: 'REQUIRED', path: 'members[1].pay', subject: 'Alex', message: 'Enter a value.' }]);
  const plain = issuesFrom(result, messages, { subjectFor: () => 'Alex' });
  assert.equal(plain[0].message, "Enter Alex's income.");
  assert.equal(plain[0].subject, 'Alex');
  assert.deepEqual(issuesFrom(result).map(i => i.path), ['members[1].income']);
});
