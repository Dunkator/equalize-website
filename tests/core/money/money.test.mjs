import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VERSION, currencyPrecision, defaultCurrency, parseMoney, formatMoney, allocateEqual, allocateWeighted,
} from '../../../src/js/core/money/index.mjs';

const people = ['Z', 'M', 'A'].map((id, i) => ({ id, creationIndex: i * 3 }));
const amounts = result => success(result).map(row => row.amount);
function success(result) {
  assert.equal(result.ok, true, result.errors?.[0].message);
  assert.equal(result.version, 'financial-core/1');
  assert.deepEqual(result.warnings, []);
  return result.value;
}

function invalid(result, code) {
  assert.equal(result.version, VERSION);
  assert.equal(result.ok, false);
  assert.equal('value' in result, false);
  const [error] = result.errors;
  assert.ok(error.code && error.path && error.message);
  if (code) assert.equal(error.code, code);
}

for (const [fixture, currency, raw, expected] of [
  ['F1', 'GBP', '10', ['3.34', '3.33', '3.33']],
  ['F2', 'JPY', '1000', ['334', '333', '333']],
  ['F3', 'KWD', '1.000', ['0.334', '0.333', '0.333']],
]) {
  test(`${fixture}: split ${currency} ${raw} equally in minor units`, () => {
    const total = success(parseMoney(raw, currency));
    const shares = amounts(allocateEqual(total, people));
    assert.deepEqual(shares.map(n => success(formatMoney(n, currency))), expected);
    assert.equal(shares.reduce((a, b) => a + b), total);
  });
}

test('F4: require exact decimal strings and correctly grouped thousands', () => {
  assert.equal(success(parseMoney('1,234.50', 'GBP')), 123450n);
  assert.equal(success(parseMoney(' 1234.5 ', 'GBP')), 123450n);
  assert.equal(success(parseMoney('0000.00', 'GBP')), 0n);
  for (const raw of ['1.234,50', '1e3', '12.345', '12.340', '0x1', '1,2,345', '1234,567',
    '1,23', ',123', '123,', '1 000', '12,345.6,7', '1.', '.5', '-1', '+1', '£2', 'NaN',
    'Infinity', '', '  ', null, true, undefined, 1250, 1n, Infinity, NaN, [], {}]) {
    invalid(parseMoney(raw, 'GBP'));
  }
  invalid(parseMoney(' ', 'GBP'), 'REQUIRED');
  invalid(parseMoney('0.0', 'JPY'), 'EXCESS_PRECISION');
  invalid(parseMoney('1.0000', 'KWD'), 'EXCESS_PRECISION');
});

test('Explicit precision, locale defaults and no implicit currency fallback', () => {
  assert.deepEqual(currencyPrecision, {
    GBP: 2, USD: 2, EUR: 2, CAD: 2, AUD: 2, NZD: 2, INR: 2, SGD: 2, ZAR: 2, JPY: 0, KWD: 3,
  });
  assert.ok(Object.isFrozen(currencyPrecision));
  assert.equal(success(defaultCurrency('en-GB')), 'GBP');
  assert.equal(success(defaultCurrency('en-US')), 'USD');
  assert.equal(success(defaultCurrency('en-CA')), null);
  invalid(defaultCurrency(null));
  for (const code of ['usd', 'constructor', '__proto__', 'XYZ', undefined, ['GBP']]) {
    invalid(parseMoney('1', code), 'INVALID_CURRENCY');
    invalid(formatMoney(1n, code), 'INVALID_CURRENCY');
  }
  invalid(formatMoney(100, 'GBP'), 'INVALID_MINOR');
});

test('F15: exact cap, round trips and signed output for every currency', () => {
  for (const [code, digits] of Object.entries(currencyPrecision)) {
    const scale = 10n ** BigInt(digits);
    const limit = 999999999n * scale;
    assert.equal(success(parseMoney('999,999,999', code)), limit);
    invalid(parseMoney('1,000,000,000', code), 'AMOUNT_LIMIT');
    invalid(parseMoney(success(formatMoney(limit + 1n, code)), code), 'AMOUNT_LIMIT');
    for (const amount of [0n, 1n, scale, scale * 12345n, limit - 1n, limit]) {
      const raw = success(formatMoney(amount, code));
      assert.equal(success(parseMoney(raw, code)), amount);
      assert.equal(success(formatMoney(-amount, code)), amount ? '-' + raw : raw);
    }
  }
  assert.equal(success(formatMoney(-1n, 'KWD')), '-0.001');
  assert.equal(success(formatMoney(100000000000000000001n, 'GBP')), '1000000000000000000.01');
});

test('F6: names, display order and lexical ID order never determine remainders', () => {
  const renamed = people.toReversed().map(row => ({ ...row, name: 'Name ' + row.id, weight: 2n }));
  const expected = [{ id: 'Z', amount: 1n }, { id: 'M', amount: 1n }, { id: 'A', amount: 0n }];
  assert.deepEqual(success(allocateEqual(2n, people)), expected);
  assert.deepEqual(success(allocateWeighted(2n, renamed)), expected);
  assert.deepEqual(amounts(allocateWeighted(1n, renamed.map((r, i) => ({ ...r, weight: BigInt(3 - i) })))),
    [0n, 0n, 1n]);
});

test('Reject invalid totals, weights, lists and ambiguous identities without partial shares', () => {
  const one = people[0];
  for (const total of [-1n, 0, 1.5, NaN, '10', undefined]) invalid(allocateEqual(total, people));
  for (const rows of [[], null, [null], Array(3), [one, one], [{ ...one, id: ' ' }],
    [{ ...one, creationIndex: -1 }], [one, { ...one, id: 'other' }]]) invalid(allocateEqual(1n, rows));
  for (const weight of [undefined, -1n, 0n, 1, '2', NaN]) invalid(allocateWeighted(0n, [{ ...one, weight }]));
  assert.deepEqual(amounts(allocateEqual(0n, people)), [0n, 0n, 0n]);
});

test('Weighted shares meet quota, conserve totals, and award bonuses only in remainder order', () => {
  // All nonzero triples of weights in 0..5. Check quota inequalities and pairwise
  // priority without calling an independent implementation of the algorithm.
  for (let k = 1; k < 216; k++) {
    const rows = people.map((row, i) => ({ ...row, weight: (BigInt(k) / 6n ** BigInt(i)) % 6n }));
    const divisor = rows.reduce((acc, row) => acc + row.weight, 0n);
    for (const total of [0n, 1n, 2n, 3n, 7n, 11n, 51n, 999999999000n, 10n ** 50n + 1n]) {
      const shares = amounts(allocateWeighted(total, rows));
      assert.equal(shares.reduce((a, b) => a + b), total);
      const errors = rows.map(({ weight }, i) => shares[i] * divisor - total * weight);
      errors.forEach((error, i) => {
        assert.ok(-divisor < error && error < divisor);
        assert.ok(shares[i] >= 0n);
        if (!rows[i].weight) assert.equal(shares[i], 0n);
        if (error <= 0n) return;
        errors.forEach((other, j) => {
          if (other < 0n) assert.ok(error - other < divisor || (error - other === divisor && i < j));
        });
      });
      assert.deepEqual(amounts(allocateWeighted(total, rows.toReversed().map(row =>
        ({ ...row, weight: row.weight * 10n ** 25n })))), shares);
    }
  }
});
