'use strict';

const URL = '/tools/chore-chart-generator/';
const guide = '/guides/how-to-rotate-household-chores/';
const people = ['A', 'B', 'C'];
const pair = [{ title: 'T1', days: [0] }, { title: 'T2', days: [1] }];
const daily = [{ title: 'Wash dishes' }];
const long = ['Wash dishes', 'Vacuum floors', 'Take rubbish out', 'Wipe worktops', 'Put bins out', 'Clean bathroom',
  'Wash laundry', 'Plan dinners', 'Check cupboards', 'Water plants', 'Clean mirrors', 'Write shopping list'];
const SCENARIOS = {
  H1: { people, tasks: pair, weeks: 2, owners: ['A', 'B', 'B', 'C'] },
  H2: { people, tasks: [{ ...pair[0], fixed: 'C' }, pair[1]], weeks: 2, owners: ['C', 'B', 'C', 'C'] },
  H3: { people, tasks: [{ ...pair[0], eligible: ['A', 'C'] }], owners: ['A', 'C', 'A', 'C'] },
  H4: { people: ['A', 'B'], tasks: daily, weeks: 2, owners: [...Array(7).fill('A'), ...Array(7).fill('B')] },
  H5: { people: ['A'], owners: Array(36).fill('A') },
  H6: { people, tasks: [{ ...pair[0], eligible: [], fixed: 'B' }], error: 'T1' },
  H7: { people, tasks: [{ ...pair[0], title: 'Z' }, { ...pair[1], title: 'A' }], weeks: 2, owners: ['A', 'B', 'B', 'C'] },
  H8: { people: ['A', 'B'], tasks: daily, weeks: 1, owners: Array(7).fill('A'), minutes: 70 },
  starter: { people: ['Priya', 'Tom', 'Ana'] },
  mixed: { people: ['Priya', 'Tom', 'Ana'], tasks: [
    {}, {}, { fixed: 'Ana' }, { title: 'Wipe worktops', days: [0, 2, 4], category: 'Kitchen', minutes: 5 },
    { title: 'Write shopping list', days: [4], category: 'Food & shopping', minutes: 10 },
    { title: 'Water plants', days: [2, 5], fixed: 'Tom', minutes: 5 }
  ] },
  long: { people: ['Priya', 'Tom', 'Ana', 'Will', 'Lily'], tasks: long.map((title, i) =>
    i < 3 ? {} : { title, days: [i % 7], minutes: 10, fixed: i === 9 ? 'Lily' : '' }) },
  maximum: { people: Array.from({ length: 20 }, (_, i) => 'Housemate ' + (i + 1)),
    tasks: Array.from({ length: 100 }, (_, i) => ({ title: 'Job ' + (i + 1), days: [i % 7], minutes: 480 })), weeks: 1 }
};

// Use real controls for large fixtures too, with synchronous DOM clicks to keep
// 100 complete editor journeys practical on all three engines.
async function fill(page, scenario) {
  const s = typeof scenario === 'string' ? SCENARIOS[scenario] : scenario;
  await page.locator('#workspace').waitFor();
  await page.evaluate(s => {
    const el = selector => document.querySelector(selector);
    const click = selector => el(selector).click();
    function set(selector, value) {
      if (value === undefined) return;
      const input = el(selector);
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    function choose(name, values) {
      if (!values) return;
      for (const box of document.querySelectorAll('input[name=' + name + ']')) {
        if (box.checked !== values.includes(box.value)) box.click();
      }
    }
    if (s.people.length === 1) click('[data-row]:last-child [data-row-remove]');
    for (let i = 2; i < s.people.length; i++) click('[data-row-add]');
    s.people.forEach((name, i) => set('#f-members-' + i + '-name', name));
    set('#f-startDate', s.date || '2027-01-04');
    set('#f-horizonWeeks', s.weeks || 4);
    if (s.mode) click('[name=mode][value=' + s.mode + ']');
    if (!s.tasks) return;
    const person = name => document.querySelectorAll('[data-row]')[s.people.indexOf(name)].dataset.rowId;
    s.tasks.forEach((task, i) => {
      click(i < 3 ? '#tasks li:nth-child(' + (i + 1) + ') [data-edit]' : '#add-task');
      set('#f-title', task.title);
      set('#f-category', task.category);
      set('#f-room', task.room);
      set('#f-estimatedMinutes', task.minutes);
      choose('day', task.days?.map(String));
      choose('eligible', task.eligible?.map(person));
      if (task.fixed) set('#f-fixedMemberId', person(task.fixed));
      click('#save-task');
      if (el('#editor').open && !s.error) throw Error(el('#error-summary').textContent);
    });
  }, s);
  if (s.error) return;
  for (let i = 3; i > (s.tasks?.length ?? 3); i--) {
    await page.locator('#tasks [data-remove]').last().click();
    await page.click('[data-confirm=yes]');
  }
}

const EVIDENCE = {
  pages: [{ name: 'starter', url: URL }, { name: 'guide', url: guide }, { name: 'hub', url: '/tools/' }],
  results: [{ name: 'mixed', scenario: 'mixed', what: 'Fixed and rotating chores for three flatmates' }],
  errors: [{ name: 'name', scenario: { people: ['Lily', 'Lily'] }, what: 'Duplicate name' }],
  print: [
    { name: 'mixed', scenario: 'mixed', what: 'Three people and six chores' },
    { name: 'long', scenario: 'long', what: 'Five people and twelve chores' },
    { name: 'maximum', scenario: 'maximum', options: ['generic'], what: 'Twenty people and a hundred chores' }
  ]
};

module.exports = { URL, guide, SCENARIOS, fill, EVIDENCE };
