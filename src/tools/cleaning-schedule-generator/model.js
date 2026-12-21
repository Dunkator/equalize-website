import { runCore, CORE_VERSIONS } from '/js/adapters/run-core.js';
import { datesInMonth, weekday, calculateWorkload } from '../../js/core/household/index.mjs';
import { layoutWeeks } from '/js/ui/calendar.js';
import { months, explain } from './text.js';

export const core = (fn, input) => runCore(fn, [input], { version: CORE_VERSIONS.household });

// Derived views only. The core supplies all dates, allocations, time totals
// (including those for each printed week), adjustments and warnings.
export function toModel({ value, warnings }, guide) {
  const { month, rooms, occurrences, workload, adjustments } = value;
  const dates = core(datesInMonth, month).value;
  const firstWeekday = core(weekday, dates[0]).value;
  const weeks = layoutWeeks({ dates, firstWeekday, weekStartsOn: 0 });
  const days = weeks.flat().filter(c => !c.out);
  const cells = new Map(days.map(c => [c.date, c]));
  const names = new Map(rooms.map(r => [r.id, r.name]));
  const jobs = occurrences.map(item => ({ ...item, room: names.get(item.roomId) }));
  const tasks = new Map();
  for (const job of jobs) {
    if (!tasks.has(job.taskId)) tasks.set(job.taskId, { ...job, dates: [] });
    tasks.get(job.taskId).dates.push(cells.get(job.date));
  }
  const over = warnings.filter(w => w.code === 'TIME_GUIDE_EXCEEDED');
  for (const day of days) {
    day.jobs = jobs.filter(job => job.date === day.date);
    day.time = workload.byDate.find(d => d.date === day.date);
    day.warning = over.find(w => w.date === day.date);
  }
  const measure = occurrences => core(calculateWorkload, { occurrences }).value.total;
  const weekly = weeks.map(week => {
    const inMonth = week.filter(c => !c.out);
    const first = inMonth[0].day;
    const last = inMonth.at(-1).day;
    return { label: first === last ? String(first) : first + '–' + last, time: measure(inMonth.flatMap(c => c.jobs)) };
  });
  return {
    label: months[Number(month.slice(5)) - 1] + ' ' + month.slice(0, 4),
    weeks, days, jobs, tasks: [...tasks.values()], rooms, weekly, guide,
    over: days.filter(day => day.warning), time: workload.total,
    daily: measure(days[0].jobs.filter(j => j.frequency === 'daily')),
    changes: adjustments.map(a => explain(a, tasks.get(a.taskId), cells))
  };
}
