// W04-P03 printable refinement: example data.
// The standard examples are IMPORTED from the previous prototype (../w04-print/data.mjs),
// so old and new designs are compared on identical data. This file only adds longer,
// more demanding examples and exposes core warnings that the old helper dropped.
// Everything is computed by the approved Codex cores (read-only, from their worktrees);
// nothing here re-implements allocation, settlement, recurrence or assignment logic.
import * as V1 from '../w04-print/data.mjs';

const FIN = '../../../equalize-financial-core/prototypes/financial-core/src/index.mjs';
const HOU = '../../../equalize-household-core/prototypes/household-core/src/index.mjs';
const fin = await import(new URL(FIN, import.meta.url));
const hou = await import(new URL(HOU, import.meta.url));

const must = (r, what) => {
  if (!r.ok) throw new Error(`${what}: ${r.errors.map(e => `${e.code} ${e.path}`).join('; ')}`);
  return r.value;
};
const people = (names, incomes = []) => names.map((name, i) => ({
  id: `m${i + 1}`, creationIndex: i, name, ...(incomes[i] !== undefined ? { income: incomes[i] } : {})
}));

// ---------- standard examples: unchanged from the previous designs ----------
export const { rent, bills, settlement, settlementLong, checklist } = V1;
export const chores = () => V1.chores();
export const HOUSEHOLD = 'Maple Court, Flat 4'; // fictional; the household name is optional

// Cleaning: same input as before, but keep the core's warnings (time-guide days).
export function cleaning() {
  const { input } = V1.cleaning();
  const r = hou.generateCleaningSchedule(input);
  return { input, value: must(r, 'cleaning'), warnings: r.warnings ?? [] };
}

// ---------- longer and harder examples ----------
const LONG_NAMES = ['Alexandra Montgomery-Hughes', 'Kwame Mensah', 'Priya Shah', 'Tom Okafor', 'Ana Ruiz'];

// Rent: five people, four rooms (a couple shares the largest), long names.
export function rentLong() {
  const members = people(LONG_NAMES);
  const input = {
    currency: 'GBP', members, amount: '2840.00', period: 'monthly', method: 'room',
    roomUnit: 'm2', commonPercent: 40,
    rooms: [
      { id: 'r1', creationIndex: 0, weight: '18.20', occupantIds: ['m1', 'm2'] },
      { id: 'r2', creationIndex: 1, weight: '13.60', occupantIds: ['m3'] },
      { id: 'r3', creationIndex: 2, weight: '11.40', occupantIds: ['m4'] },
      { id: 'r4', creationIndex: 3, weight: '8.90', occupantIds: ['m5'] }
    ]
  };
  return { input, value: must(fin.splitRent(input), 'rentLong'),
    roomNames: { r1: 'Front double (shared)', r2: 'Back double', r3: 'Garden room', r4: 'Box room' } };
}

// Bills: four people, twelve bills.
export function billsLong() {
  const members = people(['Alexandra Montgomery-Hughes', 'Kwame', 'Priya', 'Tom'], ['4250.00', '2980.00', '3100.00', '1870.00']);
  const input = {
    currency: 'GBP', members, incomeBasis: 'take-home', incomePeriod: 'monthly', period: 'monthly',
    bills: [
      ['Council Tax', '212.00'], ['Gas and electricity', '236.50'], ['Water', '61.20'], ['Broadband', '38.00'],
      ['Contents insurance', '24.75'], ['TV licence', '14.54'], ['Streaming services', '31.97'], ['Cleaner (fortnightly)', '120.00'],
      ['Window cleaner', '18.00'], ['Garden waste collection', '5.50'], ['Shared mobile plan', '44.00'], ['Boiler cover', '16.99']
    ].map(([label, amount]) => ({ label, amount }))
  };
  return { input, value: must(fin.compareBills(input), 'billsLong') };
}

// Chore chart: five people (one long name), twelve chores, four weeks.
export function choresLong() {
  const members = LONG_NAMES.map((name, i) => ({ id: `m${i + 1}`, name, creationIndex: i }));
  const t = (i, title, category, weekdays, minutes, extra = {}) => ({
    id: `t${i}`, title, category, roomId: null, estimatedMinutes: minutes, assignmentIndex: i, weekdays, ...extra
  });
  const all = [0, 1, 2, 3, 4, 5, 6];
  const tasks = [
    t(0, 'Wash dishes', 'Kitchen', all, 10),
    t(1, 'Wipe worktops and hob', 'Kitchen', all, 5),
    t(2, 'Take rubbish and recycling out', 'Waste', [1, 4, 6], 10),
    t(3, 'Put collection bins out', 'Waste', [2], 5),
    t(4, 'Vacuum stairs and landing', 'Living/shared spaces', [2, 5], 20),
    t(5, 'Clean the upstairs bathroom', 'Bathroom', [5], 25),
    t(6, 'Clean the downstairs toilet', 'Bathroom', [6], 15),
    t(7, 'Wash and hang laundry', 'Laundry', [0, 3, 5], 15),
    t(8, 'Write the shopping list', 'Food/shopping', [3], 10),
    t(9, 'Do the big food shop', 'Food/shopping', [5], 60),
    t(10, 'Water the plants', 'Living/shared spaces', [2, 6], 5, { fixedMemberId: 'm3' }),
    t(11, 'Plan the coming week', 'Household coordination', [6], 15, { fixedMemberId: 'm1' })
  ];
  const input = { startDate: '2027-01-04', weekStartsOn: 0, horizonWeeks: 4, mode: 'rotating', members, tasks };
  return { input, value: must(hou.generateChoreChart(input), 'choresLong') };
}

// Cleaning: five rooms, May 2027 (a month that needs six calendar rows), custom
// recurrences, and a monthly job asked for on the 31st to exercise adjustments.
export function cleaningLong() {
  const rooms = [{ id: 'k', name: 'Kitchen' }, { id: 'b', name: 'Bathroom' }, { id: 'e', name: 'En-suite shower room' },
    { id: 'l', name: 'Living room' }, { id: 'h', name: 'Hallway and stairs' }];
  const custom = (id, title, category, roomId, minutes, recurrence) =>
    ({ id, sourceId: null, title, category, roomId, note: '', estimatedMinutes: minutes, recurrence });
  const tasks = [
    ...must(hou.createCleaningTemplate({ roomType: 'kitchen', roomId: 'k' }), 'kitchen'),
    ...must(hou.createCleaningTemplate({ roomType: 'bathroom', roomId: 'b' }), 'bathroom'),
    ...must(hou.createCleaningTemplate({ roomType: 'living', roomId: 'l' }), 'living'),
    custom('e1', 'Squeegee the shower screen', 'Bathroom', 'e', 2, { frequency: 'daily' }),
    custom('e2', 'Clean the en-suite', 'Bathroom', 'e', 20, { frequency: 'weekly', weekdays: [5] }),
    custom('e3', 'Descale the shower head', 'Bathroom', 'e', 15, { frequency: 'monthly', day: 15 }),
    custom('h1', 'Vacuum hallway and stairs', 'Living/shared spaces', 'h', 20, { frequency: 'weekly', weekdays: [3] }),
    custom('h2', 'Wipe doors, handles and switches', 'Living/shared spaces', 'h', 15, { frequency: 'monthly', day: 20 }),
    custom('k9', 'Mop the kitchen floor', 'Kitchen', 'k', 15, { frequency: 'weekly', weekdays: [1, 5] }),
    custom('k10', 'Clean the oven and extractor filter', 'Kitchen', 'k', 40, { frequency: 'monthly', day: 31 }),
    custom('l9', 'Wash throws and cushion covers', 'Living/shared spaces', 'l', 25, { frequency: 'monthly', day: 9 })
  ];
  // Sundays are not cleaning days here, so jobs asked for on a Sunday move (an "adjustment").
  const input = { month: '2027-05', rooms, tasks, preferredWeekdays: [0, 1, 2, 3, 4, 5], dailyLimitMinutes: 45 };
  const r = hou.generateCleaningSchedule(input);
  return { input, value: must(r, 'cleaningLong'), warnings: r.warnings ?? [] };
}

// Checklist: the whole catalogue (49 tasks, 10 groups), no custom extras.
export const checklistLong = () => V1.checklist('all', false);

export const VERSIONS = V1.VERSIONS;
export const formatMoney = fin.formatMoney;
export const calendar = { addDays: hou.addDays, weekday: hou.weekday };
export const workload = input => must(hou.calculateWorkload(input), 'workload');
