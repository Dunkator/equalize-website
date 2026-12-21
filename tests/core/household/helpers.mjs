import assert from 'node:assert/strict';
export function value(result) { assert.equal(result.ok, true, JSON.stringify(result)); return result.value; }
export function invalid(result, code) {
  assert.equal(result.ok, false, JSON.stringify(result));
  assert.equal(result.version, 'household-core/1');
  assert.ok(result.errors[0].path);
  if (code) assert.equal(result.errors[0].code, code);
}
export const task = (id, extra = {}) => ({ id, title: 'Task ' + id, category: 'Home', estimatedMinutes: 10, ...extra });
export const rooms = [{ id: 'room1', name: 'Kitchen' }, { id: 'room2', name: 'Bathroom' }];
export const members = [
  { id: 'a', name: 'A', creationIndex: 0 },
  { id: 'b', name: 'B', creationIndex: 1 },
  { id: 'c', name: 'C', creationIndex: 2 },
];
export const cleanTask = (id, frequency = 'daily', extra = {}) => task(id, { roomId: 'room1', recurrence: { frequency }, ...extra });
export const choreTask = (id, assignmentIndex = 0, extra = {}) => task(id, { assignmentIndex, weekdays: [0], ...extra });
export function freeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) freeze(child);
  }
  return value;
}
