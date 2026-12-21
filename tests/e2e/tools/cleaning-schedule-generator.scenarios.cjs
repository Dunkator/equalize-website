'use strict';
const URL = '/tools/cleaning-schedule-generator/';
const GUIDE = '/guides/how-to-plan-a-cleaning-routine/';
const january = '2027-01';
const daily = ['Wash', 'daily', 5];
const monthly = ['Polish', 'monthly', 20, 31];
const weekdays = [0, 1, 2, 3, 4];
const SCENARIOS = {
  starter: { month: january, total: 673, count: 108 },
  L1: { month: january, tasks: [daily, ['Sweep', 'weekly', 5, [0]], monthly], count: 36,
    expected: { Sweep: [4, 11, 18, 25], Polish: [31] } },
  L2: { month: '2027-02', tasks: [monthly], count: 1, expected: { Polish: [28] } },
  L3: { month: '2028-02', tasks: [monthly], count: 1, expected: { Polish: [29] } },
  L4: { month: january, tasks: [monthly], days: weekdays, count: 1, expected: { Polish: [29] } },
  L5: { month: january, tasks: [['A'], ['B'], ['C']], days: [0, 3], count: 12,
    expected: { A: [4, 11, 18, 25], B: [7, 14, 21, 28], C: [4, 11, 18, 25] } },
  L6: { month: january, tasks: [daily], days: [0], count: 31 },
  L7: { month: january, tasks: [monthly, ['Wax', 'monthly', 20, 31]], count: 2, total: 40 },
  L8: { month: january, days: [], invalidTasks: [['', 'daily', 10], ['Wash', 'daily', 481]] },
  long: { month: '2027-05', guide: 45, days: [...weekdays, 5], total: 1165, count: 162,
    rooms: ['En-suite shower room', 'Hallway and stairs'],
    extra: [
      ['Squeegee the shower screen', 'daily', 2, null, 3],
      ['Clean the en-suite', 'weekly', 20, [5], 3],
      ['Descale the shower head', 'monthly', 15, 15, 3],
      ['Vacuum hallway and stairs', 'weekly', 20, [3], 4],
      ['Wipe doors, handles and switches', 'monthly', 15, 20, 4],
      ['Mop the kitchen floor', 'weekly', 15, [1, 5]],
      ['Clean the oven and extractor filter', 'monthly', 40, 31],
      ['Wash throws and cushion covers', 'monthly', 25, 9, 2]
    ] }
};
async function addTask(page, [title, frequency = 'weekly', minutes = '', when, room = 0]) {
  await page.click('#f-add');
  await page.fill('#f-title', title);
  await page.selectOption('#f-room', { index: room });
  await page.fill('#f-minutes', String(minutes));
  await page.selectOption('#f-frequency', frequency);
  if (frequency === 'monthly') await page.fill('#f-day', String(when));
  if (frequency === 'weekly' && when) {
    await page.check('#specific');
    for (const d of when) await page.check('input[name=chosen][value="' + d + '"]');
  }
  await page.click('#save');
}
async function fill(page, s) {
  await page.selectOption('#f-month', s.month.slice(5));
  await page.selectOption('#f-year', s.month.slice(0, 4));
  if (s.guide !== undefined) await page.fill('#f-guide', String(s.guide));
  if (s.tasks) {
    await page.click('#clear-tasks');
    await page.click('[data-confirm=yes]');
  }
  for (const name of s.rooms || []) {
    await page.click('#add-room');
    await page.fill('#f-name', name);
    await page.click('#save');
  }
  for (const item of s.tasks || s.extra || []) await addTask(page, item);
  if (s.days) for (let i = 0; i < 7; i++) {
    if (!s.days.includes(i)) await page.uncheck('input[name=preferred][value="' + i + '"]');
  }
  // The evidence runner sets options before generation. Formats live outside
  // the form, so choose them on the hidden export bar for print fixtures.
  if (s.format) await page.locator('input[name=print-format]').evaluateAll((boxes, format) => {
    for (const box of boxes) box.checked = box.value === format;
  }, s.format);
}
const EVIDENCE = {
  pages: [{ name: 'tool', url: URL }, { name: 'guide', url: GUIDE }],
  results: [{ name: 'starter', scenario: SCENARIOS.starter, what: 'Nine routines in January' },
    { name: 'leap', scenario: SCENARIOS.L3, what: 'February in a leap year' }],
  errors: [{ name: 'days', scenario: SCENARIOS.L8, what: 'Missing preferred days' }],
  print: ['starter', 'long'].flatMap(key => ['overview', 'detailed'].map(format => ({
    name: key + '-' + format, scenario: { ...SCENARIOS[key], format }, what: key + ' ' + format
  })))
};
module.exports = { URL, GUIDE, SCENARIOS, fill, addTask, EVIDENCE };
