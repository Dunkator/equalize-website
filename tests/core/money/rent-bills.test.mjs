import test from 'node:test';
import assert from 'node:assert/strict';
import { splitRent, compareBills } from '../../../src/js/core/money/index.mjs';

function success(result) {
  assert.equal(result.ok, true, result.errors?.[0]?.message);
  return result.value;
}

function invalid(result) {
  assert.equal(result.ok, false);
  assert.equal('value' in result, false);
  assert.ok(result.errors[0].code);
  assert.ok(result.errors[0].path);
}

function members(...incomes) {
  return incomes.map((income, creationIndex) => {
    const id = 'ABC'[creationIndex];
    return { id, creationIndex, name: id, ...(income === undefined ? {} : { income }) };
  });
}

function room(creationIndex, weight, ...occupantIds) {
  return { id: 'r' + creationIndex, creationIndex, weight, occupantIds };
}

const baseRent = { currency: 'GBP', amount: '1200', members: members(undefined, undefined) };
const roomRent = { ...baseRent, method: 'room', rooms: [room(0, '10', 'A'), room(1, '20', 'B')] };

function rent(input, amounts) {
  const value = success(splitRent(input));
  assert.deepEqual(value.contributions.map(row => row.amount), amounts);
  assert.equal(value.total, amounts.reduce((sum, amount) => sum + amount, 0n));
  return value;
}

test('R1: equal rent and monthly period are defaults', () => {
  const result = rent(baseRent, [60000n, 60000n]);
  assert.equal(result.method, 'equal');
  assert.equal(result.period, 'monthly');
});

test('R2: income rent follows the 2000 to 1000 ratio', () => {
  rent({ ...baseRent, method: 'income', members: members('2000', '1000') }, [80000n, 40000n]);
});

test('R3: zero income receives no rent allocation', () => {
  rent({ ...baseRent, method: 'income', members: members('0', '3000') }, [0n, 120000n]);
});

test('R4: rooms of 10 and 20 with the default common pool', () => {
  const result = rent(roomRent, [50000n, 70000n]);
  assert.equal(result.commonPercent, 50);
  assert.deepEqual(result.contributions.map(row => row.common), [30000n, 30000n]);
  assert.deepEqual(result.contributions.map(row => row.private), [20000n, 40000n]);
});

test('R5: B and C split the private cost of one shared bedroom', () => {
  rent({
    ...roomRent, members: members(undefined, undefined, undefined),
    rooms: [room(0, '12', 'A'), room(1, '18', 'B', 'C')],
  }, [44000n, 38000n, 38000n]);
});

test('R6: custom weights 1 and 2 with all private or all common rent', () => {
  const input = { ...roomRent, roomUnit: 'custom', rooms: [room(0, '1', 'A'), room(1, '2', 'B')] };
  assert.equal(rent({ ...input, commonPercent: 0 }, [40000n, 80000n]).commonTotal, 0n);
  assert.equal(rent({ ...input, commonPercent: 100 }, [60000n, 60000n]).privateTotal, 0n);
});

test('R7: zero rent, all-zero incomes, zero room size and unassigned members fail', () => {
  invalid(splitRent({ ...baseRent, amount: '0' }));
  invalid(splitRent({ ...baseRent, method: 'income', members: members('0', '0') }));
  invalid(splitRent({ ...roomRent, rooms: [room(0, '0', 'A'), room(1, '2', 'B')] }));
  invalid(splitRent({ ...roomRent, rooms: [room(0, '1', 'A')] }));
});

test('Round the common pool half up before apportioning private rent and sharing a room', () => {
  // 5p at 50% gives 3p common, 2p private. Equal rooms get 1p each.
  // B was created before C and receives the odd private penny in their room.
  const result = rent({
    ...roomRent, amount: '0.05', members: members(undefined, undefined, undefined).reverse(),
    rooms: [room(1, '1.01', 'C', 'B'), room(0, '1.01', 'A')],
  }, [2n, 2n, 1n]);
  assert.equal(result.commonTotal, 3n);
  assert.equal(result.privateTotal, 2n);
  assert.deepEqual(result.contributions.map(row => row.memberId), ['A', 'B', 'C']);
  assert.deepEqual(result.contributions.map(row => row.private), [1n, 1n, 0n]);
});

test('Room inputs must be valid even when the common pool uses all the rent', () => {
  for (const rooms of [
    [room(0, '1', 'A', 'B'), room(1, '2')],
    [room(0, '1', 'A', 'C'), room(1, '2', 'B')],
    [room(0, '1', 'A', 'B'), room(1, '2', 'B')],
    [room(0, '1', 'A', 'A'), room(1, '2', 'B')],
    [room(0, '1.001', 'A'), room(1, '2', 'B')],
  ]) invalid(splitRent({ ...roomRent, rooms, commonPercent: 100 }));
  for (const commonPercent of [-1, 1.5, 101]) invalid(splitRent({ ...roomRent, commonPercent }));
});

const bill = { currency: 'GBP', members: members('3000', '2000'), bills: [{ amount: '1000' }] };
const combined = { ...bill, members: members('3000', undefined), incomeMode: 'combined', combinedIncome: '5000' };

function comparison(result) {
  return result.contributions.map(row => [row.memberId, row.equal, row.proportional, row.difference]);
}

const expected = [['A', 50000n, 60000n, 10000n], ['B', 50000n, 40000n, -10000n]];

test('I1: differences are signed proportional minus equal contributions', () => {
  const result = success(compareBills(bill));
  assert.equal(result.total, 100000n);
  assert.deepEqual(comparison(result), expected);
  assert.deepEqual(comparison(result.bills[0]), expected);
});

test('I2: combined mode derives B’s income and yields the same split as I1', () => {
  const result = success(compareBills(combined));
  assert.equal(result.proportions[1].memberId, 'B');
  assert.equal(result.proportions[1].numerator, 200000n);
  assert.equal(result.proportions[1].denominator, 500000n);
  assert.deepEqual(comparison(result), expected);
});

test('I3: known incomes cannot exceed the combined income', () => {
  invalid(compareBills({ ...combined, members: members('5001', undefined) }));
});

test('I4: zero income changes proportional contributions only', () => {
  const result = success(compareBills({ ...bill, members: members('0', '2000'), bills: [{ amount: '300' }] }));
  assert.deepEqual(comparison(result), [['A', 15000n, 0n, -15000n], ['B', 15000n, 30000n, 15000n]]);
});

test('I5: allocate two penny bills separately, even when A appears last', () => {
  const result = success(compareBills({
    ...bill, members: members('1', '1', '1').reverse(), bills: [{ amount: '0.01' }, { amount: '0.01' }],
  }));
  assert.equal(result.bills.length, 2);
  for (const row of result.bills) {
    assert.deepEqual(comparison(row), [['A', 1n, 1n, 0n], ['B', 0n, 0n, 0n], ['C', 0n, 0n, 0n]]);
  }
  assert.deepEqual(comparison(result), [['A', 2n, 2n, 0n], ['B', 0n, 0n, 0n], ['C', 0n, 0n, 0n]]);
});

test('I6: monthly and annual incomes in the same ratio give the same contributions', () => {
  for (const [incomePeriod, incomes] of [['monthly', ['2000', '1000']], ['annual', ['24000', '12000']]]) {
    const result = success(compareBills({ ...bill, members: members(...incomes), incomePeriod, bills: [{ amount: '900' }] }));
    assert.deepEqual(comparison(result), [['A', 45000n, 60000n, 15000n], ['B', 45000n, 30000n, -15000n]]);
  }
});

test('I7: combined-only, all-zero, missing income and no bills yield no completed result', () => {
  invalid(compareBills({ ...combined, members: members(undefined, undefined) }));
  invalid(compareBills({ ...bill, members: members('0', '0') }));
  invalid(compareBills({ ...bill, members: members('1', '') }));
  const empty = compareBills({ ...bill, bills: [] });
  invalid(empty);
  assert.equal(empty.errors[0].path, 'bills');
});

test('Combined mode derives a zero residual for the last created member after reordering', () => {
  const result = success(compareBills({
    ...combined, members: members('2500', '2500', '').reverse(), bills: [{ amount: '3' }],
  }));
  assert.deepEqual(comparison(result), [['A', 100n, 150n, 50n], ['B', 100n, 150n, 50n], ['C', 100n, 0n, -100n]]);
});

test('The extra KWD fils goes to B despite an almost indistinguishable income ratio', () => {
  // Total bill = total income + one fils. B’s remainder exceeds A’s by exactly one.
  const result = success(compareBills({
    currency: 'KWD', members: members('399999999.999', '400000000.000'), bills: [{ amount: '800000000.000' }],
  }));
  assert.deepEqual(comparison(result), [
    ['A', 400000000000n, 399999999999n, -1n],
    ['B', 400000000000n, 400000000001n, 1n],
  ]);
});

test('A later invalid bill blocks the entire comparison', () => {
  for (const amount of ['', '0', '-1', '1.234']) {
    const result = compareBills({ ...bill, bills: [...bill.bills, { amount }] });
    invalid(result);
    assert.equal(result.errors[0].path, 'bills[1].amount');
  }
});
