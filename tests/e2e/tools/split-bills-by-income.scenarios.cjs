/* Income-based bill splitter: named scenarios, shared by the e2e spec
   (split-bills-by-income.spec.cjs) and the founder review evidence script
   (scripts/review-evidence.cjs). Each scenario is plain data: what a person
   types, and what the approved fixtures (docs/w06-p01-batch1-approved.md §D,
   I1–I7, with F1–F3 for currency precision) say the page must show.
   fill() drives the real form; it never submits.

   Scenario shape:
     currency     ISO code (default: the page's, GBP for en-GB)
     period       bill period: monthly (default), weekly, yearly or custom (+ periodLabel)
     mode         'individual' (default) or 'combined' (+ combined: the household total)
     incomePeriod, incomeBasis   the More options selects
     people       [{ name, income }]: income undefined = leave the field alone
     bills        [{ label, amount }]: label undefined = keep the default "Bill n"
     expect       { equal, proportional, difference } as shown in the
                  "Each person, both ways" table, in creation order */
'use strict';

const URL = '/tools/split-bills-by-income/';

const more = (pounds, word) => `${pounds} ${word} than an equal share`;

const SCENARIOS = {
  // I1: incomes 3000/2000, bill 1000 → equal 500/500, proportional 600/400, +100/−100.
  i1: { people: [{ name: 'Alex', income: '3000' }, { name: 'Sam', income: '2000' }], bills: [{ label: 'Rent and bills', amount: '1000' }],
    expect: { equal: ['£500.00', '£500.00'], proportional: ['£600.00', '£400.00'], difference: [more('£100.00', 'more'), more('£100.00', 'less')] } },
  // I2: combined 5000, A 3000, B derived (2000) → the same as I1.
  i2: { mode: 'combined', combined: '5000', people: [{ name: 'Alex', income: '3000' }, { name: 'Sam' }], bills: [{ label: 'Rent and bills', amount: '1000' }],
    derived: '£2,000.00',
    expect: { equal: ['£500.00', '£500.00'], proportional: ['£600.00', '£400.00'], difference: [more('£100.00', 'more'), more('£100.00', 'less')] } },
  // I3: combined 5000, A 5001 → negative residual, rejected (on the combined income).
  i3: { mode: 'combined', combined: '5000', people: [{ name: 'Alex', income: '5001' }, { name: 'Sam' }], bills: [{ label: 'Rent and bills', amount: '1000' }],
    errors: ['The combined household income is less than Alex’s income. Check the combined income and each income you entered.'] },
  // I4: incomes 0/2000, bill 300 → equal 150/150, proportional 0/300 (zero income is valid).
  i4: { people: [{ name: 'Alex', income: '0' }, { name: 'Sam', income: '2000' }], bills: [{ label: 'Energy', amount: '300' }],
    expect: { equal: ['£150.00', '£150.00'], proportional: ['£0.00', '£300.00'], difference: [more('£150.00', 'less'), more('£150.00', 'more')] } },
  // I5: three equal incomes, two £0.01 bills → each penny to A on each line; totals 0.02/0/0, per-line rounding explained.
  i5: { people: [{ name: 'Alex', income: '1000' }, { name: 'Sam', income: '1000' }, { name: 'Jo', income: '1000' }],
    bills: [{ label: 'Bill 1', amount: '0.01' }, { label: 'Bill 2', amount: '0.01' }],
    expect: { equal: ['£0.02', '£0.00', '£0.00'], proportional: ['£0.02', '£0.00', '£0.00'], difference: ['The same as an equal share', 'The same as an equal share', 'The same as an equal share'] } },
  // I6: the same basis monthly and yearly gives the same shares (600/300).
  i6a: { people: [{ name: 'Alex', income: '2000' }, { name: 'Sam', income: '1000' }], bills: [{ label: 'Council Tax', amount: '900' }],
    expect: { equal: ['£450.00', '£450.00'], proportional: ['£600.00', '£300.00'], difference: [more('£150.00', 'more'), more('£150.00', 'less')] } },
  i6b: { incomePeriod: 'yearly', people: [{ name: 'Alex', income: '24000' }, { name: 'Sam', income: '12000' }], bills: [{ label: 'Council Tax', amount: '900' }],
    expect: { equal: ['£450.00', '£450.00'], proportional: ['£600.00', '£300.00'], difference: [more('£150.00', 'more'), more('£150.00', 'less')] } },
  // Currency precision through the page (F1–F3 for this tool): GBP, JPY (0 places), KWD (3 places).
  f1: { people: [{ name: 'Alex', income: '1000' }, { name: 'Sam', income: '1000' }, { name: 'Jo', income: '1000' }], bills: [{ label: 'Bill 1', amount: '10' }],
    expect: { equal: ['£3.34', '£3.33', '£3.33'], proportional: ['£3.34', '£3.33', '£3.33'], difference: ['The same as an equal share', 'The same as an equal share', 'The same as an equal share'] } },
  f2: { currency: 'JPY', people: [{ name: 'Alex', income: '300000' }, { name: 'Sam', income: '200000' }, { name: 'Jo', income: '100000' }], bills: [{ label: 'Bill 1', amount: '1000' }],
    expect: { equal: ['JP¥334', 'JP¥333', 'JP¥333'], proportional: ['JP¥500', 'JP¥333', 'JP¥167'], difference: [more('JP¥166', 'more'), 'The same as an equal share', more('JP¥166', 'less')] } },
  f3: { currency: 'KWD', people: [{ name: 'Alex', income: '1500' }, { name: 'Sam', income: '1000' }, { name: 'Jo', income: '500' }], bills: [{ label: 'Bill 1', amount: '1.000' }],
    expect: { equal: ['KWD 0.334', 'KWD 0.333', 'KWD 0.333'], proportional: ['KWD 0.500', 'KWD 0.333', 'KWD 0.167'], difference: [more('KWD 0.166', 'more'), 'The same as an equal share', more('KWD 0.166', 'less')] } },
  // Review examples (no fixture): the approved W04 print example (two people, seven bills) and the long one (F11).
  household: { people: [{ name: 'Priya', income: '3100.00' }, { name: 'Tom', income: '2300.00' }],
    bills: [{ label: 'Council Tax', amount: '156.00' }, { label: 'Energy', amount: '142.00' }, { label: 'Water', amount: '38.50' }, { label: 'Broadband', amount: '32.00' },
      { label: 'Home insurance', amount: '18.40' }, { label: 'TV licence', amount: '14.08' }, { label: 'Streaming', amount: '17.99' }],
    expect: { equal: ['£209.49', '£209.48'], proportional: ['£240.52', '£178.45'], difference: [more('£31.03', 'more'), more('£31.03', 'less')] } },
  long: { people: [{ name: 'Alexandra Montgomery-Hughes', income: '4250.00' }, { name: 'Kwame', income: '2980.00' }, { name: 'Priya', income: '3100.00' }, { name: 'Tom', income: '1870.00' }],
    bills: [['Council Tax', '212.00'], ['Gas and electricity', '236.50'], ['Water', '61.20'], ['Broadband', '38.00'], ['Contents insurance', '24.75'], ['TV licence', '14.54'],
      ['Streaming services', '31.97'], ['Cleaner (fortnightly)', '120.00'], ['Window cleaner', '18.00'], ['Garden waste collection', '5.50'], ['Shared mobile plan', '44.00'], ['Boiler cover', '16.99']]
      .map(([label, amount]) => ({ label, amount })),
    expect: { equal: ['£205.89', '£205.88', '£205.85', '£205.83'], proportional: ['£286.87', '£201.14', '£209.23', '£126.21'] } },
  // Combined household income with three people, a weekly bill period and gross pay (review example).
  combined3: { mode: 'combined', combined: '6,750', period: 'weekly', incomeBasis: 'gross',
    people: [{ name: 'Mei', income: '3,250' }, { name: 'Jordan', income: '2,100' }, { name: 'Sasha' }],
    bills: [{ label: 'Food shop', amount: '142.60' }, { label: 'Energy', amount: '38.25' }, { label: 'Cleaner', amount: '45' }],
    derived: '£1,400.00' }
};

// F15 maximum: 20 people and 100 bills (built, not written out).
SCENARIOS.max = {
  people: Array.from({ length: 20 }, (_, i) => ({ name: `Housemate ${String.fromCharCode(65 + i)}`, income: String(1000 + i * 175) })),
  bills: Array.from({ length: 100 }, (_, i) => ({ label: `Shared cost ${i + 1}`, amount: `${(i % 9) * 11 + 7}.${String((i * 37) % 100).padStart(2, '0')}` }))
};

async function confirmIfAsked(page) {
  const dialog = page.locator('#confirm-dialog');
  if (await dialog.isVisible()) await dialog.locator('[data-confirm="yes"]').click();
}

/** Adds or removes rows until the group has `count`. Adding through the page's own
    button keeps identities and default names exactly as a person would get them. */
async function setRows(page, group, count) {
  const rows = page.locator(`[data-rows="${group}"] [data-row]`);
  let n = await rows.count();
  const add = page.locator(`[data-rows="${group}"] [data-row-add]`);
  for (; n < count; n++) await add.click();
  for (; n > count; n--) {
    await rows.last().locator('[data-row-remove]').click();
    await confirmIfAsked(page);
  }
}

/** Fills the form for a scenario (an id from SCENARIOS, or an object). Does not submit. */
async function fill(page, scenario) {
  const s = typeof scenario === 'string' ? SCENARIOS[scenario] : scenario;
  if (s.currency) { await page.selectOption('#f-currency', s.currency); await confirmIfAsked(page); }
  if (s.period) await page.selectOption('#f-period', s.period);
  if (s.periodLabel !== undefined) await page.fill('#f-periodLabel', s.periodLabel);
  await setRows(page, 'bills', s.bills.length);
  for (const [i, bill] of s.bills.entries()) {
    if (bill.label !== undefined) await page.fill(`#f-bills-${i}-label`, bill.label);
    await page.fill(`#f-bills-${i}-amount`, bill.amount);
  }
  await page.check(`input[name="incomeMode"][value="${s.mode || 'individual'}"]`);
  if (s.combined !== undefined) await page.fill('#f-combinedIncome', s.combined);
  if (s.incomePeriod || s.incomeBasis) {
    const more = page.locator('details.more', { has: page.locator('#f-incomePeriod') });
    if (await more.getAttribute('open') === null) await more.locator('summary').click();
    if (s.incomePeriod) await page.selectOption('#f-incomePeriod', s.incomePeriod);
    if (s.incomeBasis) await page.selectOption('#f-incomeBasis', s.incomeBasis);
  }
  await setRows(page, 'members', s.people.length);
  for (const [i, person] of s.people.entries()) {
    await page.fill(`#f-members-${i}-name`, person.name);
    if (person.income !== undefined) await page.fill(`#f-members-${i}-income`, person.income);
  }
}

/** The "Each person, both ways" table: [{ name, share, equal, proportional, difference }] in order. */
async function comparison(page) {
  return page.$$eval('#result-people tbody tr', rows => rows.map(row => {
    const cells = [...row.children].map(c => c.textContent.replace(/\s+/g, ' ').trim());
    return { name: cells[0], share: cells[1], equal: cells[2], proportional: cells[3], difference: cells[4] };
  }));
}

module.exports = { URL, SCENARIOS, fill, setRows, confirmIfAsked, comparison };

/* What scripts/review-evidence.cjs captures for founder review. */
const EVIDENCE = {
  pages: [
    { name: 'empty', url: URL },
    { name: 'tools-hub', url: '/tools/' },
    { name: 'guide', url: '/guides/how-to-split-bills-by-income/' }
  ],
  results: [
    { name: 'result-household', scenario: 'household', what: 'Two people, seven monthly bills (the approved W04 print example)' },
    { name: 'result-combined', scenario: 'combined3', what: 'Combined household income: the third person’s income worked out and shown read-only; weekly bills, gross pay' },
    { name: 'result-rounding', scenario: 'i5', what: 'Two £0.01 bills between three equal incomes: per-line rounding explained (fixture I5)' },
    { name: 'result-zero-income', scenario: 'i4', what: 'A zero income is valid (fixture I4)' }
  ],
  errors: [
    { name: 'errors-residual', what: 'Validation: a combined income below the entered incomes is rejected (fixture I3)', scenario: 'i3' },
    { name: 'errors-missing', what: 'Validation: missing incomes and a missing bill amount, each named (R3, fixture I7)', scenario: {
      people: [{ name: 'Alex', income: '' }, { name: 'Sam', income: '2000' }], bills: [{ label: 'Energy', amount: '120' }, { label: 'Water', amount: '' }] } }
  ],
  print: [
    { name: 'household', scenario: 'household', what: 'Two people, seven bills (default: no incomes or percentages)' },
    { name: 'household-shares', scenario: 'household', options: ['shares'], what: 'Income percentages printed (option ticked)' },
    { name: 'combined-incomes', scenario: 'combined3', options: ['shares', 'incomes'], what: 'Three people, combined income, incomes and percentages printed (both options ticked)' },
    { name: 'long', scenario: 'long', what: 'Four people, twelve bills: stacked bill table (F11 long print)' },
    { name: 'max', scenario: 'max', what: '20 people, 100 bills: the limits (F15), continued in readable chunks' }
  ]
};

module.exports.EVIDENCE = EVIDENCE;
