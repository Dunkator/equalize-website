// Screen month calendar (D-6, approved 21 December 2026). Opt-in: import it
// only on a page that shows a calendar (cleaning schedule, bill tracker, chore
// chart), like print-blocks.js and shares.js.
//
// The agenda list stays the primary view (W04 §5, §7.3). The calendar is a
// display-only enhancement that repeats entries already in the agenda:
//
// - It holds text only, and never a control. Paid toggles, filters and edits
//   live in the agenda.
// - It sits in a native <details> disclosure (`calendarView` macro), inside a
//   labelled, focusable scroll region. It is open by default on wide screens
//   and closed below 48rem, where the agenda carries the page.
// - Every state (today, paid, overdue, moved) is in words, never colour alone.
//
// It does no date arithmetic. The tool gets its dates and the weekday of the
// first one from its core (household `datesInMonth` and `weekday`, Monday = 0
// to Sunday = 6), so dates and recurrence stay in the cores. layoutWeeks only
// places those dates into rows of seven.
//
//   const weeks = layoutWeeks({ dates, firstWeekday, weekStartsOn });
//   renderCalendar(table, { weekdays: weekdayNames(weekStartsOn), weeks: weeks.map(addItems), today });
//
// The same weeks feed the print month grid: p.month({ weekdays, weeks }) reads
// day, out and weekend, which layoutWeeks supplies.

import { h, append, clear } from './dom.js';

const NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const WIDE = '(min-width: 48rem)';

const weekdayIndex = (value, name) => {
  if (!Number.isInteger(value) || value < 0 || value > 6) throw new RangeError(`calendar: ${name} must be 0 (Monday) to 6 (Sunday)`);
  return value;
};

/**
 * Column headings from the week start (0 = Monday, the UK default; 6 =
 * Sunday, the US default): [{ index, label, short, weekend }].
 */
export function weekdayNames(weekStartsOn = 0) {
  weekdayIndex(weekStartsOn, 'weekStartsOn');
  return Array.from({ length: 7 }, (_, i) => {
    const index = (weekStartsOn + i) % 7;
    return { index, label: NAMES[index], short: NAMES[index].slice(0, 3), weekend: index >= 5 };
  });
}

/** "Friday 5 March 2027" from an ISO date and its weekday (0 = Monday). Display text only. */
export function longDate(date, weekdayOfDate) {
  const m = ISO.exec(date);
  if (!m) throw new RangeError('calendar: dates must be YYYY-MM-DD');
  return `${NAMES[weekdayIndex(weekdayOfDate, 'weekday')]} ${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

/**
 * Places consecutive dates (a month, or a run of weeks) into rows of seven.
 *   dates:        consecutive ISO dates from the core, in order
 *   firstWeekday: the core's weekday of dates[0] (0 = Monday … 6 = Sunday)
 *   weekStartsOn: the first column (0 = Monday … 6 = Sunday)
 * Returns weeks: [[cell × 7]]. A date cell is { date, day, weekday, weekend,
 * label, out: false }; a padding cell is { out: true, weekday, weekend }.
 * Rows are only as many as the dates need (four to six for a month).
 */
export function layoutWeeks({ dates, firstWeekday, weekStartsOn = 0 }) {
  if (!Array.isArray(dates) || dates.length === 0) throw new RangeError('calendar: dates must be a non-empty list');
  weekdayIndex(firstWeekday, 'firstWeekday');
  weekdayIndex(weekStartsOn, 'weekStartsOn');
  const lead = (firstWeekday - weekStartsOn + 7) % 7;
  const total = Math.ceil((lead + dates.length) / 7) * 7;
  const weeks = [];
  for (let slot = 0; slot < total; slot++) {
    const weekday = (weekStartsOn + slot) % 7;
    const at = slot - lead;
    const base = { weekday, weekend: weekday >= 5 };
    let cell;
    if (at < 0 || at >= dates.length) cell = { ...base, out: true };
    else {
      const m = ISO.exec(dates[at]);
      if (!m) throw new RangeError('calendar: dates must be YYYY-MM-DD');
      cell = { ...base, out: false, date: dates[at], day: Number(m[3]), label: longDate(dates[at], weekday) };
    }
    if (slot % 7 === 0) weeks.push([]);
    weeks[weeks.length - 1].push(cell);
  }
  return weeks;
}

/**
 * Fills a calendarView table. Text only.
 *   weekdays: weekdayNames(weekStartsOn)
 *   weeks:    layoutWeeks(...) cells, each optionally with
 *             items: [{ text, note, hue, tone }]
 *               text  the entry, as in the agenda ("Rent £950.00")
 *               note  optional status words ("Paid", "Overdue", "Moved from the 31st")
 *               hue   optional person colour 1–8 (a stripe; the name is in the text)
 *               tone  optional 'done' | 'alert' (styling only; the note says it in words)
 *   today:    optional ISO date, marked "Today" in words
 *   maxItems: entries shown per day before "n more in the list" (default 4)
 *   caption:  optional replacement caption text (for example the month and year)
 */
export function renderCalendar(table, { weekdays, weeks, today = null, maxItems = 4, caption = null }) {
  if (caption !== null && table.caption) table.caption.textContent = caption;
  const head = table.tHead.rows[0];
  clear(head);
  append(head, weekdays.map(d => h('th', { scope: 'col', class: d.weekend ? 'cal__we' : null },
    h('span', { class: 'cal__wd', 'aria-hidden': 'true', text: d.short }), h('span', { class: 'sr-only', text: d.label }))));
  const body = clear(table.tBodies[0]);
  for (const week of weeks) {
    body.append(h('tr', {}, week.map(cell => {
      if (cell.out) return h('td', { class: 'cal__out' + (cell.weekend ? ' cal__we' : '') });
      const items = cell.items || [];
      const shown = items.slice(0, Math.max(1, maxItems));
      const hidden = items.length - shown.length;
      const isToday = today === cell.date;
      const classes = ['cal__day', cell.weekend && 'cal__we', isToday && 'cal__today', items.length && 'cal__busy'].filter(Boolean).join(' ');
      return h('td', { class: classes, dataset: { date: cell.date } },
        h('span', { class: 'cal__num' },
          h('span', { 'aria-hidden': 'true', text: cell.day }),
          h('span', { class: 'sr-only', text: cell.label || cell.date }),
          isToday ? h('span', { class: 'cal__tag', text: 'Today' }) : null),
        items.length ? h('ul', { class: 'cal__items' },
          shown.map(item => h('li', { class: [item.hue >= 1 && item.hue <= 8 ? 'cal__item mc-' + item.hue : 'cal__item', item.tone === 'done' && 'cal__item--done', item.tone === 'alert' && 'cal__item--alert'].filter(Boolean).join(' ') },
            h('span', { text: item.text }),
            item.note ? h('span', { class: 'cal__note', text: item.note }) : null)),
          hidden > 0 ? h('li', { class: 'cal__more', text: `${hidden} more in the list` }) : null) : null);
    })));
  }
  return table;
}

/**
 * Opens a calendarView disclosure on wide screens the first time it is shown,
 * unless the visitor has already opened or closed it. Call after each render;
 * it never overrides a visitor's choice.
 */
export function revealCalendar(details) {
  if (!details || details.dataset.calendarTouched) return details;
  if (!details.dataset.calendarWired) {
    details.dataset.calendarWired = '1';
    details.querySelector('summary')?.addEventListener('click', () => { details.dataset.calendarTouched = '1'; });
  }
  if (typeof matchMedia === 'function' && matchMedia(WIDE).matches) details.open = true;
  return details;
}
