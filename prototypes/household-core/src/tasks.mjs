import { run, record, list, id, text, key, unique, integer, duration, choice, fail } from './result.mjs';

export function roomsOrThrow(input = []) {
  list(input, 'rooms', 0, 20);
  const rooms = input.map((room, i) => {
    record(room, 'rooms[' + i + ']');
    return { id: id(room.id, 'rooms[' + i + '].id'), name: text(room.name, 'rooms[' + i + '].name', 40) };
  });
  unique(rooms.map(room => room.id), 'rooms');
  unique(rooms.map(room => key(room.name)), 'rooms', 'DUPLICATE_ROOM_NAME');
  return rooms;
}
export function tasksOrThrow(input, rooms = [], { min = 0, max = 200 } = {}) {
  list(input, 'tasks', min, max);
  const roomIds = new Set(rooms.map(room => room.id));
  const tasks = input.map((task, i) => {
    const path = 'tasks[' + i + ']';
    record(task, path);
    const roomId = task.roomId === undefined || task.roomId === null ? null : id(task.roomId, path + '.roomId');
    if (roomId !== null && !roomIds.has(roomId)) fail('UNKNOWN_ROOM', path + '.roomId', 'Choose an existing room.');
    return {
      id: id(task.id, path + '.id'),
      sourceId: task.sourceId === undefined || task.sourceId === null ? null : id(task.sourceId, path + '.sourceId'),
      title: text(task.title, path + '.title', 100),
      category: text(task.category, path + '.category', 60),
      roomId,
      note: text(task.note === undefined ? '' : task.note, path + '.note', 240, true),
      estimatedMinutes: duration(task.estimatedMinutes, path + '.estimatedMinutes'),
    };
  });
  unique(tasks.map(task => task.id), 'tasks');
  unique(tasks.map(task => JSON.stringify([task.roomId, key(task.title)])), 'tasks', 'DUPLICATE_TASK');
  unique(tasks.filter(task => task.sourceId !== null).map(task => JSON.stringify([task.roomId, task.sourceId])), 'tasks', 'DUPLICATE_SOURCE');
  return tasks;
}
export function membersOrThrow(input) {
  list(input, 'members', 1, 20);
  const members = input.map((member, i) => {
    const path = 'members[' + i + ']';
    record(member, path);
    return { id: id(member.id, path + '.id'), name: text(member.name, path + '.name', 40), creationIndex: integer(member.creationIndex, path + '.creationIndex', 0, 1000000) };
  });
  unique(members.map(member => member.id), 'members');
  unique(members.map(member => key(member.name)), 'members', 'DUPLICATE_MEMBER_NAME');
  unique(members.map(member => member.creationIndex), 'members', 'DUPLICATE_CREATION_INDEX');
  return members.sort((a, b) => a.creationIndex - b.creationIndex);
}
export function groupsOrThrow(tasks, rooms, groupBy = 'category') {
  choice(groupBy, ['category', 'room'], 'groupBy');
  const groups = new Map();
  const roomNames = new Map(rooms.map(room => [room.id, room.name]));
  for (const task of tasks) {
    const groupKey = groupBy === 'category' ? key(task.category) : task.roomId;
    if (!groups.has(groupKey)) groups.set(groupKey, { key: groupKey, label: groupBy === 'category' ? task.category : (roomNames.get(task.roomId) ?? 'No room'), items: [] });
    groups.get(groupKey).items.push({ ...task });
  }
  return [...groups.values()];
}
export const validateTasks = input => run(() => {
  record(input, 'input');
  const rooms = roomsOrThrow(input.rooms);
  return { value: tasksOrThrow(input.tasks, rooms) };
});
export const validateMembers = members => run(() => ({ value: membersOrThrow(members) }));
export const groupTasks = input => run(() => {
  record(input, 'input');
  const rooms = roomsOrThrow(input.rooms);
  return { value: groupsOrThrow(tasksOrThrow(input.tasks, rooms), rooms, input.groupBy) };
});
export const createIdentityState = () => run(() => ({ value: { nextTask: 1, nextMember: 1, nextRoom: 1 } }));
export const allocateIdentity = (state, kind) => run(() => {
  record(state, 'state');
  choice(kind, ['task', 'member', 'room'], 'kind');
  const copy = {};
  for (const field of ['nextTask', 'nextMember', 'nextRoom']) copy[field] = integer(state[field], 'state.' + field, 1, 1000000);
  const field = { task: 'nextTask', member: 'nextMember', room: 'nextRoom' }[kind];
  if (copy[field] === 1000000) fail('IDENTITY_LIMIT', 'state.' + field, 'Identity sequence exhausted.');
  const sequence = copy[field]++;
  return { value: { id: kind + '-' + sequence, index: sequence - 1, state: copy } };
});
