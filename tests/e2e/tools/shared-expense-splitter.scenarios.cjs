/* Shared expense splitter: named scenarios, shared by the e2e spec
   (shared-expense-splitter.spec.cjs) and the founder review evidence script
   (scripts/review-evidence.cjs). Each scenario is plain data: what a person
   types, and what the approved fixtures (docs/w06-p01-batch1-approved.md §D,
   settlement S1–S8, and F1–F3 for currencies) say the page must show.
   fill() drives the real form.

   An expense is { label, amount, payer, shared }: payer and shared are names;
   shared omitted means everyone (the default). */
'use strict';

const URL = '/tools/shared-expense-splitter/';
const ABC = ['Alex', 'Sam', 'Jo'];

const SCENARIOS = {
  // S1: A pays 90 for ABC; C pays 30 for AB → shares 45/45/30; balances +45/−45/0; B→A 45.
  s1: { people: ABC, expenses: [{ label: 'Cottage', amount: '90', payer: 'Alex' }, { label: 'Dinner', amount: '30', payer: 'Jo', shared: ['Alex', 'Sam'] }],
    expect: { shares: ['£45.00', '£45.00', '£30.00'], balances: ['Receives £45.00', 'Pays £45.00', 'Settled'], transfers: ['Sam pays Alex £45.00'] } },
  // S2: A pays 30 for BC (the payer is outside the people sharing it) → +30/−15/−15; B→A 15 then C→A 15.
  s2: { people: ABC, expenses: [{ label: 'Tickets', amount: '30', payer: 'Alex', shared: ['Sam', 'Jo'] }],
    expect: { shares: ['£0.00', '£15.00', '£15.00'], balances: ['Receives £30.00', 'Pays £15.00', 'Pays £15.00'], transfers: ['Sam pays Alex £15.00', 'Jo pays Alex £15.00'] } },
  // S3: A pays 10 for ABC → shares 3.34/3.33/3.33 (each expense rounds separately); B and C each pay A 3.33.
  s3: { people: ABC, expenses: [{ label: 'Taxi', amount: '10', payer: 'Alex' }],
    expect: { shares: ['£3.34', '£3.33', '£3.33'], balances: ['Receives £6.66', 'Pays £3.33', 'Pays £3.33'], transfers: ['Sam pays Alex £3.33', 'Jo pays Alex £3.33'] } },
  // S4: A pays 20 for AB; B pays 20 for AB → already balanced, no transfers.
  s4: { people: ['Alex', 'Sam'], expenses: [{ label: 'Food shop', amount: '20', payer: 'Alex' }, { label: 'Cleaning products', amount: '20', payer: 'Sam' }],
    expect: { shares: ['£20.00', '£20.00'], balances: ['Settled', 'Settled'], transfers: [] } },
  // S5: A pays 10 for A only → paid and share 10; no transfers.
  s5: { people: ['Alex', 'Sam'], expenses: [{ label: 'Lunch', amount: '10', payer: 'Alex', shared: ['Alex'] }],
    expect: { shares: ['£10.00', '£0.00'], paid: ['£10.00', '£0.00'], balances: ['Settled', 'Settled'], transfers: [] } },
  // F2 and F3 through this tool: JPY 0 decimals, KWD 3.
  jpy: { currency: 'JPY', people: ABC, expenses: [{ label: 'Dinner', amount: '1000', payer: 'Alex' }],
    expect: { shares: ['JP¥334', 'JP¥333', 'JP¥333'], balances: ['Receives JP¥666', 'Pays JP¥333', 'Pays JP¥333'], transfers: ['Sam pays Alex JP¥333', 'Jo pays Alex JP¥333'] } },
  kwd: { currency: 'KWD', people: ABC, expenses: [{ label: 'Dinner', amount: '1.000', payer: 'Alex' }],
    expect: { shares: ['KWD\u00a00.334', 'KWD\u00a00.333', 'KWD\u00a00.333'], balances: ['Receives KWD\u00a00.666', 'Pays KWD\u00a00.333', 'Pays KWD\u00a00.333'], transfers: ['Sam pays Alex KWD\u00a00.333', 'Jo pays Alex KWD\u00a00.333'] } },
  // A joint payment as two paid portions (C3.3), each rounded separately.
  joint: { people: ABC, expenses: [{ label: 'Meal (Alex\u2019s part)', amount: '40', payer: 'Alex' }, { label: 'Meal (Sam\u2019s part)', amount: '20', payer: 'Sam' }],
    expect: { shares: ['£20.01', '£20.00', '£19.99'], balances: ['Receives £19.99', 'Settled', 'Pays £19.99'], transfers: ['Jo pays Alex £19.99'] } },
  // The W04 approved printable example (8 expenses, 4 people), used for S8 and print. Figures from prototypes/w04-print-v2.
  trip: { people: ['Priya', 'Tom', 'Ana', 'Kwame'], expenses: [
    { label: 'Cottage booking', amount: '480.00', payer: 'Priya' },
    { label: 'Train tickets', amount: '196.40', payer: 'Tom' },
    { label: 'Big food shop', amount: '128.75', payer: 'Ana' },
    { label: 'Fuel for the hire car', amount: '54.20', payer: 'Kwame' },
    { label: 'Pub dinner', amount: '142.60', payer: 'Tom' },
    { label: 'Boat hire', amount: '60.00', payer: 'Priya', shared: ['Priya', 'Tom', 'Ana'] },
    { label: 'Museum tickets', amount: '33.00', payer: 'Kwame', shared: ['Ana', 'Kwame'] },
    { label: 'Breakfast caf\u00e9', amount: '41.80', payer: 'Ana' }],
  expect: { balances: ['Receives £259.06', 'Receives £58.06', 'Pays £126.89', 'Pays £190.23'],
    transfers: ['Kwame pays Priya £190.23', 'Ana pays Priya £68.83', 'Ana pays Tom £58.06'] } }
};

// A long ledger for F11 print and S8 (46 expenses, 5 people, some subsets), built deterministically.
const LONG_PEOPLE = ['Priya Shah', 'Tom Okafor', 'Alexandra Montgomery-Hughes', 'Kwame Mensah', 'Ana Ruiz'];
const ITEMS = ['Weekly food shop', 'Cleaning supplies', 'Toilet roll and kitchen roll', 'Takeaway night', 'Plants for the balcony', 'Lightbulbs',
  'Dishwasher tablets', 'Laundry detergent', 'Bin bags', 'Housewarming drinks', 'Board game for the living room', 'Spare keys cut',
  'Shower curtain', 'Coffee beans', 'Olive oil and spices', 'Birthday cake for Ana', 'Pizza and film night', 'Fruit and veg box'];
SCENARIOS.long = {
  people: LONG_PEOPLE,
  expenses: Array.from({ length: 46 }, (_, i) => {
    const round = Math.floor(i / ITEMS.length);
    const pence = 600 + ((i * 7919) % 9000);
    const shared = i % 7 === 3 ? LONG_PEOPLE.filter((_, j) => j !== i % 5) : i % 11 === 5 ? [LONG_PEOPLE[(i + 1) % 5], LONG_PEOPLE[(i + 3) % 5]] : undefined;
    return { label: ITEMS[i % ITEMS.length] + (round ? ` (${round + 1})` : ''), amount: `${Math.floor(pence / 100)}.${String(pence % 100).padStart(2, '0')}`, payer: LONG_PEOPLE[i % 5], ...(shared ? { shared } : {}) };
  })
};

async function confirmIfAsked(page) {
  const dialog = page.locator('#confirm-dialog');
  if (await dialog.isVisible()) await dialog.locator('[data-confirm="yes"]').click();
}

const row = (page, group, i) => page.locator(`[data-rows="${group}"] [data-row]`).nth(i);

async function setRows(page, group, count) {
  const rows = page.locator(`[data-rows="${group}"] [data-row]`);
  const have = await rows.count();
  if (have < count) {
    // Many rows (the long ledger): add them in the page, one real click each.
    await page.evaluate(([g, n]) => { const add = document.querySelector(`[data-rows="${g}"] [data-row-add]`); for (let i = 0; i < n; i++) add.click(); }, [group, count - have]);
  }
  while (await rows.count() > count) {
    await rows.last().locator('[data-row-remove]').click();
    await confirmIfAsked(page);
  }
}

/** Ticks exactly the named people as sharing expense i (opening its disclosure first). */
async function setShared(page, i, names) {
  const card = row(page, 'expenses', i);
  const details = card.locator('details.more');
  if (!(await details.evaluate(d => d.open))) await details.locator('summary').click();
  const boxes = card.locator('[data-shared-list] input[type=checkbox]');
  for (let j = 0; j < await boxes.count(); j++) {
    const box = boxes.nth(j);
    const name = (await box.locator('xpath=following-sibling::span').innerText()).trim();
    await box.setChecked(names.includes(name));
  }
}

/** Fills the form for a scenario (an id from SCENARIOS, or an object). Does not submit. */
async function fill(page, scenario) {
  const s = typeof scenario === 'string' ? SCENARIOS[scenario] : scenario;
  if (s.currency) { await page.selectOption('#f-currency', s.currency); await confirmIfAsked(page); }
  await setRows(page, 'members', s.people.length);
  for (const [i, name] of s.people.entries()) await page.fill(`#f-members-${i}-name`, name);
  await setRows(page, 'expenses', s.expenses.length);
  for (const [i, e] of s.expenses.entries()) {
    if (e.label !== undefined) await page.fill(`#f-expenses-${i}-label`, e.label);
    await page.fill(`#f-expenses-${i}-amount`, e.amount);
    if (e.payer) await page.selectOption(`#f-expenses-${i}-payerId`, { label: e.payer });
    if (e.shared) await setShared(page, i, e.shared);
    else if ((await row(page, 'expenses', i).locator('[data-shared-summary]').innerText()).trim() !== 'everyone') await setShared(page, i, s.people);
  }
}

const cells = (page, table, column) => page.$$eval(`#${table} tbody tr`, (rows, c) => rows.map(r => r.children[c].textContent.trim()), column);

/** The payment sentences, in order ("Sam pays Alex £45.00"); [] when already balanced. */
async function shownTransfers(page) {
  if (await page.locator('#result-transfers li strong').count() === 0) return [];
  return page.$$eval('#result-transfers li', els => els.map(el => el.textContent.replace(/[ \t\r\n]+/g, ' ').trim()));
}

/** Balance words per person ("Receives £45.00", "Pays £45.00", "Settled"), in listed order. */
const shownBalances = page => cells(page, 'result-balances', 3);
const shownPaid = page => cells(page, 'result-balances', 1);
const shownShares = page => cells(page, 'result-balances', 2);

module.exports = { URL, SCENARIOS, fill, setRows, setShared, confirmIfAsked, row, shownTransfers, shownBalances, shownPaid, shownShares };

/* What scripts/review-evidence.cjs captures for founder review. */
const EVIDENCE = {
  pages: [
    { name: 'empty', url: URL },
    { name: 'tools-hub', url: '/tools/' },
    { name: 'guide', url: '/guides/how-to-split-shared-expenses/' }
  ],
  results: [
    { name: 'result-s1', scenario: 's1', what: 'A weekend away: one payment settles everything (fixture S1)' },
    { name: 'result-s3', scenario: 's3', what: 'A leftover penny, rounded per expense (fixture S3)' },
    { name: 'result-balanced', scenario: 's4', what: 'Already balanced: no payments (fixture S4)' },
    { name: 'result-trip', scenario: 'trip', what: 'Eight expenses, four people, two shared by some only (W04 example)' }
  ],
  errors: [
    { name: 'errors-expenses', what: 'Validation: no payer, nobody sharing and a negative amount, each named by expense (S6, R3)', scenario: {
      people: ABC, expenses: [{ label: 'Taxi', amount: '12', payer: '' }, { label: 'Pizza', amount: '18', payer: 'Sam', shared: [] }, { label: 'Refund', amount: '-5', payer: 'Jo' }] } }
  ],
  print: [
    { name: 'trip', scenario: 'trip', what: 'Eight expenses, four people (the W04 standard example)' },
    { name: 'trip-shares', scenario: 'trip', options: ['shares'], what: 'Eight expenses with each person\u2019s share of every expense (option ticked)' },
    { name: 'balanced', scenario: 's4', what: 'Already balanced (S4)' },
    { name: 'long', scenario: 'long', what: '46 expenses, five people: summary page and the expense appendix (F11 long print)' }
  ]
};

module.exports.EVIDENCE = EVIDENCE;
