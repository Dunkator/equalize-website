import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../../../src/js/core/household/index.mjs';
import { value, invalid, freeze } from './helpers.mjs';
const occurrence = (id, extra = {}) => ({ id: id + '@2027-01-04', taskId: id, date: '2027-01-04', estimatedMinutes: 20, ...extra });

test('workload reports known totals, missing estimates and lower-bound warnings', () => {
  const input = freeze({ occurrences: [occurrence('one'), occurrence('two'), occurrence('three', { estimatedMinutes: null })], dailyLimitMinutes: 30 });
  const result = core.calculateWorkload(input);
  assert.deepEqual(value(result).total, { occurrenceCount: 3, knownMinutes: 40, missingDurationCount: 1, isComplete: false });
  assert.equal(result.warnings.find(warning => warning.code === 'TIME_GUIDE_EXCEEDED').isComplete, false);
  assert.equal(result.warnings.find(warning => warning.code === 'TIME_GUIDE_EXCEEDED').overByMinutes, 10);
});

test('empty workload is complete zero, with explicit zero totals for unassigned members', () => {
  const result = value(core.calculateWorkload({ occurrences: [], memberIds: ['a'] }));
  assert.deepEqual(result.total, { occurrenceCount: 0, knownMinutes: 0, missingDurationCount: 0, isComplete: true });
  assert.equal(result.byMember[0].occurrenceCount, 0);
});

test('known totals below the guide with missing durations cannot imply a complete day', () => {
  const result = core.calculateWorkload({ occurrences: [occurrence('one', { estimatedMinutes: 5 }), occurrence('two', { estimatedMinutes: null })], dailyLimitMinutes: 30 });
  assert.equal(value(result).byDate[0].isComplete, false);
  assert.deepEqual(result.warnings.map(warning => warning.code), ['INCOMPLETE_ESTIMATES']);
});

test('invalid workload rejects duplicate occurrences, task dates, members and minutes', () => {
  invalid(core.calculateWorkload({ occurrences: [occurrence('one'), occurrence('one')] }), 'DUPLICATE_OCCURRENCE');
  invalid(core.calculateWorkload({ occurrences: [occurrence('one'), occurrence('one', { id: 'different' })] }), 'DUPLICATE_TASK_DATE');
  invalid(core.calculateWorkload({ occurrences: [occurrence('one', { estimatedMinutes: NaN })] }), 'INVALID_INTEGER');
  invalid(core.calculateWorkload({ occurrences: [occurrence('one', { assigneeId: 'missing' })] }), 'UNKNOWN_MEMBER');
  invalid(core.calculateWorkload({ occurrences: [occurrence('one', { date: '2027-02-30' })] }), 'INVALID_DATE');
});

test('all public input-taking operations return validation errors for absent inputs', () => {
  for (const name of ['validateTasks', 'validateMembers', 'groupTasks', 'allocateIdentity', 'createCleaningTemplate', 'createChecklist',
    'applyChecklistPreset', 'setChecklistCompletion', 'resetChecklistCompletion', 'regroupChecklist', 'updateChecklist',
    'getChecklistPrintModel', 'parseDate', 'isLeapYear', 'daysInMonth', 'addDays', 'weekday', 'startOfWeek', 'datesInMonth',
    'generateCleaningSchedule', 'generateChoreChart', 'calculateWorkload']) {
    assert.doesNotThrow(() => invalid(core[name](undefined)), name);
  }
});

test('maximum approved chore and cleaning sizes stay within occurrence/workload bounds', () => {
  const room = { id: 'r', name: 'Room' };
  const tasks = Array.from({ length: 100 }, (_, i) => ({ id: 't' + i, title: 'Task ' + i, category: 'Home', roomId: 'r', estimatedMinutes: 480 }));
  const cleaning = value(core.generateCleaningSchedule({ month: '2027-01', rooms: [room], tasks: tasks.map(task => ({ ...task, recurrence: { frequency: 'daily' } })) }));
  assert.equal(cleaning.occurrences.length, 3100);
  assert.equal(cleaning.workload.total.knownMinutes, 1488000);
  const chores = value(core.generateChoreChart({ startDate: '2027-01-04', rooms: [room], members: [{ id: 'a', name: 'A', creationIndex: 0 }],
    tasks: tasks.map((task, assignmentIndex) => ({ ...task, assignmentIndex, weekdays: [0, 1, 2, 3, 4, 5, 6] })), horizonWeeks: 4 }));
  assert.equal(chores.occurrences.length, 2800);
  assert.equal(chores.workload.total.knownMinutes, 1344000);
});
