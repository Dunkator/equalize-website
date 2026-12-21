import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paymentCadences, roundMinorRatio } from '../../../src/js/core/batch2/calculations.mjs';
import { foundations } from './approved-cores.mjs';

function result(response) {
  assert.equal(response.ok, true, JSON.stringify(response.errors ?? []));
  return response.value;
}

function issue(response, code, path) {
  assert.equal(response.ok, false);
  assert.equal(response.errors[0].code, code);
  assert.equal(response.errors[0].path, path);
  assert.equal(Object.hasOwn(response, 'value'), false);
}

const bill = (amount, cadence = 'yearly') => ({ amount, cadence });
const category = (id, creationIndex, fields) => ({ id, creationIndex, label: id, ...fields });
const grocery = input => foundations.calculateGroceryBudget({ currency: 'GBP', budget: '100', ...input });
const januaryWeek = { startDate: '2027-01-01', endDate: '2027-01-07', asOfDate: '2027-01-05' };

test('G14: the 52-week estimate for a custom February keeps the calendar budget distinct', () => {
  const input = {
    budget: '280', actualSpent: '40',
    dateRange: { startDate: '2027-02-01', endDate: '2027-02-28', asOfDate: '2027-02-05' },
  };
  const custom = result(grocery({ ...input, period: 'custom' }));
  const monthly = result(grocery({ ...input, period: 'monthly' }));
  assert.equal(custom.monthly, 30333n);
  assert.equal(monthly.monthly, 28000n);
  for (const plan of [custom, monthly]) {
    assert.equal(plan.budget, 28000n);
    assert.equal(plan.balance, 24000n);
    assert.equal(plan.daily.amount, 1000n);
  }
});

test('F01: shared annual factors, mixed-frequency totals and frozen definitions', () => {
  assert.deepEqual(Object.values(paymentCadences).map(value => value.annualFactor), [52, 26, 12, 4, 1]);
  assert.throws(() => { paymentCadences.monthly.annualFactor = 1; }, TypeError);
  const value = result(foundations.calculateAnnualisedBills({
    currency: 'GBP', bills: [bill('40', 'weekly'), bill('100', 'monthly'), bill('120')],
  }));
  assert.deepEqual([value.weekly, value.monthly, value.annualised], [6538n, 28333n, 340000n]);
  assert.deepEqual(value.bills.map(row => [row.label, row.amount]), [['Bill 1', 4000n], ['Bill 2', 10000n], ['Bill 3', 12000n]]);
});

test('F02: annualised bill totals round after aggregation in all currency precisions', () => {
  const sterling = result(foundations.calculateAnnualisedBills({ currency: 'GBP', bills: Array(6).fill(bill('0.01')) }));
  assert.deepEqual([sterling.weekly, sterling.monthly, sterling.annualised], [0n, 1n, 6n]);
  for (const [currency, amount] of [['JPY', '6'], ['KWD', '0.006']]) {
    const value = result(foundations.calculateAnnualisedBills({ currency, bills: [bill(amount)] }));
    assert.equal(value.monthly, 1n);
  }
  assert.equal(result(roundMinorRatio(1n, 2n)), 1n);
  assert.equal(result(roundMinorRatio(1n, 3n)), 0n);
  issue(roundMinorRatio(1n, 0n), 'INVALID_DIVISOR', 'divisor');
});

test('F03: conversion uses the source factor and validates fully before returning', () => {
  const value = result(foundations.calculateAnnualisedBills({ currency: 'GBP', bills: [bill('10', 'biweekly'), bill('25', 'quarterly')] }));
  assert.deepEqual([value.weekly, value.monthly, value.annualised], [692n, 3000n, 36000n]);
  assert.equal(result(foundations.convertPeriodAmount({ currency: 'USD', amount: '100', from: 'weekly', to: 'monthly' })).amount, 43333n);
  assert.equal(result(foundations.convertPeriodAmount({ currency: 'JPY', amount: '1', from: 'monthly', to: 'monthly' })).amount, 1n);
  issue(foundations.convertPeriodAmount({ currency: 'GBP', amount: '100', from: 'bimonthly', to: 'monthly' }), 'INVALID_CADENCE', 'from');
  issue(foundations.calculateAnnualisedBills({ currency: 'GBP', bills: [bill('1'), bill('1.234')] }), 'EXCESS_PRECISION', 'bills[1].amount');
  issue(foundations.calculateAnnualisedBills({ currency: 'GBP', bills: [bill('0')] }), 'NOT_POSITIVE', 'bills[0].amount');
  issue(foundations.calculateAnnualisedBills({ currency: 'GBP', bills: Array(101).fill(bill('1')) }), 'ITEM_LIMIT', 'bills');
  const sparse = [bill('1'), , bill('2')];
  issue(foundations.calculateAnnualisedBills({ currency: 'GBP', bills: sparse }), 'INVALID_RECORD', 'bills[1]');
});

test('G01: a budget-only journey and a fixed allocation reconcile exactly', () => {
  const bare = result(grocery({ budget: '120' }));
  assert.equal(bare.weekly, 2769n);
  assert.equal(bare.unallocated, 12000n);
  assert.equal(bare.perPerson, null);
  assert.equal(bare.actualSpent, null);
  assert.deepEqual(bare.utilisation, { basis: 'allocated', basisPoints: 0n });

  const fixed = result(grocery({ period: 'weekly', householdSize: 4, categories: [
    category('produce', 2, { amount: '30' }), category('pantry', 1, { amount: '25' }),
  ] }));
  assert.deepEqual([fixed.allocated, fixed.unallocated, fixed.monthly, fixed.perPerson], [5500n, 4500n, 43333n, 2500n]);
  assert.deepEqual(fixed.utilisation, { basis: 'allocated', basisPoints: 5500n });
});

test('G02: basis-point remainder and allocation ties reconcile by creation order', () => {
  const a = category('unallocated', 1, { percent: '50' });
  const b = category('frozen', 2, { percent: '25' });
  const split = result(grocery({ budget: '0.03', mode: 'percentage', categories: [b, a] }));
  assert.deepEqual(split.categories.map(row => [row.id, row.amount, row.percentBasisPoints]), [['frozen', 1n, 2500n], ['unallocated', 1n, 5000n]]);
  assert.equal(split.unallocated, 1n);
  assert.equal(result(grocery({ budget: '0.01', mode: 'percentage', categories: [a] })).unallocated, 0n);

  const equalCategories = [category('later', 8, { percent: '50' }), category('earlier', 2, { percent: '50' })];
  for (const categories of [equalCategories, [...equalCategories].reverse()]) {
    const value = result(grocery({ currency: 'JPY', budget: '1', mode: 'percentage', categories }));
    assert.equal(value.categories.find(row => row.id === 'earlier').amount, 1n);
    assert.equal(value.unallocated, 0n);
  }
  const remainder = result(grocery({ budget: '1.001', currency: 'KWD', mode: 'percentage', categories: [] }));
  assert.equal(remainder.unallocated, 1001n);
});

test('G03: incomplete, duplicate, excessive and invalid grocery inputs fail with field paths', () => {
  const a = category('produce', 0, { amount: '25', percent: '50.01' });
  const b = category('pantry', 1, { amount: '20', percent: '50' });
  issue(grocery({ budget: '40', categories: [a, b] }), 'OVER_ALLOCATED', 'categories');
  issue(grocery({ mode: 'percentage', categories: [a, b] }), 'OVER_ALLOCATED_PERCENT', 'categories');
  issue(grocery({ mode: 'percentage', categories: [{ ...a, percent: '10.001' }] }), 'INVALID_PERCENT', 'categories[0].percent');
  issue(grocery({ mode: 'percentage', categories: [{ ...a, percent: '101' }] }), 'INVALID_PERCENT', 'categories[0].percent');
  issue(grocery({ categories: [a, { ...b, label: ' Produce ' }] }), 'DUPLICATE_LABEL', 'categories[1].label');
  issue(grocery({ categories: [{ ...a, amount: ' ' }] }), 'REQUIRED', 'categories[0].amount');
  issue(grocery({ categories: Array(13).fill(a) }), 'ITEM_LIMIT', 'categories');
  issue(grocery({ householdSize: 0 }), 'INVALID_INTEGER', 'householdSize');
  issue(grocery({ currency: 'JPY', budget: '10.50' }), 'EXCESS_PRECISION', 'budget');
  issue(grocery({ actualSpent: '-1' }), 'INVALID_DECIMAL', 'actualSpent');
  issue(grocery({ budget: '0' }), 'NOT_POSITIVE', 'budget');
  assert.equal(result(grocery({ categories: [{ ...a, amount: '0' }] })).allocated, 0n);
});

test('G04: actuals compare with the entire budget, including unallocated budget', () => {
  const input = { budget: '70', period: 'weekly', dateRange: januaryWeek, categories: [category('produce', 0, { amount: '15' })] };
  const inBudget = result(grocery({ ...input, actualSpent: '40' }));
  assert.deepEqual([inBudget.actualSpent, inBudget.balance, inBudget.overage], [4000n, 3000n, 0n]);
  assert.deepEqual(inBudget.daily, { ...januaryWeek, remainingDays: 3, amount: 1000n });
  assert.deepEqual(inBudget.utilisation, { basis: 'actual', basisPoints: 5714n });
  const over = result(grocery({ ...input, actualSpent: '80' }));
  assert.deepEqual([over.balance, over.overage, over.daily.amount], [-1000n, 1000n, 0n]);
  assert.deepEqual(over.utilisation, { basis: 'actual', basisPoints: 11429n });
});

test('G05: standard daily estimates require explicit actual spend and distinguish zero, expired and future', () => {
  const input = { budget: '70', period: 'weekly', dateRange: januaryWeek };
  issue(grocery(input), 'REQUIRED', 'actualSpent');
  issue(grocery({ ...input, actualSpent: '', dateRange: januaryWeek }), 'REQUIRED', 'actualSpent');
  issue(grocery({ ...input, actualSpent: '0', dateRange: { ...januaryWeek, endDate: '2027-01-06' } }), 'PERIOD_LENGTH', 'dateRange.endDate');
  const future = result(grocery({ ...input, actualSpent: '0', dateRange: { ...januaryWeek, asOfDate: '2026-12-31' } }));
  assert.equal(future.actualSpent, 0n);
  assert.deepEqual(future.utilisation, { basis: 'actual', basisPoints: 0n });
  assert.deepEqual([future.daily.remainingDays, future.daily.amount], [7, 1000n]);
  const expired = result(grocery({ ...input, actualSpent: '30', dateRange: { ...januaryWeek, asOfDate: '2027-01-08' } }));
  assert.deepEqual([expired.daily.remainingDays, expired.daily.amount, expired.balance], [0, null, 4000n]);
  const leap = result(grocery({ actualSpent: '0', budget: '29', dateRange: {
    startDate: '2028-02-01', endDate: '2028-02-29', asOfDate: '2028-02-01',
  } }));
  assert.deepEqual([leap.daily.remainingDays, leap.daily.amount], [29, 100n]);
});

test('F04: annualised bill identity and fallback label survive row removal', () => {
  const rent = { ...bill('800', 'monthly'), id: 'rent', creationIndex: 0 };
  const water = { ...bill('10'), id: 'water', creationIndex: 1 };
  const calculate = bills => foundations.calculateAnnualisedBills({ currency: 'GBP', bills });
  const before = result(calculate([rent, water])).bills[1];
  assert.equal(before.label, 'Bill 2');
  assert.equal(before.id, 'water');
  assert.deepEqual(result(calculate([water])).bills[0], before);
  issue(calculate([water, water]), 'DUPLICATE_ID', 'bills[1].id');
  issue(calculate([water, bill('10')]), 'INVALID_ID', 'bills[1].id');
  issue(calculate([{ ...water, currency: 'USD' }]), 'CURRENCY_MISMATCH', 'bills[0].currency');
  issue(grocery({ categories: [category('food', 0, { amount: '10', currency: 'USD' })] }),
    'CURRENCY_MISMATCH', 'categories[0].currency');
});

const custom = (startDate, endDate, asOfDate, fields = {}) => grocery({
  period: 'custom', dateRange: { startDate, endDate, asOfDate }, ...fields,
});

test('G07: one inclusive day, with or without an actual total', () => {
  const day = '2028-02-29';
  const plan = result(custom(day, day));
  assert.deepEqual(plan.dateRange, { startDate: day, endDate: day, days: 1 });
  assert.equal(plan.actualSpent, null);
  assert.equal(plan.daily, null);
  const current = result(custom(day, day, day, { actualSpent: '18.25' }));
  assert.deepEqual([current.daily.remainingDays, current.daily.amount, current.balance], [1, 8175n, 8175n]);
});

test('G08: a short period across months rounds equivalents from the whole budget', () => {
  const value = result(custom('2027-04-29', '2027-05-01', '2027-04-30', { budget: '10', actualSpent: '1.01' }));
  assert.equal(value.dateRange.days, 3);
  assert.deepEqual([value.weekly, value.monthly], [2333n, 10111n]);
  assert.deepEqual([value.balance, value.daily.remainingDays, value.daily.amount], [899n, 2, 450n]);
  assert.equal(value.balance + value.actualSpent, value.budget);
});

test('G09: payday through the day before the next payday crosses years and includes leap days', () => {
  const current = result(custom('2027-12-22', '2028-01-25', '2028-01-01', { budget: '350', actualSpent: '100' }));
  assert.deepEqual([current.dateRange.days, current.daily.remainingDays, current.daily.amount], [35, 25, 1000n]);
  for (const [year, length] of [[2000, 29], [2027, 28], [2028, 29], [2100, 28]]) {
    const plan = result(custom(year + '-02-25', year + '-03-24'));
    assert.equal(plan.dateRange.days, length);
  }
  assert.equal(result(custom('2027-07-01', '2029-06-30')).dateRange.days, 731);
});

test('G10: before, within and after a period, overage and unallocated money remain independent', () => {
  const calculate = (asOf, actualSpent) => result(custom('2028-02-28', '2028-03-01', asOf, {
    budget: '10', actualSpent, mode: 'percentage',
    categories: [category('fruit', 0, { percent: '33.33' }), category('bread', 1, { percent: '33.33' })],
  }));
  const future = calculate('2028-01-31', '0');
  assert.deepEqual([future.daily.remainingDays, future.daily.amount], [3, 333n]);
  assert.equal(future.allocated + future.unallocated, future.budget);
  assert.equal(future.categories[0].amount + future.categories[1].amount, future.allocated);
  const spent = calculate('2028-02-29', '10');
  assert.deepEqual([spent.daily.remainingDays, spent.daily.amount], [2, 0n]);
  const over = calculate('2028-03-01', '10.01');
  assert.deepEqual([over.daily.remainingDays, over.daily.amount, over.balance, over.overage], [1, 0n, -1n, 1n]);
  const expired = calculate('2028-03-02', '10.01');
  assert.deepEqual([expired.daily.remainingDays, expired.daily.amount, expired.balance], [0, null, -1n]);
  assert.equal(calculate('2028-03-02', '2').balance, 800n);
});

test('G11: invalid, missing and reversed dates fail at the affected field', () => {
  issue(grocery({ period: 'custom' }), 'REQUIRED', 'dateRange');
  issue(custom('2027-02-29', '2027-03-01'), 'INVALID_DATE', 'dateRange.startDate');
  issue(custom('2027-03-01', '2027-02-28'), 'REVERSED_DATES', 'dateRange.endDate');
  issue(custom('2027-03-01', undefined), 'INVALID_DATE', 'dateRange.endDate');
  issue(custom('2027-03-01', '2027-3-2'), 'INVALID_DATE', 'dateRange.endDate');
  issue(custom('2027-03-01', '2027-03-02', undefined, { actualSpent: '0' }), 'INVALID_DATE', 'dateRange.asOfDate');
  issue(custom('2027-03-01', '2027-03-02', '2027-04-31'), 'INVALID_DATE', 'dateRange.asOfDate');
  issue(custom('1999-12-31', '2000-01-01'), 'INVALID_DATE', 'dateRange.startDate');
  issue(custom('2100-12-31', '2101-01-01'), 'INVALID_DATE', 'dateRange.endDate');
});

test('G12: user-chosen weekly and fortnightly starts derive validated ends, preserving full months', () => {
  for (const [period, days, endDate] of [['weekly', 7, '2028-03-02'], ['biweekly', 14, '2028-03-09']]) {
    const dateRange = { startDate: '2028-02-25', asOfDate: '2028-02-25' };
    const standard = result(grocery({ period, dateRange, actualSpent: '0' }));
    const equivalent = result(custom(dateRange.startDate, endDate, dateRange.asOfDate, { actualSpent: '0' }));
    assert.equal(standard.dateRange.days, days);
    assert.equal(standard.daily.endDate, endDate);
    assert.equal(standard.weekly, equivalent.weekly);
    assert.equal(standard.monthly, equivalent.monthly);
  }
  issue(grocery({ period: 'weekly', actualSpent: '0', dateRange: { startDate: '2100-12-30', asOfDate: '2100-12-30' } }),
    'INVALID_DATE', 'dateRange.endDate');
  issue(grocery({ actualSpent: '0', dateRange: { startDate: '2027-01-02', endDate: '2027-01-31', asOfDate: '2027-01-12' } }),
    'PERIOD_LENGTH', 'dateRange.endDate');
});

test('G13: deterministic custom ranges support the currency limit and fractional minor-unit averages', () => {
  for (const [currency, budget, weekly, daily] of [['JPY', '1', 4n, 1n], ['KWD', '0.001', 4n, 1n],
    ['KWD', '999999999', 3499999996500n, 499999999500n]]) {
    const input = { currency, budget, actualSpent: '0' };
    const run = () => result(custom('2027-12-31', '2028-01-01', '2027-12-31', input));
    const value = run();
    assert.deepEqual(value, run());
    assert.deepEqual([value.weekly, value.daily.amount], [weekly, daily]);
  }
});

test('grocery daily estimates round once and exact fourteen-day periods can cross year boundaries', () => {
  const input = {
    period: 'biweekly', budget: '0.01', actualSpent: '0',
    dateRange: { startDate: '2026-12-20', endDate: '2027-01-02', asOfDate: '2027-01-01' },
  };
  const value = result(grocery(input));
  assert.deepEqual([value.daily.remainingDays, value.daily.amount, value.balance], [2, 1n, 1n]);
  issue(grocery({ ...input, dateRange: { ...input.dateRange, asOfDate: '2027-02-29' } }), 'INVALID_DATE', 'dateRange.asOfDate');
});
