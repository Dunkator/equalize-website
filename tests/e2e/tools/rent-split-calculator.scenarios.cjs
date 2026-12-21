/* Rent split calculator: named scenarios, shared by the e2e spec
   (rent-split-calculator.spec.cjs) and the founder review evidence script
   (scripts/review-evidence.cjs). Each scenario is plain data: what a person
   types, and the amounts the approved fixtures (docs/w06-p01-batch1-approved.md
   §D, R1–R7 and F1–F3) say the page must show. fill() drives the real form. */
'use strict';

const URL = '/tools/rent-split-calculator/';

const SCENARIOS = {
  r1: { amount: '1200', method: 'equal', people: [{ name: 'Alex' }, { name: 'Sam' }], expect: ['£600.00', '£600.00'] },
  r2: { amount: '1200', method: 'income', people: [{ name: 'Alex', income: '2000' }, { name: 'Sam', income: '1000' }], expect: ['£800.00', '£400.00'] },
  r3: { amount: '1200', method: 'income', people: [{ name: 'Alex', income: '0' }, { name: 'Sam', income: '3000' }], expect: ['£0.00', '£1,200.00'] },
  r4: { amount: '1200', method: 'room', rooms: [{ name: 'Bedroom 1', size: '10' }, { name: 'Bedroom 2', size: '20' }],
    people: [{ name: 'Alex', room: 'Bedroom 1' }, { name: 'Sam', room: 'Bedroom 2' }], expect: ['£500.00', '£700.00'] },
  r5: { amount: '1200', method: 'room', rooms: [{ name: 'Bedroom A', size: '12' }, { name: 'Bedroom B', size: '18' }],
    people: [{ name: 'Alex', room: 'Bedroom A' }, { name: 'Sam', room: 'Bedroom B' }, { name: 'Jo', room: 'Bedroom B' }], expect: ['£440.00', '£380.00', '£380.00'] },
  r6a: { amount: '1200', method: 'room', unit: 'custom', common: '0', rooms: [{ name: 'Small', size: '1' }, { name: 'Large', size: '2' }],
    people: [{ name: 'Alex', room: 'Small' }, { name: 'Sam', room: 'Large' }], expect: ['£400.00', '£800.00'] },
  r6b: { amount: '1200', method: 'room', unit: 'custom', common: '100', rooms: [{ name: 'Small', size: '1' }, { name: 'Large', size: '2' }],
    people: [{ name: 'Alex', room: 'Small' }, { name: 'Sam', room: 'Large' }], expect: ['£600.00', '£600.00'] },
  f1: { amount: '10', method: 'equal', people: [{ name: 'Alex' }, { name: 'Sam' }, { name: 'Jo' }], expect: ['£3.34', '£3.33', '£3.33'] },
  f2: { currency: 'JPY', amount: '1000', method: 'equal', people: [{ name: 'Alex' }, { name: 'Sam' }, { name: 'Jo' }], expect: ['334', '333', '333'] },
  f3: { currency: 'KWD', amount: '1.000', method: 'equal', people: [{ name: 'Alex' }, { name: 'Sam' }, { name: 'Jo' }], expect: ['0.334', '0.333', '0.333'] },
  // Review examples (no fixture): a weekly income split, and a long room split for print (F11).
  weekly: { amount: '450', period: 'weekly', method: 'income', incomePeriod: 'monthly',
    people: [{ name: 'Priya', income: '2650' }, { name: 'Tom', income: '1900' }, { name: 'Mei', income: '2200' }] },
  long: { amount: '3,450', method: 'room', common: '40',
    rooms: [{ name: 'Front double', size: '16.5' }, { name: 'Back double', size: '14' }, { name: 'Loft', size: '18.2' }, { name: 'Box room', size: '7.5' }, { name: 'Garden room', size: '11' }],
    people: [{ name: 'Alexandra', room: 'Front double' }, { name: 'Sam', room: 'Front double' }, { name: 'Jo', room: 'Back double' },
      { name: 'Oluwaseun', room: 'Loft' }, { name: 'Kit', room: 'Box room' }, { name: 'Rosa', room: 'Garden room' }] }
};

async function confirmIfAsked(page) {
  const dialog = page.locator('#confirm-dialog');
  if (await dialog.isVisible()) await dialog.locator('[data-confirm="yes"]').click();
}

async function setRows(page, group, count) {
  const rows = page.locator(`[data-rows="${group}"] [data-row]`);
  while (await rows.count() < count) await page.click(`[data-rows="${group}"] [data-row-add]`);
  while (await rows.count() > count) {
    await rows.last().locator('[data-row-remove]').click();
    await confirmIfAsked(page);
  }
}

/** Fills the form for a scenario (an id from SCENARIOS, or an object). Does not submit. */
async function fill(page, scenario) {
  const s = typeof scenario === 'string' ? SCENARIOS[scenario] : scenario;
  if (s.currency) { await page.selectOption('#f-currency', s.currency); await confirmIfAsked(page); }
  await page.fill('#f-amount', s.amount);
  if (s.period) await page.selectOption('#f-period', s.period);
  await page.check(`input[name="method"][value="${s.method}"]`);
  if (s.incomePeriod) {
    await page.locator('details.more', { has: page.locator('#f-incomePeriod') }).locator('summary').click();
    await page.selectOption('#f-incomePeriod', s.incomePeriod);
  }
  if (s.rooms) {
    if (s.unit) await page.selectOption('#f-roomUnit', s.unit);
    await setRows(page, 'rooms', s.rooms.length);
    for (const [i, room] of s.rooms.entries()) {
      await page.fill(`#f-rooms-${i}-name`, room.name);
      await page.fill(`#f-rooms-${i}-weight`, room.size);
    }
    if (s.common !== undefined) {
      await page.locator('details.more', { has: page.locator('#f-commonPercent') }).locator('summary').click();
      await page.fill('#f-commonPercent', s.common);
    }
  }
  await setRows(page, 'members', s.people.length);
  for (const [i, person] of s.people.entries()) {
    await page.fill(`#f-members-${i}-name`, person.name);
    if (person.income !== undefined) await page.fill(`#f-members-${i}-income`, person.income);
    if (person.room === '') await page.selectOption(`#f-members-${i}-room`, '');
    else if (person.room) await page.selectOption(`#f-members-${i}-room`, { label: person.room });
  }
}

/** The amounts shown on the person tiles, in order (the total tile excluded). */
async function shownAmounts(page) {
  return page.$$eval('#result-tiles .tile:not(.tile--total) .tile__value',
    els => els.map(el => el.textContent.trim()));
}

module.exports = { URL, SCENARIOS, fill, setRows, confirmIfAsked, shownAmounts };

/* What scripts/review-evidence.cjs captures for founder review. */
const EVIDENCE = {
  pages: [
    { name: 'empty', url: URL },
    { name: 'tools-hub', url: '/tools/' },
    { name: 'guide', url: '/guides/how-to-split-rent/' }
  ],
  results: [
    { name: 'result-equal', scenario: 'f1', what: 'Equal split of £10 between three: the leftover penny (fixture F1)' },
    { name: 'result-income', scenario: 'weekly', what: 'Weekly rent split by monthly take-home income, three people' },
    { name: 'result-room', scenario: 'r5', what: 'Room-size split with a shared bedroom (fixture R5)' }
  ],
  errors: [
    { name: 'errors-room', what: 'Validation: each message names the bedroom or person (R3)', scenario: {
      amount: '1200', method: 'room', rooms: [{ name: 'Bedroom 1', size: '12' }, { name: 'Bedroom 2', size: '' }],
      people: [{ name: 'Alex', room: 'Bedroom 1' }, { name: 'Sam', room: '' }] } },
    { name: 'errors-income', what: 'Validation: missing incomes, named per person (R3)', scenario: {
      amount: '1200', method: 'income', people: [{ name: 'Alex', income: '' }, { name: 'Sam', income: '' }] } }
  ],
  print: [
    { name: 'equal', scenario: 'f1', what: 'Equal split, three people' },
    { name: 'income', scenario: 'weekly', options: ['incomes'], what: 'Income split with incomes printed (option ticked)' },
    { name: 'room', scenario: 'r5', what: 'Room-size split, shared bedroom (R5)' },
    { name: 'room-long', scenario: 'long', what: 'Room-size split, six people in five bedrooms (F11 long print)' }
  ]
};

module.exports.EVIDENCE = EVIDENCE;
