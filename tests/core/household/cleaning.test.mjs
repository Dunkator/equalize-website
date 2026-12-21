import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../../../src/js/core/household/index.mjs';
import { value, invalid, cleanTask, rooms, freeze } from './helpers.mjs';
const generate = (tasks, extra = {}) => core.generateCleaningSchedule({ month: '2027-01', rooms, tasks, ...extra });

test('L1: daily, Monday weekly and monthly day-31 fixtures', () => {
  const schedule = value(generate([
    cleanTask('daily'), cleanTask('weekly', 'weekly', { recurrence: { frequency: 'weekly', weekdays: [0] } }),
    cleanTask('monthly', 'monthly', { recurrence: { frequency: 'monthly', day: 31 } }),
  ]));
  assert.equal(schedule.occurrences.filter(item => item.taskId === 'daily').length, 31);
  assert.deepEqual(schedule.occurrences.filter(item => item.taskId === 'weekly').map(item => item.date), ['2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25']);
  assert.deepEqual(schedule.occurrences.filter(item => item.taskId === 'monthly').map(item => item.date), ['2027-01-31']);
});

test('L2/L3: February clamps day 31 in ordinary and leap years', () => {
  for (const [month, expected] of [['2027-02', '2027-02-28'], ['2028-02', '2028-02-29'], ['2100-02', '2100-02-28']]) {
    const result = value(generate([cleanTask('monthly', 'monthly', { recurrence: { frequency: 'monthly', day: 31 } })], { month }));
    assert.equal(result.occurrences[0].date, expected);
    assert.deepEqual(result.adjustments[0].reasons, ['MONTH_END_CLAMP']);
  }
});

test('L4: monthly adjustment moves backwards when no preferred day remains', () => {
  const result = value(generate([cleanTask('monthly', 'monthly', { recurrence: { frequency: 'monthly', day: 31 } })], { preferredWeekdays: [0, 1, 2, 3, 4] }));
  assert.equal(result.occurrences[0].date, '2027-01-29');
  assert.deepEqual(result.adjustments[0].reasons, ['PREFERRED_WEEKDAY']);
});

test('monthly adjustment prefers forward within the month and reports both adjustments', () => {
  const forward = value(generate([cleanTask('monthly', 'monthly', { recurrence: { frequency: 'monthly', day: 2 } })], { preferredWeekdays: [0] }));
  assert.equal(forward.occurrences[0].date, '2027-01-04');
  const both = value(generate([cleanTask('monthly', 'monthly', { recurrence: { frequency: 'monthly', day: 31 } })], { month: '2027-02', preferredWeekdays: [0] }));
  assert.equal(both.occurrences[0].date, '2027-02-22');
  assert.deepEqual(both.adjustments[0].reasons, ['MONTH_END_CLAMP', 'PREFERRED_WEEKDAY']);
});

test('L5: automatic weekly assignment cycles Monday/Thursday in stable task-ID order', () => {
  const tasks = ['t1', 't2', 't3'].map(id => cleanTask(id, 'weekly'));
  const result = value(generate(tasks, { preferredWeekdays: [3, 0] }));
  for (const [id, weekday] of [['t1', 0], ['t2', 3], ['t3', 0]]) {
    const occurrences = result.occurrences.filter(item => item.taskId === id);
    assert.equal(occurrences.length, 4);
    assert.ok(occurrences.every(item => value(core.weekday(item.date)) === weekday));
  }
  assert.deepEqual(generate([...tasks].reverse(), { preferredWeekdays: [0, 3] }), generate(tasks, { preferredWeekdays: [3, 0] }));
});

test('L6: daily tasks remain daily when preferred cleaning day is Monday', () => {
  assert.equal(value(generate([cleanTask('daily')], { preferredWeekdays: [0] })).occurrences.length, 31);
});

test('L7: workload warnings retain both tasks and report excess known minutes', () => {
  const result = generate([cleanTask('one', 'daily', { estimatedMinutes: 20 }), cleanTask('two', 'daily', { estimatedMinutes: 20 })]);
  assert.equal(value(result).occurrences.length, 62);
  const warnings = result.warnings.filter(warning => warning.code === 'TIME_GUIDE_EXCEEDED');
  assert.equal(warnings.length, 31);
  assert.equal(warnings[0].knownMinutes, 40);
  assert.equal(warnings[0].overByMinutes, 10);
  assert.equal(generate([cleanTask('one', 'daily', { estimatedMinutes: 40 })], { dailyLimitMinutes: null }).warnings.length, 0);
});

test('L8: invalid room, weekdays, titles, duration and recurrence are rejected', () => {
  for (const extra of [{ preferredWeekdays: [] }, { preferredWeekdays: [0, 0] }, { preferredWeekdays: [7] }, { rooms: [] }, { dailyLimitMinutes: 0 }]) invalid(generate([cleanTask('one')], extra));
  for (const task of [
    cleanTask('one', 'daily', { title: '' }), cleanTask('one', 'daily', { estimatedMinutes: -1 }),
    cleanTask('one', 'daily', { roomId: null }), cleanTask('one', 'daily', { recurrence: null }),
    cleanTask('one', 'monthly', { recurrence: { frequency: 'monthly', day: 32 } }),
    cleanTask('one', 'daily', { recurrence: { frequency: 'daily', weekdays: [0] } }),
    cleanTask('one', 'weekly', { recurrence: { frequency: 'weekly', weekdays: [] } }),
  ]) invalid(generate([task]));
  invalid(generate([cleanTask('one', 'weekly', { recurrence: { frequency: 'weekly', weekdays: [1] } })], { preferredWeekdays: [0] }), 'WEEKDAY_NOT_PREFERRED');
  invalid(generate(Array.from({ length: 101 }, (_, i) => cleanTask('t' + i))));
});

test('explicit multi-weekday tasks expand once per selected date', () => {
  const result = value(generate([cleanTask('one', 'weekly', { recurrence: { frequency: 'weekly', weekdays: [0, 2] } })]));
  assert.equal(result.occurrences.length, 8);
  assert.equal(new Set(result.occurrences.map(item => item.id)).size, 8);
});

test('templates are independent for repeated room types and preserve all nine suggestions', () => {
  const tasks = ['kitchen', 'bathroom', 'living'].flatMap((roomType, i) => value(core.createCleaningTemplate({ roomType, roomId: 'room' + i })));
  assert.equal(tasks.length, 9);
  assert.deepEqual(tasks.map(task => task.estimatedMinutes), [5, 15, 20, 3, 20, 15, 5, 20, 15]);
  const input = freeze({ month: '2027-01', rooms: [{ id: 'bath1', name: 'Bathroom 1' }, { id: 'bath2', name: 'Bathroom 2' }],
    tasks: ['bath1', 'bath2'].flatMap(roomId => value(core.createCleaningTemplate({ roomType: 'bathroom', roomId }))) });
  const snapshot = JSON.stringify(input);
  assert.equal(value(core.generateCleaningSchedule(input)).occurrences.length, 72); // 2 * (31 daily + 4 weekly + 1 monthly)
  assert.equal(JSON.stringify(input), snapshot);
});

test('missing durations produce partial totals and no invented minutes', () => {
  const result = generate([cleanTask('known', 'daily', { estimatedMinutes: 5 }), cleanTask('unknown', 'daily', { estimatedMinutes: null })]);
  const total = value(result).workload.total;
  assert.deepEqual(total, { occurrenceCount: 62, knownMinutes: 155, missingDurationCount: 31, isComplete: false });
  assert.ok(result.warnings.some(warning => warning.code === 'INCOMPLETE_ESTIMATES'));
});

test('recurrence invariant across 2000–2100 months and all single preferred weekdays', () => {
  for (let year = 2000; year <= 2100; year++) for (let month = 1; month <= 12; month++) {
    const label = year + '-' + String(month).padStart(2, '0');
    for (let day = 0; day < 7; day++) {
      const result = value(generate([
        cleanTask('weekly', 'weekly'), cleanTask('monthly', 'monthly', { recurrence: { frequency: 'monthly', day: 31 } }),
      ], { month: label, preferredWeekdays: [day] }));
      assert.ok(result.occurrences.every(item => item.date.startsWith(label) && value(core.weekday(item.date)) === day));
      assert.equal(result.occurrences.filter(item => item.taskId === 'monthly').length, 1);
      assert.equal(new Set(result.occurrences.map(item => item.id)).size, result.occurrences.length);
    }
  }
});
