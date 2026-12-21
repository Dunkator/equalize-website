import { runCore, CORE_VERSIONS, warningsFrom } from '/js/adapters/run-core.js';
import { layoutWeeks } from '/js/ui/calendar.js';
import { addDays, calculateWorkload, weekday } from '../../js/core/household/index.mjs';
import { messages } from './messages.js';

export const core = (fn, ...args) => runCore(fn, args, { version: CORE_VERSIONS.household });
export const jobs = count => count + (count === 1 ? ' job' : ' jobs');
export const time = task => task.estimatedMinutes === null ? 'Time unknown' : task.estimatedMinutes + ' min';
export const detail = task => [task.category, task.room, time(task)].filter(Boolean).join(' · ');
export const range = cells => {
  const first = cells[0].label.split(' ').slice(1);
  const last = cells[6].label.split(' ').slice(1);
  if (first[2] === last[2]) {
    first.pop();
    if (first[1] === last[1]) first.pop();
  }
  return first.join(' ') + ' – ' + last.join(' ');
};

// Materialise each task row once, including dates without chores. No view
// derives an owner from display order or advances dates with the JS clock.
export function toModel(result) {
  const { members, rooms, startDate, weekStartsOn, horizonWeeks, occurrences, workload } = result.value;
  const people = new Map(members.map(({ id, name }, i) =>
    [id, { id, name, hue: (i % 8) + 1, generic: 'Person ' + (i + 1) }]));
  const roomNames = new Map(rooms.map(r => [r.id, r.name]));
  const dates = Array.from({ length: horizonWeeks * 7 }, (_, i) => core(addDays, startDate, i).value);
  const weeks = layoutWeeks({ dates, firstWeekday: core(weekday, startDate).value, weekStartsOn }).map((cells, index) => {
    const items = occurrences.filter(item => item.weekIndex === index);
    const summary = core(calculateWorkload, { occurrences: items, memberIds: [...people.keys()] });
    if (!summary.ok) throw Error('Invalid weekly workload');
    const rows = new Map();
    for (const a of result.value.assignments) {
      if (a.weekIndex === index) rows.set(a.taskId, { owner: people.get(a.assigneeId), mode: a.mode, dates: new Set() });
    }
    for (const item of items) {
      const row = rows.get(item.taskId);
      row.task ??= { ...item, room: roomNames.get(item.roomId) };
      row.dates.add(item.date);
    }
    return { cells, rows: [...rows.values()], workload: summary.value, period: range(cells), number: index + 1 };
  });
  return { weeks, people, roomNames, occurrences, workload, warnings: warningsFrom(result, messages) };
}
