import { run } from './contract.mjs';
import { calculateGroceryBudget } from './grocery.mjs';
import { calculateAnnualisedBills, convertPeriodAmount } from './money.mjs';
import { generateBillOccurrences } from './recurrence.mjs';

export { VERSION } from './contract.mjs';
export { paymentCadences, roundMinorRatio } from './money.mjs';
export { shoppingCatalogue, mentalLoadCatalogue, apartmentCatalogue } from './catalogues.mjs';

export function createBatch2Foundations({ financial, household }) {
  if (financial?.VERSION !== 'financial-core/1' || household?.VERSION !== 'household-core/1') {
    throw new TypeError('Supply the approved financial-core/1 and household-core/1 public modules.');
  }
  return Object.freeze({
    convertPeriodAmount: input => run(() => convertPeriodAmount(input, financial)),
    calculateAnnualisedBills: input => run(() => calculateAnnualisedBills(input, financial)),
    generateBillOccurrences: input => run(() => generateBillOccurrences(input, financial, household)),
    calculateGroceryBudget: input => run(() => calculateGroceryBudget(input, financial, household)),
  });
}
