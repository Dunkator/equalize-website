import { run, record, list, integer, choice, unique, id, fail } from './result.mjs';
import { roomsOrThrow, tasksOrThrow, membersOrThrow } from './tasks.mjs';
import { civil, dayOfWeek, shift, weekdays } from './calendar.mjs';
import { workloadOrThrow } from './workload.mjs';

export const generateChoreChart = input => run(() => {
  record(input, 'input');
  const members = membersOrThrow(input.members);
  const rooms = roomsOrThrow(input.rooms);
  const tasks = tasksOrThrow(input.tasks, rooms, { min: 1, max: 100 });
  civil(input.startDate, 'startDate');
  const weekStartsOn = integer(input.weekStartsOn ?? 0, 'weekStartsOn', 0, 6);
  if (dayOfWeek(input.startDate) !== weekStartsOn) fail('START_NOT_WEEK_BOUNDARY', 'startDate', 'Use the selected week-start date.');
  const horizonWeeks = choice(input.horizonWeeks ?? 4, [1, 2, 4], 'horizonWeeks');
  const mode = choice(input.mode ?? 'rotating', ['rotating', 'fixed'], 'mode');
  shift(input.startDate, horizonWeeks * 7 - 1); // Validate the entire output range first.
  const memberIds = new Set(members.map(member => member.id));
  const configured = tasks.map((task, i) => {
    const raw = input.tasks[i], path = 'tasks[' + i + ']';
    const assignmentIndex = integer(raw.assignmentIndex, path + '.assignmentIndex', 0, 1000000);
    const days = weekdays(raw.weekdays, path + '.weekdays');
    const requested = raw.eligibleMemberIds === undefined ? members.map(member => member.id) : raw.eligibleMemberIds;
    list(requested, path + '.eligibleMemberIds', 1, 20);
    requested.forEach((memberId, j) => id(memberId, path + '.eligibleMemberIds[' + j + ']'));
    unique(requested, path + '.eligibleMemberIds');
    if (requested.some(memberId => !memberIds.has(memberId))) fail('UNKNOWN_MEMBER', path + '.eligibleMemberIds', 'Eligibility references an unknown member.');
    const eligible = members.filter(member => requested.includes(member.id)).map(member => member.id);
    const fixedMemberId = raw.fixedMemberId === undefined || raw.fixedMemberId === null ? null : id(raw.fixedMemberId, path + '.fixedMemberId');
    if (fixedMemberId !== null && !eligible.includes(fixedMemberId)) fail('INELIGIBLE_ASSIGNEE', path + '.fixedMemberId', 'Fixed assignee must be eligible.');
    return { task, assignmentIndex, days, eligible, fixedMemberId };
  });
  unique(configured.map(task => task.assignmentIndex), 'tasks', 'DUPLICATE_ASSIGNMENT_INDEX');
  configured.sort((a, b) => a.assignmentIndex - b.assignmentIndex);
  const occurrences = [], assignments = [];
  for (let weekIndex = 0; weekIndex < horizonWeeks; weekIndex++) {
    for (const { task, assignmentIndex, days, eligible, fixedMemberId } of configured) {
      const assigneeId = fixedMemberId ?? eligible[(assignmentIndex + (mode === 'rotating' ? weekIndex : 0)) % eligible.length];
      const assignmentMode = fixedMemberId !== null || mode === 'fixed' ? 'fixed' : 'rotating';
      assignments.push({ taskId: task.id, weekIndex, assigneeId, mode: assignmentMode });
      for (let offset = 0; offset < 7; offset++) {
        const date = shift(input.startDate, weekIndex * 7 + offset);
        if (days.includes(dayOfWeek(date))) occurrences.push({
          id: task.id + '@' + date, taskId: task.id, date, weekIndex, assigneeId, assignmentMode,
          title: task.title, category: task.category, roomId: task.roomId, note: task.note, estimatedMinutes: task.estimatedMinutes,
        });
      }
    }
  }
  const order = new Map(configured.map(task => [task.task.id, task.assignmentIndex]));
  occurrences.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : order.get(a.taskId) - order.get(b.taskId));
  const workload = workloadOrThrow({ occurrences, memberIds: members.map(member => member.id) });
  return { value: { startDate: input.startDate, weekStartsOn, horizonWeeks, members, rooms, assignments, occurrences, workload: workload.value }, warnings: workload.warnings };
});
