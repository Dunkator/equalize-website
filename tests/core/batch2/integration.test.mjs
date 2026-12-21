import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as household from '../../../src/js/core/household/index.mjs';
import * as financial from '../../../src/js/core/money/index.mjs';
import * as batch2 from '../../../src/js/core/batch2/index.mjs';
import { foundations } from './approved-cores.mjs';

function requireOperations(api, names) {
  for (const name of names) assert.equal(typeof api[name], 'function', name);
}

test('the three public entries provide the approved v1 contracts', () => {
  assert.equal(household.VERSION, 'household-core/1');
  assert.equal(financial.VERSION, 'financial-core/1');
  assert.equal(batch2.VERSION, 'batch2-foundations/1');

  requireOperations(household, [
    'getCatalogue', 'getSupplementarySuggestions', 'getPreset', 'createCleaningTemplate',
    'createChoreStarterTasks', 'createIdentityState', 'allocateIdentity', 'validateTasks',
    'validateMembers', 'groupTasks', 'createChecklist', 'applyChecklistPreset',
    'setChecklistCompletion', 'resetChecklistCompletion', 'regroupChecklist',
    'updateChecklist', 'getChecklistPrintModel', 'parseDate', 'isLeapYear', 'daysInMonth',
    'addDays', 'weekday', 'startOfWeek', 'datesInMonth', 'generateCleaningSchedule',
    'generateChoreChart', 'calculateWorkload',
  ]);
  requireOperations(financial, [
    'defaultCurrency', 'parseMoney', 'formatMoney', 'allocateEqual', 'allocateWeighted',
    'splitRent', 'compareBills', 'settleExpenses',
  ]);
  requireOperations(batch2, ['roundMinorRatio', 'createBatch2Foundations']);
  requireOperations(foundations, [
    'convertPeriodAmount', 'calculateAnnualisedBills', 'generateBillOccurrences', 'calculateGroceryBudget',
  ]);
  for (const data of [
    financial.currencyPrecision, batch2.paymentCadences, batch2.shoppingCatalogue,
    batch2.mentalLoadCatalogue, batch2.apartmentCatalogue,
  ]) {
    assert.ok(data && typeof data === 'object' && Object.isFrozen(data));
  }
});

test('Batch 2 rejects either incompatible core before running a calculation', () => {
  const incompatible = { VERSION: 'unsupported' };
  assert.throws(() => batch2.createBatch2Foundations({ financial: incompatible, household }), TypeError);
  assert.throws(() => batch2.createBatch2Foundations({ financial, household: incompatible }), TypeError);
});
