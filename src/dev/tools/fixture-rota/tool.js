// Calendar fixture (D-6): the screen month calendar beside the agenda, filled
// from the household core's dates. It exercises js/ui/calendar.js in the
// browser suites (axe, reflow, keyboard, tests/e2e/framework/calendar.spec.cjs).
// Sample entries only; no controller, no exports.
import '/js/ui/site.js';
import { $, h, clear } from '/js/ui/dom.js';
import { datesInMonth, weekday } from '/js/core/household/index.mjs';
import { weekdayNames, layoutWeeks, renderCalendar, revealCalendar } from '/js/ui/calendar.js';

// Sample entries by day of the month: dense on the 15th to show "n more in the list".
const SAMPLE = {
  1: [{ text: 'Rent £950.00', note: 'Paid', tone: 'done' }],
  3: [{ text: 'Vacuum living room', hue: 2 }],
  8: [{ text: 'Council tax £142.00', note: 'Overdue', tone: 'alert' }],
  15: ['Wipe worktops', 'Clean hob', 'Clean bathroom', 'Dust shelves', 'Water plants', 'Change bedding'].map((text, i) => ({ text, hue: (i % 8) + 1 })),
  28: [{ text: 'Streaming £10.99' }],
  30: [{ text: 'Broadband £30.00', note: 'Moved from the 31st' }]
};

const value = result => { if (!result.ok) throw new Error('fixture: core rejected the sample'); return result.value; };

function render() {
  const month = $('#f-month').value;
  const weekStartsOn = Number($('#f-week-start').value);
  const dates = value(datesInMonth(month));
  const weeks = layoutWeeks({ dates, firstWeekday: value(weekday(dates[0])), weekStartsOn })
    .map(week => week.map(cell => (cell.out ? cell : { ...cell, items: SAMPLE[cell.day] || [] })));
  const today = dates[9];

  const agenda = clear($('#result-agenda'));
  for (const cell of weeks.flat()) {
    for (const item of cell.items || []) {
      agenda.append(h('li', {}, h('span', { class: 'agenda__date', text: cell.label + (cell.date === today ? ' (today)' : '') }),
        item.text, item.note ? ` (${item.note})` : null));
    }
  }
  const caption = `Sample month, ${dates[0].slice(0, 7)}`;
  renderCalendar($('#result-calendar'), { weekdays: weekdayNames(weekStartsOn), weeks, today, caption });
  revealCalendar($('[data-calendar-view]'));
  $('#result').hidden = false;
}

$('#workspace').hidden = false;
$('#f-month').addEventListener('change', render);
$('#f-week-start').addEventListener('change', render);
$('#workspace').addEventListener('submit', event => { event.preventDefault(); render(); });
render();
