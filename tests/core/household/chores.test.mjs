import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../../../src/js/core/household/index.mjs';
import { value, invalid, choreTask, members, freeze } from './helpers.mjs';
const generate = (tasks, extra = {}) => core.generateChoreChart({ startDate: '2027-01-04', members, tasks, horizonWeeks: 2, ...extra });

test('H1: two tasks rotate deterministically between three members', () => {
  const result = value(generate([choreTask('t1'), choreTask('t2', 1, { weekdays: [1] })]));
  assert.deepEqual(result.assignments.map(item => item.assigneeId), ['a', 'b', 'b', 'c']);
});

test('H2: named fixed task overrides global rotation', () => {
  const result = value(generate([choreTask('t1', 0, { fixedMemberId: 'c' }), choreTask('t2', 1)]));
  assert.deepEqual(result.assignments.map(item => item.assigneeId), ['c', 'b', 'c', 'c']);
});

test('H3: restricted eligibility uses creation order, first three weeks of four', () => {
  const result = value(generate([choreTask('t1', 0, { eligibleMemberIds: ['c', 'a'] })], { horizonWeeks: 4 }));
  assert.deepEqual(result.assignments.slice(0, 3).map(item => item.assigneeId), ['a', 'c', 'a']);
});

test('H4: all daily occurrences in a week belong to that week owner', () => {
  const result = value(generate([choreTask('t1', 0, { weekdays: [0, 1, 2, 3, 4, 5, 6] })], { members: members.slice(0, 2) }));
  assert.equal(result.occurrences.length, 14);
  assert.deepEqual(result.occurrences.map(item => item.assigneeId), [...Array(7).fill('a'), ...Array(7).fill('b')]);
});

test('H5: single member receives all occurrences', () => {
  const result = value(generate([choreTask('t1'), choreTask('t2', 1), choreTask('t3', 2)], { members: members.slice(0, 1), horizonWeeks: 4 }));
  assert.equal(result.occurrences.length, 12);
  assert.ok(result.occurrences.every(item => item.assigneeId === 'a'));
});

test('H6: empty eligibility and invalid fixed owners block generation', () => {
  invalid(generate([choreTask('t1', 0, { eligibleMemberIds: [] })]));
  invalid(generate([choreTask('t1', 0, { eligibleMemberIds: ['a'], fixedMemberId: 'b' })]), 'INELIGIBLE_ASSIGNEE');
  invalid(generate([choreTask('t1', 0, { eligibleMemberIds: ['removed'] })]), 'UNKNOWN_MEMBER');
});

test('H7: task/member presentation reordering does not change any result', () => {
  const tasks = [choreTask('t1'), choreTask('t2', 1)];
  assert.deepEqual(generate(tasks), generate([...tasks].reverse(), { members: [...members].reverse() }));
  const renamed = value(generate(tasks, { members: members.map(member => ({ ...member, name: member.name + ' renamed' })) }));
  assert.deepEqual(renamed.assignments, value(generate(tasks)).assignments);
});

test('H8: daily 10-minute task creates seven occurrences and 70 minutes', () => {
  const result = value(generate([choreTask('t1', 0, { weekdays: [0, 1, 2, 3, 4, 5, 6] })], { horizonWeeks: 1 }));
  assert.equal(result.workload.byMember[0].knownMinutes, 70);
  assert.equal(result.workload.byMember[0].occurrenceCount, 7);
  assert.equal(result.workload.byMember[1].knownMinutes, 0);
});

test('automatic fixed mode repeats initial owner without rotation', () => {
  const result = value(generate([choreTask('t1', 2)], { mode: 'fixed', horizonWeeks: 4 }));
  assert.deepEqual(result.assignments.map(item => item.assigneeId), ['c', 'c', 'c', 'c']);
});

test('Sunday starts and charts crossing years/leap days preserve civil dates', () => {
  const sunday = value(generate([choreTask('t1', 0, { weekdays: [6] })], { startDate: '2027-01-03', weekStartsOn: 6 }));
  assert.deepEqual(sunday.occurrences.map(item => item.date), ['2027-01-03', '2027-01-10']);
  const year = value(generate([choreTask('t1', 0, { weekdays: [0] })], { startDate: '2026-12-28' }));
  assert.deepEqual(year.occurrences.map(item => item.date), ['2026-12-28', '2027-01-04']);
  const leap = value(generate([choreTask('t1', 0, { weekdays: [1] })], { startDate: '2028-02-28', horizonWeeks: 1 }));
  assert.equal(leap.occurrences[0].date, '2028-02-29');
});

test('invalid configurations and dangling references fail instead of being repaired silently', () => {
  for (const extra of [{ startDate: '2027-01-05' }, { horizonWeeks: 3 }, { mode: 'random' }, { members: [] }, { weekStartsOn: 7 }]) invalid(generate([choreTask('t1')], extra));
  for (const task of [choreTask('t1', -1), choreTask('t1', 0, { weekdays: [] }), choreTask('t1', 0, { weekdays: [0, 0] }), choreTask('t1', 0, { eligibleMemberIds: ['a', 'a'] })]) invalid(generate([task]));
  invalid(generate([choreTask('t1'), choreTask('t2')]), 'DUPLICATE_ASSIGNMENT_INDEX');
  invalid(generate([choreTask('t1')], { members: members.map(member => ({ ...member, creationIndex: 0 })) }), 'DUPLICATE_CREATION_INDEX');
  invalid(generate([choreTask('t1')], { members: [{ id: 'a', name: ' Alex ', creationIndex: 0 }, { id: 'b', name: 'alex', creationIndex: 1 }] }), 'DUPLICATE_MEMBER_NAME');
});

test('unknown estimates propagate per-assignee completeness and inputs stay untouched', () => {
  const input = freeze({ startDate: '2027-01-04', members, tasks: [choreTask('t1', 0, { estimatedMinutes: null })], horizonWeeks: 1 });
  const before = JSON.stringify(input), result = core.generateChoreChart(input);
  assert.equal(value(result).workload.byMember[0].isComplete, false);
  assert.equal(result.value.workload.byMember[1].isComplete, true);
  assert.equal(result.value.workload.total.knownMinutes, 0);
  assert.equal(JSON.stringify(input), before);
});

test('starter chores implement the three approved defaults', () => {
  const tasks = value(core.createChoreStarterTasks());
  assert.deepEqual(tasks.map(task => task.weekdays), [[0, 1, 2, 3, 4, 5, 6], [5], [1]]);
  assert.deepEqual(tasks.map(task => task.estimatedMinutes), [10, 20, 10]);
  assert.equal(value(generate(tasks, { horizonWeeks: 1 })).occurrences.length, 9);
});

test('assignment invariants over 1–20 members, varying eligibility and all horizons', () => {
  for (let count = 1; count <= 20; count++) for (const horizonWeeks of [1, 2, 4]) {
    const roster = Array.from({ length: count }, (_, i) => ({ id: 'm' + i, name: 'Member ' + i, creationIndex: i }));
    const eligible = roster.filter((_, i) => i % 2 === 0).map(member => member.id);
    const tasks = Array.from({ length: 10 }, (_, i) => choreTask('t' + i, i, { weekdays: [0, 2, 6], eligibleMemberIds: eligible }));
    const input = freeze({ startDate: '2027-01-04', members: roster, tasks, horizonWeeks });
    const output = core.generateChoreChart(input);
    const result = value(output);
    assert.deepEqual(core.generateChoreChart(input), output);
    assert.equal(result.occurrences.length, 10 * 3 * horizonWeeks);
    assert.equal(new Set(result.occurrences.map(item => item.id)).size, result.occurrences.length);
    assert.ok(result.occurrences.every(item => eligible.includes(item.assigneeId)));
    assert.equal(result.workload.total.knownMinutes, 10 * result.occurrences.length);
    assert.equal(result.workload.byMember.reduce((sum, member) => sum + member.knownMinutes, 0), result.workload.total.knownMinutes);
    for (const assignment of result.assignments) {
      assert.equal(assignment.assigneeId, eligible[(Number(assignment.taskId.slice(1)) + assignment.weekIndex) % eligible.length]);
      assert.ok(result.occurrences.filter(item => item.taskId === assignment.taskId && item.weekIndex === assignment.weekIndex).every(item => item.assigneeId === assignment.assigneeId));
    }
  }
});
