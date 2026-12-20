import { fail, run } from './validation.mjs';

export const currencyPrecision = Object.freeze({
  GBP: 2, USD: 2, EUR: 2, CAD: 2, AUD: 2, NZD: 2, INR: 2, SGD: 2, ZAR: 2, JPY: 0, KWD: 3,
});

export function defaultCurrency(locale) {
  return run(() => {
    if (typeof locale !== 'string') fail('INVALID_LOCALE', 'locale', 'Expected a locale string.');
    switch (locale.toLowerCase()) {
      case 'en-gb': return 'GBP';
      case 'en-us': return 'USD';
      default: return null;
    }
  });
}

export function currencyCode(code) {
  if (typeof code !== 'string' || !Object.hasOwn(currencyPrecision, code)) {
    fail('INVALID_CURRENCY', 'currency', 'Select a supported currency.');
  }
  return code;
}

// Also used for non-monetary room weights, always scaled to hundredths.
export function decimal(value, digits, path, monetary = false) {
  if (value === undefined || (typeof value === 'string' && !value.trim())) {
    fail('REQUIRED', path, 'Enter a value.');
  }
  if (typeof value !== 'string') fail('INVALID_DECIMAL', path, 'Enter a decimal string.');
  const match = /^(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d+))?$/.exec(value.trim());
  if (!match) fail('INVALID_DECIMAL', path, 'Use digits, optional groups of three and a decimal point.');
  const fraction = match[2] ?? '';
  if (fraction.length > digits) fail('EXCESS_PRECISION', path, `Use at most ${digits} decimal places.`);
  const whole = match[1].replaceAll(',', '').replace(/^0+/, '') || '0';
  if (monetary && (whole.length > 9 || (whole === '999999999' && /[1-9]/.test(fraction)))) {
    fail('AMOUNT_LIMIT', path, 'Enter at most 999,999,999 major units.');
  }
  return BigInt(whole + fraction.padEnd(digits, '0'));
}

export function money(value, currency, path, positive = false) {
  const amount = decimal(value, currencyPrecision[currency], path, true);
  if (positive && amount === 0n) fail('NOT_POSITIVE', path, 'Enter an amount greater than zero.');
  return amount;
}

export const parseMoney = (value, currency) =>
  run(() => money(value, currencyCode(currency), 'amount'));

export const formatMoney = (minor, currency) => run(() => {
  const digits = currencyPrecision[currencyCode(currency)];
  if (typeof minor !== 'bigint') fail('INVALID_MINOR', 'minor', 'Expected integer minor units as BigInt.');
  if (!digits) return minor.toString();
  const raw = (minor < 0n ? -minor : minor).toString().padStart(digits + 1, '0');
  return (minor < 0n ? '-' : '') + raw.slice(0, -digits) + '.' + raw.slice(-digits);
});
