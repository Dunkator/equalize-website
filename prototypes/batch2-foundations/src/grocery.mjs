import { coreValue, fail, identity, integer, list, record, sum, text, textKey, unique } from './contract.mjs';
import { dateParts, dayIndex, monthLength } from './dates.mjs';
import { currency, equivalent, halfUp, paymentCadences, readAmount } from './money.mjs';

const WHOLE_PERCENT = 10_000n;

function percent(value, path) {
  if (typeof value !== 'string' || !/^\d{1,3}(?:\.\d{1,2})?$/.test(value.trim())) {
    fail('INVALID_PERCENT', path, 'Enter a percentage with up to two decimal places.');
  }
  const [whole, fraction = ''] = value.trim().split('.');
  const points = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
  if (points > WHOLE_PERCENT) fail('INVALID_PERCENT', path, 'Enter a percentage from 0 to 100.');
  return points;
}

function allocations(input, mode, budget, code, financial) {
  const ids = new Set();
  const indices = new Set();
  const labels = new Set();
  const categories = list(input, 'categories', 12).map((row, index) => {
    const at = `categories[${index}]`;
    record(row, at);
    const identifier = identity(row, at, ids, indices);
    const label = text(row.label, `${at}.label`, 60, true);
    unique(labels, textKey(label), 'DUPLICATE_LABEL', `${at}.label`, 'Use a different category name.');
    if (mode === 'amount') {
      return { ...identifier, label, amount: readAmount(row.amount, code, `${at}.amount`, financial) };
    }
    return { ...identifier, label, percentBasisPoints: percent(row.percent, `${at}.percent`) };
  });

  if (mode === 'amount') {
    const allocated = sum(categories.map(row => row.amount));
    if (allocated > budget) fail('OVER_ALLOCATED', 'categories', 'Category amounts exceed the budget.');
    return { categories, allocated, unallocated: budget - allocated };
  }

  const points = sum(categories.map(row => row.percentBasisPoints));
  if (points > WHOLE_PERCENT) fail('OVER_ALLOCATED_PERCENT', 'categories', 'Category percentages exceed 100%.');
  // Private recipient IDs keep the unallocated slice separate from caller IDs.
  const recipients = categories.map((row, index) => ({
    id: `category-${index}`, creationIndex: row.creationIndex, weight: row.percentBasisPoints,
  }));
  recipients.push({ id: 'unallocated', creationIndex: 1_000_001, weight: WHOLE_PERCENT - points });
  const shares = coreValue(financial.allocateWeighted(budget, recipients), 'categories');
  const amounts = new Map(shares.map(row => [row.id, row.amount]));
  const unallocated = amounts.get('unallocated');
  return {
    categories: categories.map((row, index) => ({ ...row, amount: amounts.get(`category-${index}`) })),
    allocated: budget - unallocated,
    unallocated,
  };
}

function dailyBudget(range, period, remaining, household) {
  record(range, 'dateRange');
  const { startDate, endDate, asOfDate } = range;
  const start = dateParts(startDate, 'dateRange.startDate', household);
  const end = dateParts(endDate, 'dateRange.endDate', household);
  const asOf = dateParts(asOfDate, 'dateRange.asOfDate', household);
  const startIndex = dayIndex(start, household);
  const endIndex = dayIndex(end, household);
  const elapsedIndex = Math.max(startIndex, dayIndex(asOf, household));

  if (period === 'monthly') {
    if (start.year !== end.year || start.month !== end.month || start.day !== 1 ||
        end.day !== monthLength(end.year, end.month, household)) {
      fail('PERIOD_LENGTH', 'dateRange.endDate', 'Choose one complete calendar month.');
    }
  } else if (endIndex - startIndex + 1 !== paymentCadences[period].days) {
    fail('PERIOD_LENGTH', 'dateRange.endDate', 'Use the full length of the selected spending period.');
  }

  const remainingDays = Math.max(0, endIndex - elapsedIndex + 1);
  return {
    startDate, endDate, asOfDate, remainingDays,
    amount: remainingDays ? halfUp(remaining, BigInt(remainingDays)) : null,
  };
}

export function calculateGroceryBudget(input, financial, household) {
  record(input, 'input');
  const code = currency(input.currency, financial);
  const { period = 'monthly', mode = 'amount', categories = [] } = input;
  if (!['weekly', 'biweekly', 'monthly'].includes(period)) {
    fail('INVALID_CADENCE', 'period', 'Select weekly, every two weeks or monthly.');
  }
  if (!['amount', 'percentage'].includes(mode)) fail('INVALID_MODE', 'mode', 'Select amount or percentage.');
  const budget = readAmount(input.budget, code, 'budget', financial, true);
  const annualised = budget * BigInt(paymentCadences[period].annualFactor);
  const householdSize = input.householdSize === undefined
    ? null : integer(input.householdSize, 'householdSize', 1, 20);
  const note = text(input.note, 'note', 240);
  const plan = allocations(categories, mode, budget, code, financial);

  const hasActual = input.actualSpent !== undefined &&
    !(typeof input.actualSpent === 'string' && !input.actualSpent.trim());
  const actualSpent = hasActual ? readAmount(input.actualSpent, code, 'actualSpent', financial) : null;
  const balance = hasActual ? budget - actualSpent : null;
  const overage = hasActual && balance < 0n ? -balance : 0n;
  let daily = null;
  if (input.dateRange !== undefined) {
    if (!hasActual) fail('REQUIRED', 'actualSpent', 'Enter actual spending, including zero if applicable.');
    daily = dailyBudget(input.dateRange, period, balance < 0n ? 0n : balance, household);
  }

  return {
    currency: code, period, mode, budget, householdSize, note, ...plan,
    weekly: equivalent(annualised, 'weekly'), monthly: equivalent(annualised, 'monthly'),
    perPerson: householdSize === null ? null : halfUp(budget, BigInt(householdSize)),
    actualSpent, balance, overage, daily,
    utilisation: {
      basis: hasActual ? 'actual' : 'allocated',
      basisPoints: halfUp((hasActual ? actualSpent : plan.allocated) * WHOLE_PERCENT, budget),
    },
  };
}
