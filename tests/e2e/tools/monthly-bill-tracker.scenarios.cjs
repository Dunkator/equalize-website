/* Monthly bill tracker: named scenarios, shared by the e2e spec
   (monthly-bill-tracker.spec.cjs) and the founder review evidence script
   (scripts/review-evidence.cjs). Each scenario is plain data: the bills a
   person types, the month to show and, where a fixture needs one, the date
   that is "today" (the spec fixes the browser clock to it; the evidence script
   uses the real date). `expect` holds what the approved fixtures
   (docs/w06-p04-batch2-approved.md §D, B01–B07 and X01) say the page must show.
   fill() drives the real form; it never submits. */
'use strict';

const URL = '/tools/monthly-bill-tracker/';

const bill = (label, amount, cadence, date) => ({ label, amount, cadence, date });

/* Dense month for print continuation (B07): eight bills on the 1st, four on the
   15th, two weekly bills and a month-end date, in a six-week month (May 2027). */
const DENSE = [
  bill('Rent', '950', 'monthly', '2027-01-01'), bill('Council tax', '142', 'monthly', '2027-01-01'),
  bill('Energy', '118.40', 'monthly', '2027-01-01'), bill('Water', '38.50', 'monthly', '2027-01-01'),
  bill('Broadband', '32', 'monthly', '2027-01-01'), bill('Mobile phone', '18', 'monthly', '2027-01-01'),
  bill('Car insurance', '46.20', 'monthly', '2027-01-01'), bill('Gym membership', '29.99', 'monthly', '2027-01-01'),
  bill('Streaming', '10.99', 'monthly', '2027-01-15'), bill('Music', '11.99', 'monthly', '2027-01-15'),
  bill('Home insurance', '18.40', 'monthly', '2027-01-15'), bill('TV licence', '14.08', 'monthly', '2027-01-15'),
  bill('Window cleaner', '12', 'biweekly', '2027-01-08'), bill('Veg box', '21.50', 'weekly', '2027-01-04'),
  bill('Childminder', '85', 'weekly', '2027-01-06'), bill('Boiler cover', '96', 'quarterly', '2027-02-28'),
  bill('Savings transfer', '100', 'monthly', '2027-01-31'), bill('Car tax', '190', 'yearly', '2026-05-20')
];

/* The limit: 100 bills, some with 100-character names, crowded onto a few days. */
const LONG_NAME = 'Annual household contents and buildings insurance policy, paid by direct debit from the joint acc';
const MAX = Array.from({ length: 100 }, (_, i) => bill(
  i % 25 === 0 ? LONG_NAME.slice(0, 98) + String(i).padStart(2, '0') : `Bill number ${i + 1}`,
  `${(i % 9) + 1}.${String(i % 100).padStart(2, '0')}`,
  ['monthly', 'monthly', 'monthly', 'weekly', 'quarterly'][i % 5],
  `2027-01-${String([1, 1, 15, 28, 31, 3, 10][i % 7]).padStart(2, '0')}`));

const SCENARIOS = {
  // B01: five weekly and three fortnightly payments, GBP 120 scheduled, stable same-day order.
  b01: { month: '2027-01', bills: [bill('Veg box', '18', 'weekly', '2027-01-01'), bill('Cleaner', '10', 'biweekly', '2027-01-01')],
    expect: { total: '£120.00', count: 8, payments: [
      ['2027-01-01', 'Veg box', '£18.00'], ['2027-01-01', 'Cleaner', '£10.00'], ['2027-01-08', 'Veg box', '£18.00'],
      ['2027-01-15', 'Veg box', '£18.00'], ['2027-01-15', 'Cleaner', '£10.00'], ['2027-01-22', 'Veg box', '£18.00'],
      ['2027-01-29', 'Veg box', '£18.00'], ['2027-01-29', 'Cleaner', '£10.00']] } },
  // B02: monthly from the 31st clamps to Feb 28 (29 in a leap year) and recovers in March.
  b02feb: { month: '2027-02', bills: [bill('Rent', '950', 'monthly', '2027-01-31')],
    expect: { total: '£950.00', count: 1, payments: [['2027-02-28', 'Rent', '£950.00', 'Moved from the 31st']] } },
  b02leap: { month: '2028-02', bills: [bill('Rent', '950', 'monthly', '2027-01-31')],
    expect: { total: '£950.00', count: 1, payments: [['2028-02-29', 'Rent', '£950.00', 'Moved from the 31st']] } },
  b02mar: { month: '2027-03', bills: [bill('Rent', '950', 'monthly', '2027-01-31')],
    expect: { total: '£950.00', count: 1, payments: [['2027-03-31', 'Rent', '£950.00']] } },
  // B02: yearly from Feb 29 is Feb 28 in other years and recovers on a leap year.
  b02yearly: { month: '2029-02', bills: [bill('Licence', '169.50', 'yearly', '2028-02-29')],
    expect: { total: '£169.50', count: 1, payments: [['2029-02-28', 'Licence', '£169.50', 'Moved from the 29th']] } },
  b02yearlyLeap: { month: '2032-02', bills: [bill('Licence', '169.50', 'yearly', '2028-02-29')],
    expect: { total: '£169.50', count: 1, payments: [['2032-02-29', 'Licence', '£169.50']] } },
  // B03: quarterly from Nov 30 → Feb 28 → May 30.
  b03feb: { month: '2027-02', bills: [bill('Boiler cover', '96', 'quarterly', '2026-11-30')],
    expect: { total: '£96.00', count: 1, payments: [['2027-02-28', 'Boiler cover', '£96.00', 'Moved from the 30th']] } },
  b03may: { month: '2027-05', bills: [bill('Boiler cover', '96', 'quarterly', '2026-11-30')],
    expect: { total: '£96.00', count: 1, payments: [['2027-05-30', 'Boiler cover', '£96.00']] } },
  // B03: a future anchor leaves the month before it empty (a valid, explicit empty state) with a future next payment.
  b03empty: { month: '2027-02', today: '2027-02-10', bills: [bill('Gym', '29.99', 'monthly', '2027-03-15')],
    expect: { total: '£0.00', count: 0, payments: [], next: ['£29.99', 'Gym', 'Monday 15 March 2027'] } },
  // B03: December 2100 is the last valid month.
  b03edge: { month: '2100-12', bills: [bill('Rent', '950', 'monthly', '2100-12-01')],
    expect: { total: '£950.00', count: 1, payments: [['2100-12-01', 'Rent', '£950.00']] } },
  // B04: two bills with the same name on the same day stay separate.
  b04: { month: '2027-01', bills: [bill('Rent', '400', 'monthly', '2027-01-01'), bill('Rent', '400', 'monthly', '2027-01-01')],
    expect: { total: '£800.00', count: 2, payments: [['2027-01-01', 'Rent', '£400.00'], ['2027-01-01', 'Rent', '£400.00']] } },
  // B05: Jan 1 paid; Jan 3 overdue on Jan 10; Jan 20 next; after Jan 20 is paid the next is in February.
  b05: { month: '2027-01', today: '2027-01-10',
    bills: [bill('Rent', '30', 'monthly', '2027-01-01'), bill('Water', '10', 'monthly', '2027-01-03'), bill('Phone', '20', 'monthly', '2027-01-20')],
    paid: [['2027-01-01', 'Rent']],
    expect: { total: '£60.00', paid: '£30.00', outstanding: '£30.00', count: 3, overdue: ['Water'], next: ['£20.00', 'Phone', 'Wednesday 20 January 2027'],
      nextAfter: ['£30.00', 'Rent', 'Monday 1 February 2027'] } },
  // X01 currencies: JPY has no decimals, KWD three.
  jpy: { currency: 'JPY', month: '2027-01', bills: [bill('Rent', '85000', 'monthly', '2027-01-25'), bill('Bento', '1200', 'weekly', '2027-01-04')],
    expect: { total: 'JP¥89,800', count: 5 } },
  kwd: { currency: 'KWD', month: '2027-01', bills: [bill('Rent', '250.125', 'monthly', '2027-01-01'), bill('Phone', '4.005', 'biweekly', '2027-01-07')],
    expect: { total: 'KWD\u00a0258.135', count: 3 } },
  // Review and print examples (B07).
  household: { month: '2027-01', today: '2027-01-12', weekStart: 'monday',
    bills: [bill('Rent', '950', 'monthly', '2027-01-01'), bill('Council tax', '142', 'monthly', '2027-01-01'), bill('Energy', '118.40', 'monthly', '2027-01-05'),
      bill('Broadband', '32', 'monthly', '2027-01-12'), bill('Veg box', '21.50', 'weekly', '2027-01-04'), bill('Streaming', '10.99', 'monthly', '2026-12-31')],
    paid: [['2027-01-01', 'Rent'], ['2027-01-01', 'Council tax']] },
  sunday: { month: '2027-01', today: '2027-01-12', weekStart: 'sunday',
    bills: [bill('Rent', '1450', 'monthly', '2027-01-01'), bill('Electric', '96.10', 'monthly', '2027-01-18'), bill('Internet', '59.99', 'monthly', '2027-01-09'),
      bill('Daycare', '240', 'weekly', '2027-01-04'), bill('Car payment', '389', 'monthly', '2026-11-30')], currency: 'USD' },
  dense: { month: '2027-05', today: '2027-05-12', bills: DENSE },
  max: { month: '2027-01', today: '2027-01-12', bills: MAX },
  empty: { month: '2027-02', today: '2027-02-10', bills: [bill('Gym', '29.99', 'monthly', '2027-03-15')] }
};
SCENARIOS.householdAgenda = { ...SCENARIOS.household, formats: ['agenda'] };
SCENARIOS.householdBoth = { ...SCENARIOS.household, formats: ['calendar', 'agenda'] };
SCENARIOS.sundayBoth = { ...SCENARIOS.sunday, formats: ['calendar', 'agenda'] };
SCENARIOS.denseBoth = { ...SCENARIOS.dense, formats: ['calendar', 'agenda'] };
SCENARIOS.maxBoth = { ...SCENARIOS.max, formats: ['calendar', 'agenda'] };
SCENARIOS.emptyBoth = { ...SCENARIOS.empty, formats: ['calendar', 'agenda'] };

async function confirmIfAsked(page) {
  const dialog = page.locator('#confirm-dialog');
  if (await dialog.isVisible()) await dialog.locator('[data-confirm="yes"]').click();
}

async function setRows(page, count) {
  const rows = page.locator('[data-rows="bills"] [data-row]');
  if (count > 12) {
    // Many rows: add them in the page (the same Add button, without a round trip per click).
    await page.evaluate(n => { const add = document.querySelector('[data-rows="bills"] [data-row-add]'); while (document.querySelectorAll('[data-rows="bills"] [data-row]').length < n) add.click(); }, count);
  }
  while (await rows.count() < count) await page.click('[data-rows="bills"] [data-row-add]');
  while (await rows.count() > count) {
    await rows.last().locator('[data-row-remove]').click();
    await confirmIfAsked(page);
  }
}

/** Fills the form for a scenario (an id from SCENARIOS, or an object). Does not submit. */
async function fill(page, scenario) {
  const s = typeof scenario === 'string' ? SCENARIOS[scenario] : scenario;
  if (s.currency) { await page.selectOption('#f-currency', s.currency); await confirmIfAsked(page); }
  await setRows(page, s.bills.length);
  if (s.bills.length > 12) {
    // Long fixtures: set every value in the page and fire the events a person's typing would.
    await page.evaluate(list => list.forEach((b, i) => {
      const set = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
      set(`f-bills-${i}-label`, b.label); set(`f-bills-${i}-amount`, b.amount); set(`f-bills-${i}-cadence`, b.cadence); set(`f-bills-${i}-firstDueDate`, b.date);
    }), s.bills);
  } else {
    for (const [i, b] of s.bills.entries()) {
      if (b.label !== undefined) await page.fill(`#f-bills-${i}-label`, b.label);
      await page.fill(`#f-bills-${i}-amount`, b.amount);
      await page.selectOption(`#f-bills-${i}-cadence`, b.cadence);
      await page.fill(`#f-bills-${i}-firstDueDate`, b.date);
    }
  }
  if (s.month) {
    await page.selectOption('#f-month', s.month.slice(5, 7));
    await page.fill('#f-year', s.month.slice(0, 4));
  }
  if (s.weekStart) await page.selectOption('#f-weekStart', s.weekStart === 'sunday' ? '6' : '0');
  // What to print is part of a print scenario (the export bar is hidden until a result).
  if (s.formats) await page.evaluate(f => { for (const box of document.querySelectorAll('input[name="print-format"]')) box.checked = f.includes(box.value); }, s.formats);
}

/** The agenda's payment entry for a bill name on a date. */
const payment = (page, date, label) => page.locator(`#result-agenda li[data-date="${date}"] li[data-occurrence]`, { has: page.locator('strong', { hasText: new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }) });

/** Ticks the scenario's paid payments, after a result. */
async function tickPaid(page, scenario) {
  const s = typeof scenario === 'string' ? SCENARIOS[scenario] : scenario;
  for (const [date, label] of s.paid || []) await payment(page, date, label).first().locator('input[type=checkbox]').check();
}

/** Every payment in the agenda, in order: [date, name, amount, detail]. */
async function shownPayments(page) {
  return page.$$eval('#result-agenda li[data-occurrence]', els => els.map(el => [
    el.closest('li[data-date]').dataset.date,
    el.querySelector('strong').textContent,
    el.querySelector('strong').nextSibling.textContent.trim(),
    el.querySelector('[data-detail]').textContent
  ]));
}

module.exports = { URL, SCENARIOS, fill, setRows, confirmIfAsked, tickPaid, payment, shownPayments };

/* What scripts/review-evidence.cjs captures for founder review. It uses the
   real date as "today", so overdue and paid states depend on the day it runs. */
const EVIDENCE = {
  pages: [
    { name: 'empty', url: URL },
    { name: 'tools-hub', url: '/tools/' },
    { name: 'guide', url: '/guides/how-to-track-monthly-bills/' }
  ],
  results: [
    { name: 'result-household', scenario: 'household', what: 'Six bills in January 2027, Monday weeks: agenda, calendar and totals' },
    { name: 'result-b01', scenario: 'b01', what: 'Five weekly and three fortnightly payments in January 2027 (fixture B01)' },
    { name: 'result-clamped', scenario: 'b02feb', what: 'A bill due on the 31st, moved to 28 February 2027 (fixture B02)' },
    { name: 'result-empty-month', scenario: 'empty', what: 'A valid month with no payments, and the next one in March (fixture B03)' },
    { name: 'result-sunday-usd', scenario: 'sunday', what: 'US dollars, Sunday weeks' }
  ],
  errors: [
    { name: 'errors-bills', what: 'Validation: each message names the bill (R3)', scenario: {
      month: '2027-01', bills: [bill('Rent', '', 'monthly', '2027-01-01'), bill('Energy', '12.345', 'monthly', ''), bill('Water', '0', 'monthly', '2027-01-03')] } }
  ],
  print: [
    { name: 'calendar', scenario: 'household', what: 'Month calendar, Monday weeks, January 2027' },
    { name: 'calendar-sunday', scenario: 'sunday', what: 'Month calendar, Sunday weeks, US dollars' },
    { name: 'calendar-dense', scenario: 'dense', what: 'Dense six-week month: crowded days continue below the grid (B07)' },
    { name: 'calendar-max', scenario: 'max', what: '100 bills, the limit: date-linked continuation (B07, F15)' },
    { name: 'agenda', scenario: 'householdAgenda', what: 'Agenda list with totals only (calendar unticked)' },
    { name: 'dense-both', scenario: 'denseBoth', what: 'Dense month, calendar and agenda together' },
    { name: 'empty-month', scenario: 'emptyBoth', what: 'A valid month with no payments: calendar and agenda' }
  ]
};

module.exports.EVIDENCE = EVIDENCE;
