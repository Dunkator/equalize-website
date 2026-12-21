/* Household bills calculator: named scenarios, shared by the e2e spec
   (household-bills-calculator.spec.cjs) and the founder review evidence script
   (scripts/review-evidence.cjs). Each scenario is plain data: what a person
   types, and the figures the approved fixtures (docs/w06-p04-batch2-approved.md
   §D: F01–F04, H01, X01) say the page must show. fill() drives the real form.

   expect: [average weekly, average monthly, annualised cost estimate], as the
   result tiles show them (KWD uses a no-break space after the code). */
'use strict';

const URL = '/tools/household-bills-calculator/';
const GUIDE = '/guides/how-to-work-out-household-bills/';
const NBSP = '\u00a0';

const bill = (label, amount, cadence = 'monthly') => ({ label, amount, cadence });
const many = (n, make) => Array.from({ length: n }, (_, i) => make(i));

const SCENARIOS = {
  // F01: factors 52/26/12/4/1; GBP 40 weekly + 100 monthly + 120 yearly.
  f01: { bills: [bill('Cleaner', '40', 'weekly'), bill('Energy', '100', 'monthly'), bill('Home insurance', '120', 'yearly')],
    expect: ['£65.38', '£283.33', '£3,400.00'] },
  // F02: aggregate rounding and currency precision. Six GBP 0.01 yearly rows, blank names.
  f02gbp: { bills: many(6, () => bill('', '0.01', 'yearly')), expect: ['£0.00', '£0.01', '£0.06'] },
  f02jpy: { currency: 'JPY', bills: [bill('Subscription', '6', 'yearly')], expect: ['JP¥0', 'JP¥1', 'JP¥6'] },
  f02kwd: { currency: 'KWD', bills: [bill('Subscription', '0.006', 'yearly')], expect: [`KWD${NBSP}0.000`, `KWD${NBSP}0.001`, `KWD${NBSP}0.006`] },
  // F03: GBP 10 every two weeks + GBP 25 every three months.
  f03: { bills: [bill('Window cleaner', '10', 'biweekly'), bill('Boiler cover', '25', 'quarterly')], expect: ['£6.92', '£30.00', '£360.00'] },
  // F04: two unnamed bills; the spec removes the first and checks the second keeps "Bill 2".
  f04: { bills: [bill('', '12.50', 'monthly'), bill('', '30', 'quarterly')], expect: ['£5.19', '£22.50', '£270.00'] },
  // H01: a weekly £1 bill is annualised at £52, labelled as an estimate (a real year can have 53 dates).
  h01: { bills: [bill('Weekly bill', '1', 'weekly')], expect: ['£1.00', '£4.33', '£52.00'] },
  // Review example: a typical mix of frequencies, as the education describes.
  mixed: { bills: [
    bill('Energy', '142', 'monthly'), bill('Water', '38.50', 'monthly'), bill('Broadband', '32', 'monthly'), bill('Mobile phones', '24', 'monthly'),
    bill('Veg box', '22', 'weekly'), bill('Window cleaner', '12', 'biweekly'), bill('Boiler cover', '45', 'quarterly'),
    bill('Home insurance', '216', 'yearly'), bill('Streaming', '10.99', 'monthly'), bill('TV licence', '174.50', 'yearly')
  ], expect: ['£96.08', '£416.37', '£4,996.38'] },
  // Long and maximum fixtures (F15 limits, long print): 40 and 100 bills, every cadence.
  long: { bills: many(40, i => bill(`Household bill number ${i + 1}`, `${(i * 7.25 + 9.99).toFixed(2)}`, ['weekly', 'biweekly', 'monthly', 'quarterly', 'yearly'][i % 5])) },
  max: { bills: many(100, i => bill(`Bill with a longer descriptive name ${i + 1}`, '999,999,999', ['weekly', 'biweekly', 'monthly', 'quarterly', 'yearly'][i % 5])),
    expect: ['£36,538,461,501.92', '£158,333,333,175.00', '£1,899,999,998,100.00'] }
};

async function confirmIfAsked(page) {
  const dialog = page.locator('#confirm-dialog');
  if (await dialog.isVisible()) await dialog.locator('[data-confirm="yes"]').click();
}

async function setRows(page, count) {
  const rows = page.locator('[data-rows="bills"] [data-row]');
  while (await rows.count() < count) await page.click('[data-rows="bills"] [data-row-add]');
  while (await rows.count() > count) {
    await rows.last().locator('[data-row-remove]').click();
    await confirmIfAsked(page);
  }
}

/** Fills the form for a scenario (an id from SCENARIOS, or an object). Does not submit.
    Twelve rows or more are filled in one step in the page (same fields, same events), to keep tests fast. */
async function fill(page, scenario) {
  const s = typeof scenario === 'string' ? SCENARIOS[scenario] : scenario;
  if (s.currency) { await page.selectOption('#f-currency', s.currency); await confirmIfAsked(page); }
  await setRows(page, s.bills.length);
  if (s.bills.length >= 12) {
    await page.evaluate(list => list.forEach((b, i) => {
      const set = (id, value) => {
        const el = document.getElementById(id);
        el.value = value;
        el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
      };
      set(`f-bills-${i}-label`, b.label);
      set(`f-bills-${i}-amount`, b.amount);
      set(`f-bills-${i}-cadence`, b.cadence);
    }), s.bills);
    return;
  }
  for (const [i, b] of s.bills.entries()) {
    await page.fill(`#f-bills-${i}-label`, b.label);
    await page.fill(`#f-bills-${i}-amount`, b.amount);
    await page.selectOption(`#f-bills-${i}-cadence`, b.cadence);
  }
}

/** [weekly, monthly, annualised] as the result tiles show them. */
async function shownFigures(page) {
  return page.$$eval('#result-tiles .tile__value', els => els.map(el => el.textContent.trim()));
}

module.exports = { URL, GUIDE, SCENARIOS, fill, setRows, confirmIfAsked, shownFigures };

/* What scripts/review-evidence.cjs captures for founder review. */
const EVIDENCE = {
  pages: [
    { name: 'empty', url: URL },
    { name: 'tools-hub', url: '/tools/' },
    { name: 'guide', url: GUIDE }
  ],
  results: [
    { name: 'result-mixed', scenario: 'mixed', what: 'Ten bills on five different schedules' },
    { name: 'result-f01', scenario: 'f01', what: 'Weekly, monthly and yearly bills (fixture F01)' },
    { name: 'result-kwd', scenario: 'f02kwd', what: 'Kuwaiti dinar, three decimal places (fixture F02)' }
  ],
  errors: [
    { name: 'errors-rows', what: 'Validation: each message names the bill (R3)', scenario: {
      bills: [bill('Energy', '', 'monthly'), bill('', '12.345', 'weekly'), bill('Water', '0', 'monthly')] } }
  ],
  print: [
    { name: 'mixed', scenario: 'mixed', what: 'Ten bills, with space for notes (default)' },
    { name: 'f01', scenario: 'f01', what: 'Three bills (fixture F01)' },
    { name: 'long', scenario: 'long', what: '40 bills: compact table, continuation headings' },
    { name: 'max', scenario: 'max', what: '100 bills at the amount limit (F15)' }
  ]
};

module.exports.EVIDENCE = EVIDENCE;
