import { coreValue, fail } from './contract.mjs';

const FIRST_YEAR = 2000;
const LAST_YEAR = 2100;

export function dateParts(value, path, household) {
  const parts = coreValue(household.parseDate(value), path, 'INVALID_DATE');
  if (parts.year < FIRST_YEAR || parts.year > LAST_YEAR) {
    fail('INVALID_DATE', path, 'Use a date in years 2000 through 2100.');
  }
  return parts;
}

export function monthLength(year, month, household) {
  return coreValue(household.daysInMonth(year, month), 'month');
}

// A local day index supplies differences while relying on the approved Gregorian primitives.
export function dayIndex({ year, month, day }, household) {
  let total = (year - FIRST_YEAR) * 365 + day - 1;
  for (let previous = FIRST_YEAR; previous < year; previous++) {
    if (coreValue(household.isLeapYear(previous), 'year')) total++;
  }
  for (let previous = 1; previous < month; previous++) {
    total += monthLength(year, previous, household);
  }
  return total;
}
