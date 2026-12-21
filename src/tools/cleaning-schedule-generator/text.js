import { weekdayNames } from '/js/ui/calendar.js';

export const weekdays = weekdayNames();
export const months = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];
export const frequency = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' };
export const count = (n, item) => n + ' ' + item + (n === 1 ? '' : 's');
export const estimate = n => n === null ? 'Time unknown' : n + ' min';
export const total = t => estimate(t.knownMinutes) + (t.isComplete ? '' : ' known');
export const shortDate = cell => weekdays[cell.weekday].short + ' ' + cell.day;
export const rule = 'Daily routines happen every day, including days you leave unticked.';
export const retained = 'Nothing was moved or removed to fit the guide.';
export const missing = n => count(n, 'job') + (n === 1 ? ' has' : ' have') + ' no estimate. Totals include known minutes only.';

export function pattern(r) {
  if (r.frequency === 'weekly') return 'Weekly · ' + (r.weekdays?.map(d => weekdays[d].short).join(', ') || 'Automatic');
  return r.frequency === 'monthly' ? 'Monthly · Day ' + r.day : 'Daily';
}

export function explain(change, task, cells) {
  const first = cells.get(change.clampedDate).label;
  const final = cells.get(change.scheduledDate).label;
  const parts = [];
  if (change.reasons.includes('MONTH_END_CLAMP')) parts.push('Day ' + change.requestedDay + ' falls beyond the end of this month, so we started at ' + first + '.');
  if (change.reasons.includes('PREFERRED_WEEKDAY')) parts.push('We moved the job to ' + final + ' because ' + first + ' was outside your selected days for monthly jobs.');
  return task.title + ' (' + task.room + '). ' + parts.join(' ');
}
