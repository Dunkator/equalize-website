/* ui/ modules (plan §8, W04 §4): pure parts tested in Node; behaviour in the
   browser is covered by the Playwright framework suites (tests/e2e/framework/). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const paths = require('../helpers/paths.cjs');

const ui = name => import(path.join(paths.root, 'src/js/ui', name + '.js').replace(/\\/g, '/').replace(/^([A-Za-z]):/, 'file:///$1:'));
const source = name => fs.readFileSync(path.join(paths.root, 'src/js/ui', name + '.js'), 'utf8');

test('error paths map to field ids (f-<path>, . [ ] → -)', async () => {
  const { pathToId, pathAncestors } = await ui('errors');
  assert.equal(pathToId('tasks[2].title'), 'f-tasks-2-title');
  assert.equal(pathToId('members[0].income'), 'f-members-0-income');
  assert.equal(pathToId('amount'), 'f-amount');
  assert.equal(pathToId('members'), 'f-members');
  assert.equal(pathToId('a.b[10].c[3]'), 'f-a-b-10-c-3');
  assert.deepEqual(pathAncestors('members[1].income'), ['members[1].income', 'members[1]', 'members']);
  assert.deepEqual(pathAncestors('amount'), ['amount']);
});

test('controller state machine: empty → editing → result ⇄ stale; exports only in result', async () => {
  const { transition, exportsEnabled, STATES } = await ui('controller');
  assert.deepEqual(STATES, ['empty', 'editing', 'result', 'stale']);
  assert.equal(transition('empty', 'input'), 'editing');
  assert.equal(transition('editing', 'input'), 'editing');
  assert.equal(transition('editing', 'result'), 'result');
  assert.equal(transition('result', 'input'), 'stale');
  assert.equal(transition('stale', 'input'), 'stale');
  assert.equal(transition('stale', 'result'), 'result');
  assert.equal(transition('empty', 'error'), 'editing');
  assert.equal(transition('stale', 'error'), 'stale');
  for (const s of STATES) assert.equal(transition(s, 'reset'), 'empty');
  assert.deepEqual(STATES.filter(exportsEnabled), ['result']);
});

test('R1 editable defaults: the next unused "Person n", from the row position up, case-insensitive', async () => {
  const { nextDefault, isDefault } = await ui('repeatable-rows');
  assert.equal(nextDefault('Person {n}', 1, []), 'Person 1');
  assert.equal(nextDefault('Person {n}', 3, ['Alex', 'Person 2']), 'Person 3');
  assert.equal(nextDefault('Person {n}', 3, ['Person 1', 'person 3']), 'Person 4');
  assert.equal(nextDefault('Room {n}', 2, ['Room 2', 'Room 3']), 'Room 4');
  assert.equal(isDefault({ dataset: { defaultValue: 'Person 1' }, value: ' Person 1 ' }), true);
  assert.equal(isDefault({ dataset: { defaultValue: 'Person 1' }, value: 'Alex' }), false);
  assert.equal(isDefault({ dataset: {}, value: 'Person 1' }), false);
});

test('today() is the local calendar date, with no UTC shift', async () => {
  const { today, thisMonth } = await ui('today');
  assert.equal(today(new Date(2027, 0, 31, 23, 59)), '2027-01-31');
  assert.equal(today(new Date(2028, 1, 29, 0, 1)), '2028-02-29');
  assert.equal(thisMonth(new Date(2027, 11, 9)), '2027-12-01');
});

test('tool-events is disabled, enumerates only the twelve registered tools, and makes no calls', async () => {
  const events = await ui('tool-events');
  assert.equal(events.isEnabled(), false);
  assert.match(source('tool-events'), /^const ENABLED = false;$/m);
  assert.deepEqual([...events.TOOLS].sort(), ['bill-split', 'bill-tracker', 'chore-chart', 'chores-checklist', 'cleaning-schedule',
    'expense-split', 'first-apartment', 'grocery-budget', 'household-bills', 'mental-load', 'rent-split', 'shopping-list']);
  assert.deepEqual(events.EVENTS, ['tool_calculated', 'tool_printed', 'tool_csv_downloaded', 'tool_copied', 'tool_bridge_viewed']);
  assert.equal(events.emit('rent-split', 'tool_calculated'), undefined);
  const code = source('tool-events').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(code, /fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|cookie|EqualizeAnalytics|import\b/);
});

test('the store-placement allowlist in analytics.js is unchanged (tool placements stay untracked)', () => {
  const analytics = fs.readFileSync(path.join(paths.root, 'src/analytics.js'), 'utf8');
  assert.match(analytics, /\['hero', 'final', 'campaign'\]\.indexOf\(placement\) === -1/);
  assert.doesNotMatch(analytics, /tool-bridge|tool-end|hub-end/);
});

test('every ui/ module is a static ES module with relative imports only', () => {
  for (const f of fs.readdirSync(path.join(paths.root, 'src/js/ui'))) {
    const src = fs.readFileSync(path.join(paths.root, 'src/js/ui', f), 'utf8');
    for (const m of src.matchAll(/(?:^|\n)\s*(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]/g)) assert.match(m[1], /^\.\.?\//, `${f}: ${m[1]}`);
    assert.doesNotMatch(src, /\bimport\s*\(/, `${f}: dynamic import`);
  }
});

/* D-6 screen calendar: layout only (dates and weekdays come from the cores). */
test('calendar: weekday headings follow the week start (Monday UK, Sunday US)', async () => {
  const { weekdayNames } = await ui('calendar');
  assert.deepEqual(weekdayNames(0).map(d => d.short), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  assert.deepEqual(weekdayNames(6).map(d => d.short), ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
  assert.deepEqual(weekdayNames(6).filter(d => d.weekend).map(d => d.label), ['Sunday', 'Saturday']);
  for (const bad of [-1, 7, 1.5, '0', null]) assert.throws(() => weekdayNames(bad), RangeError);
});

test('calendar: layoutWeeks places a month into rows of seven in both week starts', async () => {
  const { layoutWeeks } = await ui('calendar');
  const month = (year, mm, days) => Array.from({ length: days }, (_, i) => `${year}-${mm}-${String(i + 1).padStart(2, '0')}`);
  const days = weeks => weeks.map(w => w.map(c => (c.out ? '.' : c.day)).join(' '));

  // February 2027: 28 days from a Monday. Exactly four rows from Monday, five from Sunday.
  const feb = month(2027, '02', 28);
  assert.equal(layoutWeeks({ dates: feb, firstWeekday: 0, weekStartsOn: 0 }).length, 4);
  const febUs = layoutWeeks({ dates: feb, firstWeekday: 0, weekStartsOn: 6 });
  assert.equal(febUs.length, 5);
  assert.equal(days(febUs)[0], '. 1 2 3 4 5 6');
  assert.equal(days(febUs)[4], '28 . . . . . .');

  // August 2026: 31 days from a Saturday. Six rows in both week starts.
  const aug = month(2026, '08', 31);
  const augUk = layoutWeeks({ dates: aug, firstWeekday: 5, weekStartsOn: 0 });
  assert.equal(augUk.length, 6);
  assert.equal(days(augUk)[0], '. . . . . 1 2');
  assert.equal(days(augUk)[5], '31 . . . . . .');
  assert.equal(days(layoutWeeks({ dates: aug, firstWeekday: 5, weekStartsOn: 6 }))[0], '. . . . . . 1');

  // Every date appears once, in order; every row has seven cells with consistent weekdays.
  for (const start of [0, 6]) {
    for (let first = 0; first < 7; first++) {
      const weeks = layoutWeeks({ dates: aug, firstWeekday: first, weekStartsOn: start });
      assert.ok(weeks.every(w => w.length === 7));
      assert.deepEqual(weeks.flat().filter(c => !c.out).map(c => c.date), aug);
      assert.ok(weeks.every(w => w.every((c, i) => c.weekday === (start + i) % 7 && c.weekend === (c.weekday >= 5))));
      assert.equal(weeks.flat().find(c => !c.out).weekday, first);
    }
  }
});

test('calendar: layoutWeeks handles week runs (chore chart) and labels each date in words', async () => {
  const { layoutWeeks, longDate } = await ui('calendar');
  const run = ['2027-03-01', '2027-03-02', '2027-03-03', '2027-03-04', '2027-03-05', '2027-03-06', '2027-03-07'];
  const week = layoutWeeks({ dates: run, firstWeekday: 0, weekStartsOn: 0 });
  assert.equal(week.length, 1);
  assert.equal(week[0][4].label, 'Friday 5 March 2027');
  assert.equal(longDate('2028-02-29', 1), 'Tuesday 29 February 2028');
  assert.throws(() => layoutWeeks({ dates: [], firstWeekday: 0 }), RangeError);
  assert.throws(() => layoutWeeks({ dates: ['2027-3-1'], firstWeekday: 0 }), RangeError);
  assert.throws(() => layoutWeeks({ dates: run, firstWeekday: 7 }), RangeError);
});

test('calendar: text only, no controls, no clock (the agenda keeps every control)', () => {
  const code = source('calendar').replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, '');
  assert.doesNotMatch(code, /new Date|Date\.now|Intl\.|toLocale|innerHTML|insertAdjacentHTML/);
  assert.doesNotMatch(code, /h\('(?:button|input|select|a|textarea)'/);
});
