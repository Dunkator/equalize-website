/* Grocery budget calculator: named scenarios, shared by the e2e spec
   (grocery-budget-calculator.spec.cjs) and the founder review evidence script
   (scripts/review-evidence.cjs). Each scenario is plain data: what a person
   types, and what the approved fixtures (docs/w06-p04-batch2-approved.md §D,
   G01–G14) say the page must show. fill() drives the real form.

   expect:
     tiles    { key: shown value } for the result tiles (data-key: budget,
              unallocated, left, over, daily, person); a null value means absent
     periods  { label: value } rows of the period equivalents table
     rows     [[category, (share), amount]] allocation rows, Unallocated last
     usage    text the "Budget used / allocated" line contains
     daily    text the daily line contains (null: no daily line at all) */
'use strict';

const URL = '/tools/grocery-budget-calculator/';

const january = { start: '2027-01-01', end: '2027-01-07', asOf: '2027-01-05' };

const SCENARIOS = {
  // G01: fixed allocations, household size, weekly → monthly estimate.
  g01: { budget: '100', period: 'weekly', size: '4', mode: 'amount',
    categories: [{ label: 'Produce', amount: '30' }, { label: 'Pantry', amount: '25' }],
    expect: { tiles: { budget: '£100.00', unallocated: '£45.00', person: '£25.00', left: null, daily: null },
      periods: { 'Weekly budget': '£100.00', 'Estimated monthly equivalent': '£433.33' },
      rows: [['Produce', '£30.00'], ['Pantry', '£25.00'], ['Unallocated', '£45.00']], usage: '55.00% of the budget is allocated' } },
  // G01: budget only, a calendar month → weekly estimate; no categories.
  g01b: { budget: '120',
    expect: { tiles: { budget: '£120.00', unallocated: '£120.00', person: null },
      periods: { 'Monthly budget': '£120.00', 'Estimated weekly equivalent': '£27.69' }, rows: [['Unallocated', '£120.00']], usage: '0.00% of the budget is allocated', daily: null } },
  // G02: basis-point allocation with an implicit 25%: one penny each.
  g02: { budget: '0.03', mode: 'percentage', categories: [{ label: 'Fresh', percent: '50' }, { label: 'Frozen', percent: '25' }],
    expect: { tiles: { unallocated: '£0.01' }, rows: [['Fresh', '50%', '£0.01'], ['Frozen', '25%', '£0.01'], ['Unallocated', '', '£0.01']] } },
  // G02: a one-penny tie goes to the category, not the implicit unallocated slice.
  g02b: { budget: '0.01', mode: 'percentage', categories: [{ label: 'Fresh', percent: '50' }],
    expect: { tiles: { unallocated: '£0.00' }, rows: [['Fresh', '50%', '£0.01'], ['Unallocated', '', '£0.00']] } },
  // G02: equal JPY shares tie by creation order (first row), whatever the names.
  g02c: { currency: 'JPY', budget: '1', mode: 'percentage', categories: [{ label: 'Later', percent: '50' }, { label: 'Earlier', percent: '50' }],
    expect: { rows: [['Later', '50%', 'JP¥1'], ['Earlier', '50%', 'JP¥0'], ['Unallocated', '', 'JP¥0']] } },
  // G03: zero allocations are valid.
  g03zero: { budget: '40', categories: [{ label: 'Treats', amount: '0' }],
    expect: { tiles: { unallocated: '£40.00' }, rows: [['Treats', '£0.00'], ['Unallocated', '£40.00']] } },
  // G04: actual within budget, dated week.
  g04: { budget: '70', period: 'weekly', categories: [{ label: 'Produce', amount: '15' }], actual: '40', dates: january,
    expect: { tiles: { left: '£30.00', daily: '£10.00', over: null }, usage: '57.14% of the budget spent: £40.00 of £70.00.', daily: '£10.00 a day for the 3 days left (5 to 7 January 2027).' } },
  // G04: over budget: full value in text, deficit explicit, zero daily.
  g04over: { budget: '70', period: 'weekly', categories: [{ label: 'Produce', amount: '15' }], actual: '80', dates: january,
    expect: { tiles: { over: '£10.00', left: null, daily: '£0.00' }, usage: '114.29% of the budget spent: £80.00 of £70.00, £10.00 over budget.', daily: 'nothing is left to spend' } },
  // G05: explicit zero with the week ahead: all seven days remain.
  g05future: { budget: '70', period: 'weekly', actual: '0', dates: { ...january, asOf: '2026-12-31' },
    expect: { tiles: { left: '£70.00', daily: '£10.00' }, usage: '0.00% of the budget spent', daily: 'The period hasn’t started yet, so every day is left: £10.00 a day for the 7 days left (1 to 7 January 2027).' } },
  // G05: after the week: zero days and no daily figure.
  g05expired: { budget: '70', period: 'weekly', actual: '30', dates: { ...january, asOf: '2027-01-08' },
    expect: { tiles: { left: '£40.00', daily: null }, daily: 'The period ended on 7 January 2027, so there is no daily amount.' } },
  // G05: leap-year February as a calendar month.
  g05leap: { budget: '29', actual: '0', dates: { start: '2028-02-01', end: '2028-02-29', asOf: '2028-02-01' },
    expect: { tiles: { budget: '£29.00', daily: '£1.00' }, periods: { 'Monthly budget': '£29.00' }, daily: '£1.00 a day for the 29 days left (1 to 29 February 2028).' } },
  // G07: a single leap day, with and without an actual.
  g07: { budget: '100', period: 'custom', actual: '18.25', dates: { start: '2028-02-29', end: '2028-02-29', asOf: '2028-02-29' },
    expect: { tiles: { budget: '£100.00', left: '£81.75', daily: '£81.75' }, periods: { 'Budget for 29 February 2028 (1 day)': '£100.00' }, daily: '£81.75 a day for the 1 day left (29 February 2028).' } },
  g07plan: { budget: '100', period: 'custom', dates: { start: '2028-02-29', end: '2028-02-29', asOf: '2028-02-29' },
    expect: { tiles: { left: null, daily: null }, usage: 'allocated', daily: null } },
  // G08: across a month end; equivalents from the whole budget; daily rounds once.
  g08: { budget: '10', period: 'custom', actual: '1.01', dates: { start: '2027-04-29', end: '2027-05-01', asOf: '2027-04-30' },
    expect: { tiles: { left: '£8.99', daily: '£4.50' },
      periods: { 'Budget for 29 April to 1 May 2027 (3 days)': '£10.00', 'Estimated weekly equivalent': '£23.33', 'Estimated monthly equivalent': '£101.11' },
      daily: '£4.50 a day for the 2 days left (30 April to 1 May 2027).' } },
  // G09: payday to payday across a year end.
  g09: { budget: '350', period: 'custom', actual: '100', dates: { start: '2027-12-22', end: '2028-01-25', asOf: '2028-01-01' },
    expect: { tiles: { left: '£250.00', daily: '£10.00' }, periods: { 'Budget for 22 December 2027 to 25 January 2028 (35 days)': '£350.00' },
      daily: '£10.00 a day for the 25 days left (1 to 25 January 2028).' } },
  // G09: 25 February to 24 March includes 29 February in 2000 and 2028, not in 2027 or 2100.
  g09y2000: { budget: '29', period: 'custom', actual: '0', dates: { start: '2000-02-25', end: '2000-03-24', asOf: '2000-02-25' },
    expect: { tiles: { daily: '£1.00' }, periods: { 'Budget for 25 February to 24 March 2000 (29 days)': '£29.00' } } },
  g09y2028: { budget: '29', period: 'custom', actual: '0', dates: { start: '2028-02-25', end: '2028-03-24', asOf: '2028-02-25' },
    expect: { tiles: { daily: '£1.00' }, periods: { 'Budget for 25 February to 24 March 2028 (29 days)': '£29.00' } } },
  g09y2027: { budget: '28', period: 'custom', actual: '0', dates: { start: '2027-02-25', end: '2027-03-24', asOf: '2027-02-25' },
    expect: { tiles: { daily: '£1.00' }, periods: { 'Budget for 25 February to 24 March 2027 (28 days)': '£28.00' } } },
  g09y2100: { budget: '28', period: 'custom', actual: '0', dates: { start: '2100-02-25', end: '2100-03-24', asOf: '2100-02-25' },
    expect: { tiles: { daily: '£1.00' }, periods: { 'Budget for 25 February to 24 March 2100 (28 days)': '£28.00' } } },
  // G10: percentage allocations across a leap day; a penny over budget.
  g10: { budget: '10', period: 'custom', mode: 'percentage', categories: [{ label: 'Fruit', percent: '33.33' }, { label: 'Bread', percent: '33.33' }],
    actual: '10.01', dates: { start: '2028-02-28', end: '2028-03-01', asOf: '2028-03-01' },
    expect: { tiles: { over: '£0.01', daily: '£0.00', unallocated: '£3.34' }, rows: [['Fruit', '33.33%', '£3.33'], ['Bread', '33.33%', '£3.33'], ['Unallocated', '', '£3.34']],
      daily: '£0.00 a day: nothing is left to spend for the 1 day left (1 March 2028).' } },
  // G10: before the period all three days are left (still zero a day, as it is overspent); after it, no daily figure.
  g10before: { budget: '10', period: 'custom', actual: '10.01', dates: { start: '2028-02-28', end: '2028-03-01', asOf: '2028-02-27' },
    expect: { tiles: { over: '£0.01', daily: '£0.00' }, daily: '£0.00 a day: nothing is left to spend for the 3 days left (28 February to 1 March 2028).' } },
  g10after: { budget: '10', period: 'custom', actual: '10.01', dates: { start: '2028-02-28', end: '2028-03-01', asOf: '2028-03-02' },
    expect: { tiles: { over: '£0.01', daily: null }, daily: 'The period ended on 1 March 2028, so there is no daily amount.' } },
  // G12: a week from Friday 25 February 2028: the end is worked out by the core.
  g12week: { budget: '70', period: 'weekly', actual: '0', dates: { start: '2028-02-25', asOf: '2028-02-25' },
    expect: { tiles: { daily: '£10.00' }, daily: '(25 February to 2 March 2028)' } },
  g12fortnight: { budget: '140', period: 'biweekly', actual: '0', dates: { start: '2028-02-25', asOf: '2028-02-25' },
    expect: { tiles: { daily: '£10.00' }, daily: '(25 February to 9 March 2028)' } },
  // G13: one minor unit per day in JPY and KWD.
  g13jpy: { currency: 'JPY', budget: '1', period: 'custom', actual: '0', dates: { start: '2027-12-31', end: '2028-01-01', asOf: '2027-12-31' },
    expect: { tiles: { daily: 'JP¥1' }, periods: { 'Estimated weekly equivalent': 'JP¥4' } } },
  g13kwd: { currency: 'KWD', budget: '0.001', period: 'custom', actual: '0', dates: { start: '2027-12-31', end: '2028-01-01', asOf: '2027-12-31' },
    expect: { tiles: { daily: 'KWD\u00a00.001' }, periods: { 'Estimated weekly equivalent': 'KWD\u00a00.004' } } },
  g13max: { currency: 'KWD', budget: '999999999', period: 'custom', actual: '0', dates: { start: '2027-12-31', end: '2028-01-01', asOf: '2027-12-31' },
    expect: { tiles: { daily: 'KWD\u00a0499,999,999.500' }, periods: { 'Estimated weekly equivalent': 'KWD\u00a03,499,999,996.500' } } },
  // G14: the same February as custom dates and as a calendar month.
  g14custom: { budget: '280', period: 'custom', actual: '40', dates: { start: '2027-02-01', end: '2027-02-28', asOf: '2027-02-05' },
    expect: { tiles: { left: '£240.00', daily: '£10.00' }, periods: { 'Estimated monthly equivalent': '£303.33' } } },
  g14monthly: { budget: '280', actual: '40', dates: { start: '2027-02-01', end: '2027-02-28', asOf: '2027-02-05' },
    expect: { tiles: { left: '£240.00', daily: '£10.00' }, periods: { 'Monthly budget': '£280.00' } } },
  // Review examples (no fixture): a typical household month, and the maximum for print.
  family: { budget: '520', size: '4', mode: 'percentage', actual: '212.40', dates: { start: '2027-03-01', end: '2027-03-31', asOf: '2027-03-12' },
    note: 'Big shop on Saturdays; top-up shop midweek.',
    categories: [{ label: 'Fruit and veg', percent: '25' }, { label: 'Meat and fish', percent: '20' }, { label: 'Dairy and eggs', percent: '12.5' },
      { label: 'Pantry', percent: '15' }, { label: 'Frozen', percent: '7.5' }, { label: 'Household', percent: '10' }] },
  long: { budget: '1,250.00', period: 'custom', size: '6', mode: 'amount', actual: '1,310.45',
    dates: { start: '2027-12-22', end: '2028-01-25', asOf: '2028-01-10' }, note: 'Includes the holiday food shop and New Year guests.',
    categories: ['Fruit and vegetables', 'Meat, fish and alternatives', 'Dairy, eggs and chilled', 'Bakery', 'Pantry and tins', 'Breakfast and cereals',
      'Frozen food', 'Snacks and treats', 'Drinks', 'Baby and toddler', 'Household and cleaning', 'Holiday extras']
      .map((label, i) => ({ label, amount: ['180', '160', '120', '60', '110', '45', '70', '55', '80', '90', '75', '150'][i] })) }
};

async function confirmIfAsked(page) {
  const dialog = page.locator('#confirm-dialog');
  if (await dialog.isVisible()) await dialog.locator('[data-confirm="yes"]').click();
}

/** Opens the "More options" disclosure that holds a field, if it is closed. */
async function reveal(page, selector) {
  const more = page.locator('details.more', { has: page.locator(selector) });
  if (await more.count() && !(await more.evaluate(d => d.open))) await more.locator('summary').click();
}

async function setRows(page, count) {
  const rows = page.locator('[data-rows="categories"] [data-row]');
  while (await rows.count() < count) await page.click('[data-rows="categories"] [data-row-add]');
  while (await rows.count() > count) {
    await rows.last().locator('[data-row-remove]').click();
    await confirmIfAsked(page);
  }
}

/** Fills the form for a scenario (an id from SCENARIOS, or an object). Does not submit. */
async function fill(page, scenario) {
  const s = typeof scenario === 'string' ? SCENARIOS[scenario] : scenario;
  if (s.currency) { await page.selectOption('#f-currency', s.currency); await confirmIfAsked(page); }
  if (s.period) { await page.selectOption('#f-period', s.period); await confirmIfAsked(page); }
  await page.fill('#f-budget', s.budget);
  const categories = s.categories || [];
  await setRows(page, categories.length);
  if (categories.length && s.mode) { await page.check(`input[name="mode"][value="${s.mode}"]`); await confirmIfAsked(page); }
  for (const [i, c] of categories.entries()) {
    await page.fill(`#f-categories-${i}-label`, c.label);
    if (c.amount !== undefined) await page.fill(`#f-categories-${i}-amount`, c.amount);
    if (c.percent !== undefined) await page.fill(`#f-categories-${i}-percent`, c.percent);
  }
  if (s.actual !== undefined) await page.fill('#f-actualSpent', s.actual);
  if (s.dates) {
    await reveal(page, '#f-dateRange-startDate');
    if (s.dates.start !== undefined) await page.fill('#f-dateRange-startDate', s.dates.start);
    if (s.dates.end !== undefined) await page.fill('#f-dateRange-endDate', s.dates.end);
    if (s.dates.asOf !== undefined) await page.fill('#f-dateRange-asOfDate', s.dates.asOf);
  }
  if (s.size !== undefined || s.note !== undefined) {
    await reveal(page, '#f-householdSize');
    if (s.size !== undefined) await page.fill('#f-householdSize', s.size);
    if (s.note !== undefined) await page.fill('#f-note', s.note);
  }
}

/** The result tiles as { key: value }. */
async function shownTiles(page) {
  return page.$$eval('#result-tiles .tile', els => Object.fromEntries(els.map(el => [el.dataset.key, el.querySelector('.tile__value').textContent.trim()])));
}

/** Rows of a result table as arrays of trimmed cell texts. */
async function tableRows(page, id, part = 'tbody') {
  return page.$$eval(`#${id} ${part} tr`, trs => trs.map(tr => [...tr.cells].map(c => c.textContent.trim())));
}

module.exports = { URL, SCENARIOS, fill, setRows, reveal, confirmIfAsked, shownTiles, tableRows };

/* What scripts/review-evidence.cjs captures for founder review. */
const EVIDENCE = {
  pages: [
    { name: 'empty', url: URL },
    { name: 'tools-hub', url: '/tools/' },
    { name: 'guide', url: '/guides/how-to-set-a-grocery-budget/' }
  ],
  results: [
    { name: 'result-budget-only', scenario: 'g01b', what: 'Budget only: £120 for a calendar month, with the weekly estimate (fixture G01)' },
    { name: 'result-weekly', scenario: 'g01', what: 'Weekly £100 with two fixed categories and four people (fixture G01)' },
    { name: 'result-family', scenario: 'family', what: 'Monthly £520 by percentage, spending and a daily amount' },
    { name: 'result-over', scenario: 'g04over', what: 'Over budget: 114.29% in text, a capped bar and the deficit (fixtures G04, G06)' },
    { name: 'result-payday', scenario: 'g09', what: 'Payday to payday across a year end, 35 days (fixture G09)' }
  ],
  errors: [
    { name: 'errors-categories', what: 'Validation: missing budget, blank and duplicate category names, missing amount (R3)', scenario: {
      budget: '', categories: [{ label: 'Produce', amount: '30' }, { label: 'produce', amount: '' }, { label: '', amount: '5' }] } },
    { name: 'errors-dates', what: 'Validation: reversed custom dates, reported on the end date (G11)', scenario: {
      budget: '100', period: 'custom', actual: '10', dates: { start: '2027-03-01', end: '2027-02-28', asOf: '2027-03-01' } } }
  ],
  print: [
    { name: 'weekly', scenario: 'g01', what: 'Weekly budget, two categories (G01)' },
    { name: 'family', scenario: 'family', options: ['note'], what: 'Monthly by percentage with spending, the planning note ticked' },
    { name: 'over', scenario: 'g04over', what: 'Over budget (G04)' },
    { name: 'long', scenario: 'long', options: ['note', 'log'], what: 'Twelve categories, custom dates, over budget, note and spending log (maximum)' }
  ]
};

module.exports.EVIDENCE = EVIDENCE;
