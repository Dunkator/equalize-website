import { run, fail, integer, list, unique } from './result.mjs';

// Gregorian civil arithmetic only: no Date, clock, locale or timezone.
export const leap = year => year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
export function monthLength(year, month) {
  integer(year, 'year', 1, 9999);
  integer(month, 'month', 1, 12);
  return [31, leap(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
}
export function civil(value, path = 'date') {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail('INVALID_DATE', path, 'Use YYYY-MM-DD.');
  const [year, month, day] = value.split('-').map(Number);
  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1 || day > monthLength(year, month)) fail('INVALID_DATE', path, 'Invalid Gregorian date.');
  return { year, month, day };
}
export const iso = (year, month, day) => String(year).padStart(4, '0') + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
const beforeYear = year => 365 * (year - 1) + Math.floor((year - 1) / 4) - Math.floor((year - 1) / 100) + Math.floor((year - 1) / 400);
export function ordinal(date) {
  const { year, month, day } = civil(date);
  let result = beforeYear(year) + day;
  for (let m = 1; m < month; m++) result += monthLength(year, m);
  return result;
}
function fromOrdinal(value) {
  if (value < 1 || value > beforeYear(10000)) fail('DATE_RANGE', 'date', 'Result must be in years 0001 through 9999.');
  let lo = 1, hi = 9999;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (beforeYear(mid) < value) lo = mid; else hi = mid - 1;
  }
  let remainder = value - beforeYear(lo), month = 1;
  while (remainder > monthLength(lo, month)) remainder -= monthLength(lo, month++);
  return iso(lo, month, remainder);
}
export const dayOfWeek = date => (ordinal(date) - 1) % 7; // Monday=0 ... Sunday=6.
export function shift(date, days) {
  integer(days, 'days', -3660000, 3660000);
  return fromOrdinal(ordinal(date) + days);
}
export function weekdays(value, path) {
  list(value, path, 1, 7);
  value.forEach((day, i) => integer(day, path + '[' + i + ']', 0, 6));
  unique(value, path, 'DUPLICATE_WEEKDAY');
  return [...value].sort((a, b) => a - b);
}
export function monthParts(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}$/.test(value)) fail('INVALID_MONTH', 'month', 'Use YYYY-MM.');
  const [year, month] = value.split('-').map(Number);
  integer(year, 'month.year', 2000, 2100);
  integer(month, 'month.month', 1, 12);
  return { year, month };
}

export const parseDate = date => run(() => ({ value: civil(date) }));
export const isLeapYear = year => run(() => { integer(year, 'year', 1, 9999); return { value: leap(year) }; });
export const daysInMonth = (year, month) => run(() => ({ value: monthLength(year, month) }));
export const addDays = (date, days) => run(() => ({ value: shift(date, days) }));
export const weekday = date => run(() => ({ value: dayOfWeek(date) }));
export const startOfWeek = (date, weekStartsOn = 0) => run(() => {
  integer(weekStartsOn, 'weekStartsOn', 0, 6);
  return { value: shift(date, -((dayOfWeek(date) - weekStartsOn + 7) % 7)) };
});
export const datesInMonth = month => run(() => {
  const parts = monthParts(month);
  return { value: Array.from({ length: monthLength(parts.year, parts.month) }, (_, i) => iso(parts.year, parts.month, i + 1)) };
});
