// Money display and CSV amounts (v1, plan §9, §11). Digits are always parsed
// and formatted by the financial core (BigInt minor units); this module only
// adds grouping and the currency unit for display.

import { currencyPrecision, defaultCurrency, formatMoney as coreFormat, parseMoney as coreParse } from '../core/money/index.mjs';
import { runCore, CORE_VERSIONS } from './run-core.js';

const version = CORE_VERSIONS.financial;

// Display units and names (en-GB conventions). Fixed, so screen, print and CSV
// agree on every browser. A code the core adds later falls back to Intl, then
// to the code itself.
const UNITS = Object.freeze({
  GBP: '£', USD: 'US$', EUR: '€', CAD: 'CA$', AUD: 'A$', NZD: 'NZ$', INR: '₹',
  SGD: 'SGD', ZAR: 'ZAR', JPY: 'JP¥', KWD: 'KWD'
});
const NAMES = Object.freeze({
  GBP: 'British pound', USD: 'US dollar', EUR: 'Euro', CAD: 'Canadian dollar',
  AUD: 'Australian dollar', NZD: 'New Zealand dollar', INR: 'Indian rupee',
  SGD: 'Singapore dollar', ZAR: 'South African rand', JPY: 'Japanese yen', KWD: 'Kuwaiti dinar'
});

function intlUnit(code) {
  try {
    const part = new Intl.NumberFormat('en-GB', { style: 'currency', currency: code }).formatToParts(1).find(p => p.type === 'currency');
    return part ? part.value : code;
  } catch {
    return code;
  }
}

/** The unit shown beside amounts: "£", "US$", "KWD". */
export const currencyUnit = code => UNITS[code] || intlUnit(code);

/** Readable name, for messages and the currency select: "British pound". */
export const currencyName = code => NAMES[code] || code;

/** Supported currencies, from the core (contract C-1), in the core's order. */
export function currencies() {
  return Object.entries(currencyPrecision).map(([code, precision]) => ({
    code, precision, unit: currencyUnit(code), name: currencyName(code)
  }));
}

/** Default currency for the first locale the core recognises (en-GB → GBP, en-US → USD), else GBP. Never IP based. */
export function defaultCurrencyFor(locales = []) {
  for (const locale of locales) {
    if (typeof locale !== 'string') continue;
    const result = runCore(defaultCurrency, [locale], { version });
    if (result.ok && result.value) return result.value;
  }
  return 'GBP';
}

function plain(minor, currency) {
  const result = runCore(coreFormat, [minor, currency], { version });
  // Tool code only formats core output; a failure here is a programming error.
  if (!result.ok) throw new TypeError('formatMoney: ' + (result.errors[0].code || 'failed'));
  return result.value;
}

const group = digits => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** Display amount: 123450n GBP → "£1,234.50"; -500n → "-£5.00"; KWD → "KWD 1.250". */
export function formatMoney(minor, currency) {
  const value = plain(minor, currency);
  const negative = value.startsWith('-');
  const [whole, fraction] = (negative ? value.slice(1) : value).split('.');
  const unit = currencyUnit(currency);
  const amount = group(whole) + (fraction !== undefined ? '.' + fraction : '');
  return (negative ? '-' : '') + unit + (/[A-Za-z]$/.test(unit) ? '\u00a0' : '') + amount;
}

/** CSV amount: ungrouped, full currency precision, no unit (the ISO code has its own column). */
export const csvAmount = (minor, currency) => plain(minor, currency);

/** Parse a typed amount through the core; returns the core envelope (value: BigInt minor units). */
export const parseAmount = (text, currency) => runCore(coreParse, [text, currency], { version });
