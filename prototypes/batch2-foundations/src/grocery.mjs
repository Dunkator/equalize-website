import { coreValue, fail, identity, integer, list, record, sum, text, textKey, unique } from './contract.mjs';
import { dateParts, dayIndex, monthLength } from './dates.mjs';
import { checkRowCurrency, currency, equivalent, halfUp, paymentCadences, readAmount } from './money.mjs';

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
    checkRowCurrency(row, code, at);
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

function spendingRange(range, period, balance, household) {
  record(range, 'dateRange');
  const { startDate, asOfDate } = range;
  let { endDate } = range;
  const start = dateParts(startDate, 'dateRange.startDate', household);
  const expectedDays = paymentCadences[period]?.days;
  if (endDate === undefined && expectedDays) {
    endDate = coreValue(household.addDays(startDate, expectedDays - 1), 'dateRange.endDate');
  }
  const end = dateParts(endDate, 'dateRange.endDate', household);
  if (endDate < startDate) fail('REVERSED_DATES', 'dateRange.endDate', 'Choose an end date on or after the start.');
  const endIndex = dayIndex(end, household);
  const days = endIndex - dayIndex(start, household) + 1;

  if (period === 'monthly') {
    if (start.year !== end.year || start.month !== end.month || start.day !== 1 ||
        end.day !== monthLength(end.year, end.month, household)) {
      fail('PERIOD_LENGTH', 'dateRange.endDate', 'Choose one complete calendar month.');
    }
  } else if (expectedDays && days !== expectedDays) {
    fail('PERIOD_LENGTH', 'dateRange.endDate', 'Use the full length of the selected spending period.');
  }
  const dateRange = { startDate, endDate, days };
  if (balance === null && period !== 'custom') {
    fail('REQUIRED', 'actualSpent', 'Enter actual spending, including zero if applicable.');
  }
  if (balance === null && asOfDate === undefined) return { dateRange, daily: null };
  const asOf = dateParts(asOfDate, 'dateRange.asOfDate', household);
  if (balance === null) return { dateRange, daily: null };
  const remainingDays = Math.min(days, Math.max(0, endIndex - dayIndex(asOf, household) + 1));
  const remaining = balance < 0n ? 0n : balance;
  const daily = {
    startDate, endDate, asOfDate, remainingDays,
    amount: remainingDays ? halfUp(remaining, BigInt(remainingDays)) : null,
  };
  return { dateRange, daily };
}

export function calculateGroceryBudget(input, financial, household) {
  record(input, 'input');
  const code = currency(input.currency, financial);
  const { period = 'monthly', mode = 'amount', categories = [] } = input;
  if (!['weekly', 'biweekly', 'monthly', 'custom'].includes(period)) {
    fail('INVALID_CADENCE', 'period', 'Select weekly, every two weeks, monthly or custom dates.');
  }
  if (!['amount', 'percentage'].includes(mode)) fail('INVALID_MODE', 'mode', 'Select amount or percentage.');
  const budget = readAmount(input.budget, code, 'budget', financial, true);
  const householdSize = input.householdSize === undefined
    ? null : integer(input.householdSize, 'householdSize', 1, 20);
  const note = text(input.note, 'note', 240);
  const plan = allocations(categories, mode, budget, code, financial);

  const hasActual = input.actualSpent !== undefined &&
    !(typeof input.actualSpent === 'string' && !input.actualSpent.trim());
  const actualSpent = hasActual ? readAmount(input.actualSpent, code, 'actualSpent', financial) : null;
  const balance = hasActual ? budget - actualSpent : null;
  const overage = hasActual && balance < 0n ? -balance : 0n;
  if (period === 'custom' && input.dateRange === undefined) {
    fail('REQUIRED', 'dateRange', 'Enter start and end dates for the custom period.');
  }
  const { dateRange, daily } = input.dateRange === undefined
    ? { dateRange: null, daily: null }
    : spendingRange(input.dateRange, period, balance, household);

  // Keep the 52-week planning convention without rounding an intermediate daily rate.
  const custom = period === 'custom';
  const { days, annualFactor } = paymentCadences.weekly;
  const factor = custom ? days * annualFactor : paymentCadences[period].annualFactor;
  const annualised = budget * BigInt(factor);
  const divisor = custom ? BigInt(dateRange.days) : 1n;
  return {
    currency: code, period, mode, budget, householdSize, note, ...plan,
    dateRange,
    weekly: equivalent(annualised, 'weekly', divisor), monthly: equivalent(annualised, 'monthly', divisor),
    perPerson: householdSize === null ? null : halfUp(budget, BigInt(householdSize)),
    actualSpent, balance, overage, daily,
    utilisation: {
      basis: hasActual ? 'actual' : 'allocated',
      basisPoints: halfUp((hasActual ? actualSpent : plan.allocated) * WHOLE_PERCENT, budget),
    },
  };
}
