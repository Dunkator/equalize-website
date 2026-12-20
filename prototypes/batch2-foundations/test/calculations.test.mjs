import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paymentCadences, roundMinorRatio } from '../src/index.mjs';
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

test('G05: date ranges require explicit actual spend and distinguish zero, expired and future', () => {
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

test('grocery daily estimates round once and exact fourteen-day periods can cross year boundaries', () => {
  const input = {
    period: 'biweekly', budget: '0.01', actualSpent: '0',
    dateRange: { startDate: '2026-12-20', endDate: '2027-01-02', asOfDate: '2027-01-01' },
  };
  const value = result(grocery(input));
  assert.deepEqual([value.daily.remainingDays, value.daily.amount, value.balance], [2, 1n, 1n]);
  issue(grocery({ ...input, dateRange: { ...input.dateRange, asOfDate: '2027-02-29' } }), 'INVALID_DATE', 'dateRange.asOfDate');
});
