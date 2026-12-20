import { run, record, list, unique, id, fail, choice } from './result.mjs';
import { roomsOrThrow, tasksOrThrow, groupsOrThrow } from './tasks.mjs';
import { presetTasks } from './catalogue.mjs';

function build(tasks, rooms, groupBy, completedIds = []) {
  choice(groupBy, ['category', 'room'], 'groupBy');
  list(completedIds, 'completedTaskIds');
  completedIds.forEach((value, i) => id(value, 'completedTaskIds[' + i + ']'));
  unique(completedIds, 'completedTaskIds');
  const ids = new Set(tasks.map(task => task.id));
  if (completedIds.some(value => !ids.has(value))) fail('UNKNOWN_TASK', 'completedTaskIds', 'Completed task is not selected.');
  const completed = new Set(completedIds);
  const items = tasks.map(task => ({ ...task, completed: completed.has(task.id) }));
  return { items, rooms: rooms.map(room => ({ ...room })), groupBy, groups: groupsOrThrow(items, rooms, groupBy),
    counts: { total: items.length, completed: completed.size } };
}
function read(checklist) {
  record(checklist, 'checklist');
  const rooms = roomsOrThrow(checklist.rooms);
  const tasks = tasksOrThrow(checklist.items, rooms, { min: 1 });
  checklist.items.forEach((item, i) => {
    if (typeof item.completed !== 'boolean') fail('INVALID_COMPLETION', 'checklist.items[' + i + '].completed', 'Expected a boolean.');
  });
  return build(tasks, rooms, checklist.groupBy, checklist.items.filter(item => item.completed).map(item => item.id));
}
export const createChecklist = input => run(() => {
  record(input, 'input');
  const rooms = roomsOrThrow(input.rooms);
  return { value: build(tasksOrThrow(input.tasks, rooms, { min: 1 }), rooms, input.groupBy ?? 'category', input.completedTaskIds ?? []) };
});
export const applyChecklistPreset = input => run(() => {
  record(input, 'input');
  const rooms = roomsOrThrow(input.rooms);
  const tasks = tasksOrThrow(input.tasks, rooms);
  for (const task of presetTasks(input.presetId ?? 'essentials')) {
    if (tasks.some(existing => existing.id === task.id || (existing.sourceId === task.sourceId && existing.roomId === task.roomId))) continue;
    tasks.push(task);
  }
  return { value: tasksOrThrow(tasks, rooms) };
});
export const setChecklistCompletion = (checklist, taskId, completed) => run(() => {
  const state = read(checklist);
  id(taskId, 'taskId');
  if (typeof completed !== 'boolean') fail('INVALID_COMPLETION', 'completed', 'Expected a boolean.');
  if (!state.items.some(item => item.id === taskId)) fail('UNKNOWN_TASK', 'taskId', 'Task is not selected.');
  const selected = state.items.filter(item => item.id === taskId ? completed : item.completed).map(item => item.id);
  return { value: build(state.items, state.rooms, state.groupBy, selected) };
});
export const resetChecklistCompletion = checklist => run(() => {
  const state = read(checklist);
  return { value: build(state.items, state.rooms, state.groupBy) };
});
export const regroupChecklist = (checklist, groupBy) => run(() => {
  const state = read(checklist);
  return { value: build(state.items, state.rooms, groupBy, state.items.filter(item => item.completed).map(item => item.id)) };
});
export const updateChecklist = input => run(() => {
  record(input, 'input');
  const state = read(input.checklist);
  const rooms = roomsOrThrow(input.rooms ?? state.rooms);
  const tasks = tasksOrThrow(input.tasks, rooms, { min: 1 });
  const ids = new Set(tasks.map(task => task.id));
  return { value: build(tasks, rooms, input.groupBy ?? state.groupBy, state.items.filter(item => item.completed && ids.has(item.id)).map(item => item.id)) };
});
export const getChecklistPrintModel = (checklist, includeCompleted = false) => run(() => {
  if (typeof includeCompleted !== 'boolean') fail('INVALID_COMPLETION', 'includeCompleted', 'Expected a boolean.');
  const state = read(checklist);
  return { value: build(state.items, state.rooms, state.groupBy, includeCompleted ? state.items.filter(item => item.completed).map(item => item.id) : []) };
});
