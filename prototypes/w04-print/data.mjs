// W04 printable review: fictional example data, computed by the Codex cores.
// This file CALLS the approved cores (read-only, from their worktrees); it does
// not re-implement any allocation, settlement, recurrence or assignment logic.
// Requires the sibling worktrees ../equalize-financial-core and
// ../equalize-household-core (see README.md). Prototype only; not served.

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

// ---------- Rent: room-size method (raw incomes therefore never exist here) ----------
export function rent() {
  const members = people(['Priya Shah', 'Tom Okafor', 'Ana Ruiz']);
  const input = {
    currency: 'GBP', members, amount: '1650.00', period: 'monthly', method: 'room',
    roomUnit: 'm2', commonPercent: 50,
    rooms: [
      { id: 'r1', creationIndex: 0, weight: '14.50', occupantIds: ['m1'] },
      { id: 'r2', creationIndex: 1, weight: '11.00', occupantIds: ['m2'] },
      { id: 'r3', creationIndex: 2, weight: '9.50', occupantIds: ['m3'] }
    ]
  };
  return { input, value: must(fin.splitRent(input), 'rent'), roomNames: { r1: 'Large double', r2: 'Double', r3: 'Single' } };
}

// ---------- Income-based bills ----------
export function bills() {
  const members = people(['Priya', 'Tom'], ['3100.00', '2300.00']);
  const input = {
    currency: 'GBP', members, incomeBasis: 'take-home', incomePeriod: 'monthly', period: 'monthly',
    bills: [
      { label: 'Council Tax', amount: '156.00' },
      { label: 'Energy', amount: '142.00' },
      { label: 'Water', amount: '38.50' },
      { label: 'Broadband', amount: '32.00' },
      { label: 'Home insurance', amount: '18.40' },
      { label: 'TV licence', amount: '14.08' },
      { label: 'Streaming', amount: '17.99' }
    ]
  };
  return { input, value: must(fin.compareBills(input), 'bills') };
}

// ---------- Settlement (short) ----------
export function settlement() {
  const members = people(['Priya', 'Tom', 'Ana', 'Kwame']);
  const all = ['m1', 'm2', 'm3', 'm4'];
  const e = (label, amount, payerId, participantIds = all) => ({ label, amount, payerId, participantIds });
  const input = {
    currency: 'GBP', members, expenses: [
      e('Cottage booking', '480.00', 'm1'),
      e('Train tickets', '196.40', 'm2'),
      e('Big food shop', '128.75', 'm3'),
      e('Fuel for the hire car', '54.20', 'm4'),
      e('Pub dinner', '142.60', 'm2'),
      e('Boat hire', '60.00', 'm1', ['m1', 'm2', 'm3']),
      e('Museum tickets', '33.00', 'm4', ['m3', 'm4']),
      e('Breakfast café', '41.80', 'm3')
    ]
  };
  return { input, value: must(fin.settleExpenses(input), 'settlement') };
}

// ---------- Settlement (long, multi-page, long names, 5 people) ----------
export function settlementLong() {
  const names = ['Priya Shah', 'Tom Okafor', 'Alexandra Montgomery-Hughes', 'Kwame Mensah', 'Ana Ruiz'];
  const members = people(names);
  const ids = members.map(m => m.id);
  const labels = ['Weekly food shop', 'Cleaning supplies', 'Toilet roll and kitchen roll', 'Takeaway night',
    'Plants for the balcony', 'Lightbulbs', 'Dishwasher tablets', 'Laundry detergent', 'Bin bags',
    'Housewarming drinks', 'Board game for the living room', 'Spare keys cut', 'Shower curtain',
    'Coffee beans', 'Olive oil and spices', 'Birthday cake for Ana', 'Pizza and film night', 'Fruit and veg box'];
  const expenses = [];
  for (let i = 0; i < 46; i++) {
    const payer = ids[(i * 3) % 5];
    const subset = i % 7 === 3 ? ids.filter((_, k) => k !== (i % 5)) : i % 11 === 5 ? [ids[1], ids[3]] : ids;
    const pounds = 6 + ((i * 37) % 89) + ((i * 13) % 100) / 100;
    expenses.push({ label: `${labels[i % labels.length]}${i >= labels.length ? ` (${Math.floor(i / labels.length) + 1})` : ''}`,
      amount: pounds.toFixed(2), payerId: payer, participantIds: subset });
  }
  const input = { currency: 'GBP', members, expenses };
  return { input, value: must(fin.settleExpenses(input), 'settlementLong') };
}

// ---------- Chore chart: rotating, 4 weeks from Monday 4 January 2027 ----------
export function chores(names = ['Priya', 'Tom', 'Ana']) {
  const members = names.map((name, i) => ({ id: `m${i + 1}`, name, creationIndex: i }));
  const t = (i, title, category, weekdays, minutes, extra = {}) => ({
    id: `t${i}`, title, category, roomId: null, estimatedMinutes: minutes, assignmentIndex: i, weekdays, ...extra
  });
  const all = [0, 1, 2, 3, 4, 5, 6];
  const tasks = [
    t(0, 'Wash dishes', 'Kitchen', all, 10),
    t(1, 'Wipe worktops', 'Kitchen', [0, 2, 4, 6], 5),
    t(2, 'Take rubbish out', 'Waste', [1, 4], 10),
    t(3, 'Put collection bins out', 'Waste', [2], 5),
    t(4, 'Vacuum floors', 'Living/shared spaces', [5], 20),
    t(5, 'Clean bathroom', 'Bathroom', [6], 25),
    t(6, 'Wash laundry', 'Laundry', [0, 3], 15),
    t(7, 'Write shopping list', 'Food/shopping', [3], 10),
    t(8, 'Water the plants', 'Living/shared spaces', [2, 5], 5, { fixedMemberId: 'm1' }),
    t(9, 'Plan the coming week', 'Household coordination', [6], 15, { fixedMemberId: 'm2' })
  ];
  const input = { startDate: '2027-01-04', weekStartsOn: 0, horizonWeeks: 4, mode: 'rotating', members, tasks };
  const value = must(hou.generateChoreChart(input), 'chores');
  const workload = value.workload ?? must(hou.calculateWorkload({ occurrences: value.occurrences, memberIds: members.map(m => m.id) }), 'workload');
  return { input, value, workload };
}

// ---------- Cleaning schedule: January 2027 ----------
export function cleaning() {
  const rooms = [{ id: 'k', name: 'Kitchen' }, { id: 'b', name: 'Bathroom' }, { id: 'l', name: 'Living room' }];
  const tasks = [
    ...must(hou.createCleaningTemplate({ roomType: 'kitchen', roomId: 'k' }), 'kitchen'),
    ...must(hou.createCleaningTemplate({ roomType: 'bathroom', roomId: 'b' }), 'bathroom'),
    ...must(hou.createCleaningTemplate({ roomType: 'living', roomId: 'l' }), 'living')
  ];
  const input = { month: '2027-01', rooms, tasks, preferredWeekdays: [0, 1, 2, 3, 4, 5, 6], dailyLimitMinutes: 30 };
  return { input, value: must(hou.generateCleaningSchedule(input), 'cleaning'), weekday: hou.weekday };
}

// ---------- Checklist ----------
export function checklist(presetId = 'essentials', extra = true) {
  let tasks = must(hou.applyChecklistPreset({ tasks: [], presetId }), 'preset');
  if (extra) {
    tasks = [...tasks,
      { id: 'c1', sourceId: null, title: 'Descale the kettle', category: 'Kitchen', roomId: null, note: 'Once a month, with white vinegar', estimatedMinutes: 10 },
      { id: 'c2', sourceId: null, title: 'Check smoke alarms', category: 'Household administration', roomId: null, note: 'Press the test button on each alarm', estimatedMinutes: 5 },
      { id: 'c3', sourceId: null, title: 'Feed the sourdough starter', category: 'Food/shopping', roomId: null, note: '', estimatedMinutes: 5 }
    ];
  }
  const built = must(hou.createChecklist({ tasks, groupBy: 'category' }), 'checklist');
  return { value: must(hou.getChecklistPrintModel(built, false), 'printModel') };
}

export const VERSIONS = { financial: fin.VERSION, household: hou.VERSION };
export const formatMoney = fin.formatMoney;
export const calendar = { addDays: hou.addDays, weekday: hou.weekday };
