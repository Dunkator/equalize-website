import { run, record, integer, choice, fail } from './result.mjs';
import { roomsOrThrow, tasksOrThrow } from './tasks.mjs';
import { monthParts, monthLength, iso, dayOfWeek, weekdays } from './calendar.mjs';
import { workloadOrThrow } from './workload.mjs';

export const generateCleaningSchedule = input => run(() => {
  record(input, 'input');
  const { year, month } = monthParts(input.month);
  const rooms = roomsOrThrow(input.rooms);
  if (!rooms.length) fail('ROOM_REQUIRED', 'rooms', 'Choose at least one room.');
  const tasks = tasksOrThrow(input.tasks, rooms, { min: 1, max: 100 });
  if (tasks.some(task => task.roomId === null)) fail('ROOM_REQUIRED', 'tasks', 'Every cleaning task needs a room.');
  const preferred = weekdays(input.preferredWeekdays ?? [0, 1, 2, 3, 4, 5, 6], 'preferredWeekdays');
  // Stable ID order prevents display sorting from redistributing automatic weekdays.
  const ordered = tasks.map((task, i) => ({ task, recurrence: input.tasks[i].recurrence })).sort((a, b) => a.task.id < b.task.id ? -1 : a.task.id > b.task.id ? 1 : 0);
  const dates = Array.from({ length: monthLength(year, month) }, (_, i) => iso(year, month, i + 1));
  const occurrences = [], adjustments = [];
  let automaticWeeklyIndex = 0;
  for (const { task, recurrence } of ordered) {
    const path = 'tasks.' + task.id + '.recurrence';
    record(recurrence, path);
    choice(recurrence.frequency, ['daily', 'weekly', 'monthly'], path + '.frequency');
    let selected;
    if (recurrence.frequency === 'daily') {
      if (recurrence.weekdays !== undefined || recurrence.day !== undefined) fail('INVALID_RECURRENCE', path, 'Daily recurrence does not accept weekday or day overrides.');
      selected = dates;
    } else if (recurrence.frequency === 'weekly') {
      if (recurrence.day !== undefined) fail('INVALID_RECURRENCE', path, 'Weekly recurrence does not accept a monthly day.');
      const days = recurrence.weekdays === undefined ? [preferred[automaticWeeklyIndex++ % preferred.length]] : weekdays(recurrence.weekdays, path + '.weekdays');
      if (days.some(day => !preferred.includes(day))) fail('WEEKDAY_NOT_PREFERRED', path + '.weekdays', 'Weekly weekdays must be preferred cleaning days.');
      selected = dates.filter(date => days.includes(dayOfWeek(date)));
    } else {
      if (recurrence.weekdays !== undefined) fail('INVALID_RECURRENCE', path, 'Monthly recurrence does not accept weekly weekdays.');
      const requestedDay = integer(recurrence.day ?? 1, path + '.day', 1, 31);
      const clampedDay = Math.min(requestedDay, dates.length);
      const clampedDate = iso(year, month, clampedDay);
      const allowed = dates.filter(date => preferred.includes(dayOfWeek(date)));
      const scheduledDate = allowed.find(date => date >= clampedDate) ?? allowed.at(-1);
      selected = [scheduledDate];
      if (requestedDay !== clampedDay || scheduledDate !== clampedDate) adjustments.push({
        taskId: task.id, requestedDay, clampedDate, scheduledDate,
        reasons: [...(requestedDay !== clampedDay ? ['MONTH_END_CLAMP'] : []), ...(scheduledDate !== clampedDate ? ['PREFERRED_WEEKDAY'] : [])],
      });
    }
    for (const date of selected) occurrences.push({ id: task.id + '@' + date, taskId: task.id, date,
      title: task.title, category: task.category, roomId: task.roomId, note: task.note,
      estimatedMinutes: task.estimatedMinutes, frequency: recurrence.frequency });
  }
  occurrences.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.taskId < b.taskId ? -1 : a.taskId > b.taskId ? 1 : 0);
  const workload = workloadOrThrow({ occurrences, dailyLimitMinutes: input.dailyLimitMinutes === undefined ? 30 : input.dailyLimitMinutes });
  return { value: { month: input.month, preferredWeekdays: preferred, rooms, occurrences, adjustments, workload: workload.value }, warnings: workload.warnings };
});
