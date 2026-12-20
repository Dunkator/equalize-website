import { choice, fail, label, list, record, roster } from './validation.mjs';
import { currencyCode, money } from './money.mjs';
import { sum } from './allocation.mjs';

function checkCurrency(row, currency, at) {
  if (row.currency !== undefined && row.currency !== currency) {
    fail('CURRENCY_MISMATCH', at + '.currency', 'Use the same currency throughout.');
  }
}

export function household(input) {
  record(input, 'input');
  const currency = currencyCode(input.currency);
  const members = roster(input.members);
  input.members.forEach((row, i) => checkCurrency(row, currency, `members[${i}]`));
  return { currency, members };
}

export function period(value, path) {
  return value === undefined ? 'monthly' : label(value, path);
}

export function incomeShares(input, members, mode) {
  const combined = mode === 'combined';
  const householdTotal = combined ? money(input.combinedIncome, input.currency, 'combinedIncome', true) : null;
  const derivedId = combined ? members.at(-1).id : null;
  const known = new Map();
  input.members.forEach(({ id, income }, i) => {
    const path = `members[${i}].income`;
    if (id !== derivedId) {
      known.set(id, money(income, input.currency, path));
    } else if (income !== undefined && !(typeof income === 'string' && !income.trim())) {
      fail('DERIVED_INCOME', path, 'Leave the calculated income blank.');
    }
  });

  const knownTotal = sum([...known.values()]);
  if (combined) {
    if (knownTotal > householdTotal) {
      fail('NEGATIVE_RESIDUAL', 'combinedIncome', 'Combined income is below the sum of entered incomes.');
    }
    known.set(derivedId, householdTotal - knownTotal);
  } else if (knownTotal === 0n) {
    fail('ZERO_INCOME', 'members', 'At least one income must be positive.');
  }
  const denominator = householdTotal ?? knownTotal;
  return {
    incomeMode: mode,
    incomePeriod: period(input.incomePeriod, 'incomePeriod'),
    incomeBasis: choice(input.incomeBasis, 'incomeBasis', ['take-home', 'gross']),
    proportions: members.map(({ id }) => ({ memberId: id, numerator: known.get(id), denominator })),
  };
}

// Parsing and row limits apply before a calculator can publish a complete result.
export function lines(rows, path, max, fallback, currency, calculate) {
  if (Array.isArray(rows) && !rows.length) fail('EMPTY', path, 'Add an entry before calculating.');
  list(rows, path, 1, max);
  return rows.map((row, i) => {
    const at = `${path}[${i}]`;
    record(row, at);
    checkCurrency(row, currency, at);
    const amount = money(row.amount, currency, at + '.amount', true);
    return {
      label: label(row.label, at + '.label', `${fallback} ${i + 1}`),
      amount,
      ...calculate(row, at, amount),
    };
  });
}
