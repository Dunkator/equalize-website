import { coreValue, fail, identity, list, record, run, sum, text } from './contract.mjs';

export const paymentCadences = Object.freeze({
  weekly: Object.freeze({ annualFactor: 52, days: 7 }),
  biweekly: Object.freeze({ annualFactor: 26, days: 14 }),
  monthly: Object.freeze({ annualFactor: 12, months: 1 }),
  quarterly: Object.freeze({ annualFactor: 4, months: 3 }),
  yearly: Object.freeze({ annualFactor: 1, months: 12 }),
});

export function cadence(value, path) {
  if (typeof value !== 'string' || !Object.hasOwn(paymentCadences, value)) {
    fail('INVALID_CADENCE', path, 'Select a supported payment cadence.');
  }
  return paymentCadences[value];
}

export function currency(code, financial) {
  if (typeof code !== 'string' || !Object.hasOwn(financial.currencyPrecision, code)) {
    fail('INVALID_CURRENCY', 'currency', 'Select a supported currency.');
  }
  return code;
}

export function readAmount(value, code, path, financial, positive = false) {
  const amount = coreValue(financial.parseMoney(value, code), path);
  if (positive && amount === 0n) fail('NOT_POSITIVE', path, 'Enter an amount greater than zero.');
  return amount;
}

export function checkRowCurrency(row, code, at) {
  if (row.currency !== undefined && row.currency !== code) {
    fail('CURRENCY_MISMATCH', at + '.currency', 'Use the same currency throughout.');
  }
}

// All internal callers supply a nonnegative numerator and a positive divisor.
export const halfUp = (numerator, divisor) => (numerator * 2n + divisor) / (divisor * 2n);

export function roundMinorRatio(numerator, divisor) {
  return run(() => {
    if (typeof numerator !== 'bigint' || numerator < 0n) {
      fail('INVALID_MINOR', 'numerator', 'Use a nonnegative BigInt numerator.');
    }
    if (typeof divisor !== 'bigint' || divisor <= 0n) {
      fail('INVALID_DIVISOR', 'divisor', 'Use a positive BigInt divisor.');
    }
    return halfUp(numerator, divisor);
  });
}

export function equivalent(annualised, period, denominator = 1n) {
  return halfUp(annualised, denominator * BigInt(paymentCadences[period].annualFactor));
}

export function convertPeriodAmount(input, financial) {
  record(input, 'input');
  const code = currency(input.currency, financial);
  const from = cadence(input.from, 'from');
  const to = cadence(input.to, 'to');
  const sourceAmount = readAmount(input.amount, code, 'amount', financial);
  const amount = halfUp(sourceAmount * BigInt(from.annualFactor), BigInt(to.annualFactor));
  return { currency: code, from: input.from, to: input.to, sourceAmount, amount };
}

export function readBills(bills, code, financial, extend) {
  const ids = new Set();
  const indices = new Set();
  // The calculator also accepts a plain arithmetic list. If any ID is supplied,
  // validate the whole roster to prevent ambiguous fallback labels after edits.
  const rows = list(bills, 'bills', 100, 1);
  const identified = extend !== undefined || rows.some(row => row?.id !== undefined || row?.creationIndex !== undefined);
  return rows.map((row, index) => {
    const at = `bills[${index}]`;
    record(row, at);
    checkRowCurrency(row, code, at);
    const details = identified ? identity(row, at, ids, indices) : {};
    const number = (details.creationIndex ?? index) + 1;
    const label = text(row.label, `${at}.label`, 100) || `Bill ${number}`;
    const amount = readAmount(row.amount, code, `${at}.amount`, financial, true);
    cadence(row.cadence, `${at}.cadence`);
    return { ...details, ...extend?.(row, at), label, amount, cadence: row.cadence };
  });
}

export function calculateAnnualisedBills(input, financial) {
  record(input, 'input');
  const code = currency(input.currency, financial);
  const bills = readBills(input.bills, code, financial);
  const annualised = sum(bills.map(row => row.amount * BigInt(paymentCadences[row.cadence].annualFactor)));
  return {
    currency: code, bills, annualised,
    weekly: equivalent(annualised, 'weekly'),
    monthly: equivalent(annualised, 'monthly'),
  };
}
