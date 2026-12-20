import assert from 'node:assert/strict';
import test from 'node:test';
import { foundations } from './approved-cores.mjs';

const { generateBillOccurrences } = foundations;

function bill(overrides = {}) {
  return {
    id: 'Internet',
    creationIndex: 0,
    label: 'Internet',
    amount: '10',
    cadence: 'monthly',
    firstDueDate: '2027-01-01',
    ...overrides,
  };
}

function schedule(month, bills, currency = 'GBP') {
  return generateBillOccurrences({ month, bills, currency });
}

function value(result) {
  assert.equal(result.ok, true, JSON.stringify(result.errors));
  return result.value;
}

function assertFailure(result, path) {
  assert.equal(result.ok, false);
  assert.equal(Object.hasOwn(result, 'value'), false);
  assert.ok(result.errors[0].code);
  assert.ok(result.errors[0].path.startsWith(path), result.errors[0].path);
}

test('B01: weekly and two-weekly rows contribute only their selected-month occurrences', () => {
  const result = value(schedule('2027-01', [
    bill({ id: 'Weekly', creationIndex: 4, cadence: 'weekly', amount: '18' }),
    bill({ id: 'Biweekly', creationIndex: 2, cadence: 'biweekly' }),
  ]));

  assert.equal(result.month, '2027-01');
  assert.equal(result.currency, 'GBP');
  assert.equal(result.total, 12000n);
  assert.deepEqual(result.occurrences.map(({ id }) => id), [
    'Biweekly@2027-01-01', 'Weekly@2027-01-01', 'Weekly@2027-01-08',
    'Biweekly@2027-01-15', 'Weekly@2027-01-15', 'Weekly@2027-01-22',
    'Biweekly@2027-01-29', 'Weekly@2027-01-29',
  ]);
  assert.ok(result.occurrences.every(({ clamped }) => !clamped));
});

test('B02: a recurring month-end payment retains its original day after a short month', () => {
  const bills = [bill({ firstDueDate: '2027-01-31' })];
  const february = value(schedule('2027-02', bills));
  const march = value(schedule('2027-03', bills));

  const [adjusted] = february.occurrences;
  assert.equal(adjusted.date, '2027-02-28');
  assert.equal(adjusted.clamped, true);
  const [originalDay] = march.occurrences;
  assert.equal(originalDay.date, '2027-03-31');
  assert.equal(originalDay.clamped, false);

  const leapBills = [bill({ firstDueDate: '2028-01-31' })];
  assert.equal(value(schedule('2028-02', leapBills)).occurrences[0].date, '2028-02-29');
  assert.equal(value(schedule('2028-03', leapBills)).occurrences[0].date, '2028-03-31');
});

test('B02: yearly leap-day payments recover the original day and follow Gregorian century rules', () => {
  const bills = [bill({ cadence: 'yearly', firstDueDate: '2024-02-29' })];
  const cases = [
    ['2027-02', '2027-02-28', true],
    ['2028-02', '2028-02-29', false],
    ['2100-02', '2100-02-28', true],
  ];
  for (const [month, date, clamped] of cases) {
    const [occurrence] = value(schedule(month, bills)).occurrences;
    assert.equal(occurrence.date, date);
    assert.equal(occurrence.clamped, clamped);
  }
  const beforeAnchor = value(schedule('2023-02', bills));
  assert.deepEqual(beforeAnchor.occurrences, []);
  assert.equal(beforeAnchor.total, 0n);
});

test('B03: quarterly payments are anchored to their first month and original day', () => {
  const bills = [bill({ firstDueDate: '2026-11-30', cadence: 'quarterly' })];
  const february = value(schedule('2027-02', bills));
  const march = value(schedule('2027-03', bills));
  const may = value(schedule('2027-05', bills));

  assert.equal(february.occurrences[0].date, '2027-02-28');
  assert.equal(february.occurrences[0].clamped, true);
  assert.equal(march.occurrences.length, 0);
  assert.equal(march.total, 0n);
  assert.equal(may.occurrences[0].date, '2027-05-30');
  assert.equal(may.occurrences[0].clamped, false);
});

test('B04: same-day same-label rows keep distinct identities and stable creation order', () => {
  const a = bill({ id: 'A', amount: '12.75', creationIndex: 2 });
  const b = bill({ id: 'B', amount: '5.15', creationIndex: 1 });
  const prior = value(schedule('2027-01', [a, b]));
  const reordered = value(schedule('2027-01', [b, a]));

  assert.deepEqual(prior, reordered);
  assert.deepEqual(prior.occurrences.map(({ id, billId, label, amount }) => ({
    id, billId, label, amount,
  })), [
    { id: 'B@2027-01-01', billId: 'B', label: 'Internet', amount: 515n },
    { id: 'A@2027-01-01', billId: 'A', label: 'Internet', amount: 1275n },
  ]);
  assert.equal(prior.total, 1790n);
});

test('B03: a valid no-payment month succeeds and a mid-month anchor does not generate prior instances', () => {
  const bills = [bill({ cadence: 'weekly', firstDueDate: '2027-01-15' })];
  const empty = value(schedule('2026-12', bills));
  assert.deepEqual(empty.occurrences, []);
  assert.equal(empty.total, 0n);
  assert.deepEqual(value(schedule('2027-01', bills)).occurrences.map(({ date }) => date), [
    '2027-01-15', '2027-01-22', '2027-01-29',
  ]);
});

test('B03: supported year boundaries work and malformed months or due dates fail', () => {
  assert.equal(value(schedule('2000-01', [
    bill({ firstDueDate: '2000-01-01' }),
  ])).occurrences[0].date, '2000-01-01');
  assert.equal(value(schedule('2100-12', [
    bill({ firstDueDate: '2100-12-31', cadence: 'weekly' }),
  ])).occurrences[0].date, '2100-12-31');

  for (const month of ['1999-12', '2101-01', '2027-13', '2027-2']) {
    assertFailure(schedule(month, [bill()]), 'month');
  }
  for (const firstDueDate of ['1999-12-31', '2101-01-01', '2027-02-29', '2027-2-01']) {
    assertFailure(schedule('2027-02', [bill({ firstDueDate })]), 'bills[0].firstDueDate');
  }
});

test('a two-week cadence remains anchored across a century of leap days', () => {
  const result = value(schedule('2100-01', [
    bill({ firstDueDate: '2000-01-01', cadence: 'biweekly' }),
  ]));
  assert.deepEqual(result.occurrences.map(({ date }) => date), [
    '2100-01-02', '2100-01-16', '2100-01-30',
  ]);
});

test('B04: invalid bill state yields a targeted issue and no partial schedule', () => {
  const valid = bill();
  assertFailure(schedule('2027-01', []), 'bills');
  assertFailure(schedule('2027-01', [valid, bill({ id: 'B', creationIndex: 1, amount: '0' })]), 'bills[1].amount');
  assertFailure(schedule('2027-01', [valid, bill({ id: 'B', creationIndex: 1, firstDueDate: '' })]), 'bills[1].firstDueDate');
  assertFailure(schedule('2027-01', [valid, bill({ id: 'B', creationIndex: 1, cadence: 'daily' })]), 'bills[1].cadence');
  assertFailure(schedule('2027-01', [valid, bill({ creationIndex: 1 })]), 'bills');
  assertFailure(schedule('2027-01', [valid, bill({ id: 'B' })]), 'bills');
  assertFailure(schedule('2027-01', [valid], 'XXX'), 'currency');
});

test('selected-month totals use currency minor units and reject excess precision', () => {
  assert.equal(value(schedule('2027-01', [bill({ amount: '3.001' })], 'KWD')).total, 3001n);
  assert.equal(value(schedule('2027-01', [bill({ amount: '3' })], 'JPY')).total, 3n);
  assertFailure(schedule('2027-01', [bill({ amount: '3.001' })], 'GBP'), 'bills[0].amount');
});

test('a calendar year can contain 53 weekly payments', () => {
  const bills = [bill({ cadence: 'weekly', amount: '1' })];
  let paymentCount = 0;
  let total = 0n;
  for (let number = 1; number <= 12; number++) {
    const month = '2027-' + String(number).padStart(2, '0');
    const result = value(schedule(month, bills));
    paymentCount += result.occurrences.length;
    total += result.total;
  }
  assert.equal(paymentCount, 53);
  assert.equal(total, 5300n);
});
