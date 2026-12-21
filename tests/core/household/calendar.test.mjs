import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../../../src/js/core/household/index.mjs';
import { value, invalid } from './helpers.mjs';

test('Gregorian leap-year and century boundaries', () => {
  for (const [year, expected] of [[1900, false], [2000, true], [2027, false], [2028, true], [2100, false], [2400, true]]) {
    assert.equal(value(core.isLeapYear(year)), expected);
    assert.equal(value(core.daysInMonth(year, 2)), expected ? 29 : 28);
  }
});

test('date parsing rejects overflow, ambiguous formats and invalid dates', () => {
  assert.deepEqual(value(core.parseDate('2028-02-29')), { year: 2028, month: 2, day: 29 });
  for (const input of ['2027-02-29', '2100-02-29', '2027-04-31', '2027-00-10', '2027-13-01', '2027-01-00', '0000-01-01', '01/02/2027', '2027-1-01', '2027-01-01T00:00:00Z', null, 2027]) invalid(core.parseDate(input), 'INVALID_DATE');
});

test('date addition handles month/year boundaries and the full civil range', () => {
  for (const [date, days, expected] of [
    ['2027-01-31', 1, '2027-02-01'], ['2028-02-28', 1, '2028-02-29'],
    ['2028-03-01', -1, '2028-02-29'], ['2027-12-31', 1, '2028-01-01'],
    ['2000-01-01', -1, '1999-12-31'], ['0001-01-01', 0, '0001-01-01'], ['9999-12-31', 0, '9999-12-31'],
  ]) assert.equal(value(core.addDays(date, days)), expected);
  invalid(core.addDays('0001-01-01', -1), 'DATE_RANGE');
  invalid(core.addDays('9999-12-31', 1), 'DATE_RANGE');
  invalid(core.addDays('2027-01-01', 0.5), 'INVALID_INTEGER');
});

test('Monday-zero weekdays and week starts are explicit', () => {
  assert.equal(value(core.weekday('2027-01-04')), 0);
  assert.equal(value(core.weekday('2027-01-03')), 6);
  assert.equal(value(core.startOfWeek('2027-01-06')), '2027-01-04');
  assert.equal(value(core.startOfWeek('2027-01-06', 6)), '2027-01-03');
  assert.equal(value(core.startOfWeek('2000-01-01')), '1999-12-27');
  invalid(core.startOfWeek('2027-01-01', 7));
});

test('month enumeration enforces schedule range 2000–2100 inclusive', () => {
  assert.equal(value(core.datesInMonth('2028-02')).length, 29);
  assert.equal(value(core.datesInMonth('2100-02')).length, 28);
  for (const month of ['1999-12', '2101-01', '2027-13', '2027-1', null]) invalid(core.datesInMonth(month));
});

test('calendar invariant: every date in 2000–2100 round trips and weekdays advance', () => {
  let previous = null, count = 0;
  for (let year = 2000; year <= 2100; year++) for (let month = 1; month <= 12; month++) {
    const dates = value(core.datesInMonth(year + '-' + String(month).padStart(2, '0')));
    assert.equal(dates.length, value(core.daysInMonth(year, month)));
    for (const date of dates) {
      assert.equal(value(core.addDays(value(core.addDays(date, 1)), -1)), date);
      if (previous) {
        assert.equal(value(core.addDays(previous, 1)), date);
        assert.equal(value(core.weekday(date)), (value(core.weekday(previous)) + 1) % 7);
      }
      previous = date; count++;
    }
  }
  assert.equal(count, 36890);
});
