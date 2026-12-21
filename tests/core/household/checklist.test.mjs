import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../../../src/js/core/household/index.mjs';
import { value, invalid, task, rooms, freeze } from './helpers.mjs';

test('catalogue has all 49 approved suggestions and independent editable copies', () => {
  const first = value(core.getCatalogue());
  assert.equal(first.length, 49);
  assert.equal(new Set(first.map(task => task.id)).size, 49);
  assert.equal(first[0].title, 'Wash dishes');
  assert.equal(first.at(-1).title, 'Organise household events');
  assert.deepEqual(Object.values(Object.groupBy(first, task => task.category)).map(group => group.length), [6, 6, 5, 5, 5, 5, 6, 4, 3, 4]);
  first[0].title = 'Edited';
  assert.equal(value(core.getCatalogue())[0].title, 'Wash dishes');
  assert.equal(value(core.getSupplementarySuggestions())[0].title, 'Clean bathroom');
});

test('D3: Food & shopping keeps the five catalogue IDs in the checklist and print model', () => {
  const tasks = value(core.getPreset('all'));
  const checklist = value(core.createChecklist({ tasks }));
  const expectedIds = [1, 2, 3, 4, 5].map(n => 'catalogue-food-' + n);
  for (const model of [checklist, value(core.getChecklistPrintModel(checklist))]) {
    const group = model.groups.find(group => group.key === 'food & shopping');
    assert.equal(group.label, 'Food & shopping');
    assert.deepEqual(group.items.map(item => item.id), expectedIds);
    assert.deepEqual(group.items.map(item => item.sourceId), expectedIds);
  }
});

test('K1: essential preset is a 12-item idempotent union that preserves edits', () => {
  const once = value(core.applyChecklistPreset({ tasks: [] }));
  assert.equal(once.length, 12);
  once[0].title = 'Our dish routine';
  const twice = value(core.applyChecklistPreset({ tasks: once }));
  assert.equal(twice.length, 12);
  assert.equal(twice[0].title, 'Our dish routine');
  assert.equal(value(core.getPreset('all')).length, 49);
  invalid(core.getPreset('unknown'), 'INVALID_CHOICE');
});

test('K2: two catalogue tasks plus a custom task create three items', () => {
  const selected = value(core.getCatalogue()).slice(0, 2);
  const state = value(core.createChecklist({ tasks: [...selected, task('custom')] }));
  assert.deepEqual(state.counts, { total: 3, completed: 0 });
});

test('K3: duplicate normalised custom titles in the same room are rejected', () => {
  invalid(core.createChecklist({ rooms, tasks: [
    task('one', { title: ' Clean   mirror ', roomId: 'room1' }),
    task('two', { title: 'clean mirror', roomId: 'room1' }),
  ] }), 'DUPLICATE_TASK');
  invalid(core.validateTasks({ tasks: [task('one', { title: 'Café' }), task('two', { title: 'Cafe\u0301' })] }), 'DUPLICATE_TASK');
});

test('K4: the same task in different rooms is valid, including shared catalogue source', () => {
  const tasks = rooms.map(room => task(room.id, { title: 'Clean mirror', sourceId: 'mirror', roomId: room.id }));
  assert.equal(value(core.createChecklist({ rooms, tasks })).counts.total, 2);
});

test('K5: a filtered view cannot deselect items in immutable checklist state', () => {
  const state = freeze(value(core.createChecklist({ tasks: [task('one'), task('two')] })));
  const displayed = state.items.filter(item => item.id === 'one');
  assert.equal(displayed.length, 1);
  assert.equal(value(core.regroupChecklist(state, 'room')).counts.total, 2);
});

test('K6: regroup and reorder preserve completion by stable ID', () => {
  let state = value(core.createChecklist({ tasks: [task('one'), task('two'), task('three')] }));
  state = value(core.setChecklistCompletion(state, 'two', true));
  state = value(core.regroupChecklist(state, 'room'));
  assert.deepEqual(state.counts, { total: 3, completed: 1 });
  state = value(core.updateChecklist({ checklist: state, tasks: [...state.items].reverse().map(item => ({ ...item, title: item.title + ' edited' })) }));
  assert.equal(state.items.find(item => item.id === 'two').completed, true);
  assert.deepEqual(state.counts, { total: 3, completed: 1 });
});

test('K7: print model clears ticks by default and optionally preserves them', () => {
  let state = value(core.createChecklist({ tasks: [task('one'), task('two'), task('three')] }));
  state = freeze(value(core.setChecklistCompletion(state, 'two', true)));
  assert.deepEqual(value(core.getChecklistPrintModel(state)).items.map(item => item.completed), [false, false, false]);
  assert.deepEqual(value(core.getChecklistPrintModel(state, true)).items.map(item => item.completed), [false, true, false]);
  assert.equal(state.counts.completed, 1);
});

test('K8: empty selection cannot build; resetting ticks preserves tasks', () => {
  invalid(core.createChecklist({ tasks: [] }), 'INVALID_LIST');
  let state = value(core.createChecklist({ tasks: [task('one')] }));
  state = value(core.setChecklistCompletion(state, 'one', true));
  assert.deepEqual(value(core.resetChecklistCompletion(state)).counts, { total: 1, completed: 0 });
});

test('completion updates validate identities and do not resurrect removed ticks', () => {
  let state = value(core.createChecklist({ tasks: [task('one'), task('two')] }));
  invalid(core.setChecklistCompletion(state, 'absent', true), 'UNKNOWN_TASK');
  invalid(core.setChecklistCompletion(state, 'one', 'true'), 'INVALID_COMPLETION');
  invalid(core.createChecklist({ tasks: [task('one')], completedTaskIds: ['absent'] }), 'UNKNOWN_TASK');
  state = value(core.setChecklistCompletion(state, 'one', true));
  state = value(core.updateChecklist({ checklist: state, tasks: [task('two'), task('new')] }));
  assert.deepEqual(state.counts, { total: 2, completed: 0 });
});

test('task identities remain stable through naming and grouping; allocator is pure', () => {
  const state = freeze(value(core.createIdentityState()));
  const first = value(core.allocateIdentity(state, 'task'));
  assert.deepEqual(first, { id: 'task-1', index: 0, state: { nextTask: 2, nextMember: 1, nextRoom: 1 } });
  const second = value(core.allocateIdentity(first.state, 'task'));
  assert.equal(second.id, 'task-2');
  assert.equal(value(core.allocateIdentity(second.state, 'member')).id, 'member-1');
  assert.equal(state.nextTask, 1);
  const groups = value(core.groupTasks({ tasks: [task('stable', { title: 'Renamed' })] }));
  assert.equal(groups[0].items[0].id, 'stable');
  invalid(core.allocateIdentity({ ...state, nextTask: 0 }, 'task'));
  invalid(core.allocateIdentity(state, 'bad'));
});

test('duplicate IDs/sources, unknown rooms and invalid labels are rejected', () => {
  invalid(core.validateTasks({ tasks: [task('same'), task('same', { title: 'Different' })] }), 'DUPLICATE_ID');
  invalid(core.validateTasks({ tasks: [task('one', { sourceId: 'source' }), task('two', { sourceId: 'source' })] }), 'DUPLICATE_SOURCE');
  invalid(core.validateTasks({ tasks: [task('one', { roomId: 'missing' })] }), 'UNKNOWN_ROOM');
  for (const edit of [{ title: '' }, { title: 'a'.repeat(101) }, { category: '' }, { note: 'a'.repeat(241) }, { estimatedMinutes: 0 }, { estimatedMinutes: 481 }, { estimatedMinutes: 1.5 }]) {
    invalid(core.validateTasks({ tasks: [task('one', edit)] }));
  }
  invalid(core.validateTasks({ tasks: Array.from({ length: 201 }, (_, i) => task('t' + i)) }));
});

test('labels are retained as literal data and never interpreted', () => {
  const state = value(core.createChecklist({ tasks: [task('literal', { title: '<img onerror=alert(1)>', note: '=HYPERLINK("x")' })] }));
  assert.equal(state.items[0].title, '<img onerror=alert(1)>');
  assert.equal(state.items[0].note, '=HYPERLINK("x")');
});

test('malformed or sparse checklist inputs return typed validation errors', () => {
  for (const input of [null, [], {}, { tasks: null }, { tasks: [null] }, { tasks: new Array(2) }]) invalid(core.createChecklist(input));
  invalid(core.regroupChecklist({}, 'room'));
  invalid(core.getChecklistPrintModel({}, false));
});
