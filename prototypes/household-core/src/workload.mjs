import { run, record, list, integer, id, text, duration, unique, fail } from './result.mjs';
import { civil } from './calendar.mjs';
const empty = () => ({ occurrenceCount: 0, knownMinutes: 0, missingDurationCount: 0, isComplete: true });
const add = (summary, minutes) => {
  summary.occurrenceCount++;
  if (minutes === null) { summary.missingDurationCount++; summary.isComplete = false; }
  else summary.knownMinutes += minutes;
};
export function workloadOrThrow(input) {
  record(input, 'input');
  list(input.occurrences, 'occurrences', 0, 10000);
  const memberIds = input.memberIds ?? [];
  list(memberIds, 'memberIds', 0, 20);
  memberIds.forEach((value, i) => id(value, 'memberIds[' + i + ']'));
  unique(memberIds, 'memberIds');
  const limit = input.dailyLimitMinutes === undefined || input.dailyLimitMinutes === null ? null : integer(input.dailyLimitMinutes, 'dailyLimitMinutes', 1, 1440);
  const byMember = new Map(memberIds.map(memberId => [memberId, { memberId, ...empty() }]));
  const byDate = new Map(), total = empty(), ids = [], taskDates = [];
  for (const [i, occurrence] of input.occurrences.entries()) {
    const path = 'occurrences[' + i + ']';
    record(occurrence, path);
    ids.push(text(occurrence.id, path + '.id', 400));
    id(occurrence.taskId, path + '.taskId');
    civil(occurrence.date, path + '.date');
    taskDates.push(JSON.stringify([occurrence.taskId, occurrence.date]));
    const minutes = duration(occurrence.estimatedMinutes, path + '.estimatedMinutes');
    if (!byDate.has(occurrence.date)) byDate.set(occurrence.date, { date: occurrence.date, ...empty() });
    add(total, minutes);
    add(byDate.get(occurrence.date), minutes);
    if (occurrence.assigneeId !== undefined && occurrence.assigneeId !== null) {
      if (!byMember.has(occurrence.assigneeId)) fail('UNKNOWN_MEMBER', path + '.assigneeId', 'Unknown assignee.');
      add(byMember.get(occurrence.assigneeId), minutes);
    }
  }
  unique(ids, 'occurrences', 'DUPLICATE_OCCURRENCE');
  unique(taskDates, 'occurrences', 'DUPLICATE_TASK_DATE');
  const dates = [...byDate.values()].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  const warnings = [];
  if (!total.isComplete) warnings.push({ code: 'INCOMPLETE_ESTIMATES', path: 'occurrences', missingDurationCount: total.missingDurationCount, message: 'Time totals cover only occurrences with estimates.' });
  if (limit !== null) for (const day of dates) if (day.knownMinutes > limit) warnings.push({
    code: 'TIME_GUIDE_EXCEEDED', path: 'dailyLimitMinutes', date: day.date, knownMinutes: day.knownMinutes,
    limitMinutes: limit, overByMinutes: day.knownMinutes - limit, isComplete: day.isComplete,
    message: 'Known estimated minutes exceed the daily guide; no tasks were removed.',
  });
  return { value: { total, byDate: dates, byMember: [...byMember.values()] }, warnings };
}
export const calculateWorkload = input => run(() => workloadOrThrow(input));
