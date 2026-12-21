/* Grocery budget calculator (W06-P04 C1; acceptance §D G01–G14 and X01).
   Drives the real page in the dev + Preview build: every G fixture through
   the form, the reconciliation and estimate wording, named errors (R3),
   F4–F8, F13, F15, axe, reflow, keyboard, exports and print. Scenarios are
   shared with scripts/review-evidence.cjs. */
'use strict';
const fs = require('node:fs');
const { test, expect } = require('@playwright/test');
const { DEV, open } = require('../helpers/site.cjs');
const { axeViolations } = require('../helpers/axe.cjs');
const { URL, SCENARIOS, fill, setRows, reveal, confirmIfAsked, shownTiles, tableRows } = require('./grocery-budget-calculator.scenarios.cjs');

const submit = page => page.click('#workspace button[type="submit"]');
const openTool = async page => { await open(page, URL); await expect(page.locator('#workspace')).toBeVisible(); };
async function calculate(page, scenario) {
  await openTool(page);
  await fill(page, scenario);
  await submit(page);
  await expect(page.locator('#result')).toBeVisible();
}
const errorList = page => page.locator('#error-summary li').allInnerTexts();
const text = locator => locator.evaluate(el => el.textContent.replace(/\s+/g, ' ').trim());
async function csvOf(page) {
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-action="csv"]')]);
  return { name: download.suggestedFilename(), body: fs.readFileSync(await download.path(), 'utf8') };
}
const EXPORTS = ['print', 'csv', 'copy'];

/** Checks what a scenario's expect block says the page shows. */
async function expectShown(page, expected) {
  const tiles = await shownTiles(page);
  for (const [key, value] of Object.entries(expected.tiles || {})) {
    if (value === null) expect(tiles[key], `tile ${key} absent`).toBeUndefined();
    else expect(tiles[key], `tile ${key}`).toBe(value);
  }
  if (expected.periods) {
    const rows = Object.fromEntries(await tableRows(page, 'result-periods'));
    for (const [label, value] of Object.entries(expected.periods)) expect(rows[label], label).toBe(value);
  }
  if (expected.rows) expect(await tableRows(page, 'result-table')).toEqual(expected.rows);
  if (expected.usage) expect(await text(page.locator('#result-usage-text'))).toContain(expected.usage);
  if (expected.daily === null) await expect(page.locator('#result-daily')).toHaveCount(0);
  else if (expected.daily) expect(await text(page.locator('#result-daily'))).toContain(expected.daily);
}

test.describe('fixtures through the page (G01–G14)', () => {
  for (const [id, scenario] of Object.entries(SCENARIOS).filter(([, s]) => s.expect)) {
    test(`${id.toUpperCase()}`, async ({ page }) => {
      await calculate(page, id);
      await expectShown(page, scenario.expect);
    });
  }

  test('reconciliation: twelve categories, the unallocated amount and the budget add up exactly', async ({ page }) => {
    await calculate(page, 'long');
    const minor = t => Math.round(Number(t.replace(/[£,]/g, '')) * 100);
    const rows = await tableRows(page, 'result-table');
    expect(rows).toHaveLength(13);
    expect(rows.reduce((sum, row) => sum + minor(row.at(-1)), 0)).toBe(125000);
    expect((await tableRows(page, 'result-table', 'tfoot'))[0]).toEqual(['Total budget', '£1,250.00']);
    expect(await text(page.locator('#result-method'))).toContain('add up to £1,250.00 exactly');
  });

  test('G02 and F6: renaming categories keeps identities, so a tie stays with the first created', async ({ page }) => {
    await calculate(page, 'g02c');
    await page.fill('#f-categories-0-label', 'Zed');
    await page.fill('#f-categories-1-label', 'Alpha');
    await submit(page);
    expect(await tableRows(page, 'result-table')).toEqual([['Zed', '50%', 'JP¥1'], ['Alpha', '50%', 'JP¥0'], ['Unallocated', '', 'JP¥0']]);
  });

  test('G05: a blank actual plans only; an entered zero is spending', async ({ page }) => {
    await calculate(page, { budget: '70', period: 'weekly' });
    expect((await shownTiles(page)).left).toBeUndefined();
    expect(await text(page.locator('#result-usage-text'))).toContain('0.00% of the budget is allocated');
    await page.fill('#f-actualSpent', '0');
    await submit(page);
    expect((await shownTiles(page)).left).toBe('£70.00');
    expect(await text(page.locator('#result-usage-text'))).toContain('0.00% of the budget spent: £0.00 of £70.00.');
  });

  test('G13: repeated maximum KWD inputs give identical results', async ({ page }) => {
    await calculate(page, 'g13max');
    const first = await text(page.locator('#result'));
    await submit(page);
    expect(await text(page.locator('#result'))).toBe(first);
  });

  test('estimate wording: the approved labels, the original amount beside the estimate, and the explanation', async ({ page }) => {
    await calculate(page, 'g01');
    const method = await text(page.locator('#result-method'));
    expect(method).toContain('From £100.00 a week: estimated monthly equivalent £433.33.');
    expect(method).toContain('We use 52 weeks per year to estimate an average month. Your spending in a particular month may differ.');
    await calculate(page, 'g14monthly');
    expect(Object.keys(Object.fromEntries(await tableRows(page, 'result-periods')))).toEqual(['Monthly budget', 'Estimated weekly equivalent']);
  });
});

test.describe('named errors and no partial result (G03, G05, G11, G12)', () => {
  const cases = {
    'G03 over-allocated amounts': [{ budget: '40', categories: [{ label: 'Produce', amount: '25' }, { label: 'Pantry', amount: '20' }] },
      ['The category amounts add up to more than the budget. Lower one or more of them, or raise the budget.'], 'f-categories-0-amount'],
    'G03 over-allocated percentages': [{ budget: '40', mode: 'percentage', categories: [{ label: 'Produce', percent: '50.01' }, { label: 'Pantry', percent: '50' }] },
      ['The category percentages add up to more than 100%. Lower one or more of them.'], 'f-categories-0-percent'],
    'G03 invalid precision': [{ budget: '40', mode: 'percentage', categories: [{ label: 'Produce', percent: '10.001' }] },
      ['Enter Produce’s percentage from 0 to 100, with up to two decimal places.'], 'f-categories-0-percent'],
    'G03 blank and duplicate names, missing amount and budget': [{ budget: '', categories: [{ label: 'Produce', amount: '30' }, { label: ' produce ', amount: '' }, { label: '', amount: '5' }] },
      ['Enter your grocery budget.', 'More than one category is called produce. Give each category a different name.', 'Enter an amount for produce. Enter 0 to leave it at nothing for now.', 'Enter a name for category 3.'], 'f-budget'],
    'zero budget': [{ budget: '0' }, ['Enter a budget above zero.'], 'f-budget'],
    'G05 dates without an actual': [{ budget: '70', period: 'weekly', dates: { start: '2027-01-01' } },
      ['Enter what you’ve spent so far, or 0, to see a daily amount for these dates. Or clear the dates to plan only.'], 'f-actualSpent'],
    'G11 missing custom dates': [{ budget: '100', period: 'custom' },
      ['Enter the first day your budget covers.', 'Enter the last day your budget covers. Both the first and last days count.'], 'f-dateRange-startDate'],
    'G11 reversed dates': [{ budget: '100', period: 'custom', dates: { start: '2027-03-01', end: '2027-02-28' } },
      ['Choose an end date on or after the start date.'], 'f-dateRange-endDate'],
    'G11 out of range (before 2000)': [{ budget: '100', period: 'custom', dates: { start: '1999-12-31', end: '2000-01-01' } },
      ['Enter a real start date from 2000 to 2100.'], 'f-dateRange-startDate'],
    'G11 out of range (after 2100)': [{ budget: '100', period: 'custom', dates: { start: '2100-12-31', end: '2101-01-01' } },
      ['Enter a real end date from 2000 to 2100.'], 'f-dateRange-endDate'],
    'G11 spending without an as-of date': [{ budget: '100', period: 'custom', actual: '10', dates: { start: '2027-03-01', end: '2027-03-02', asOf: '' } },
      ['Enter the date you’ve spent up to, so the days left can be counted.'], 'f-dateRange-asOfDate'],
    'G12 a week ending after 2100': [{ budget: '70', period: 'weekly', actual: '0', dates: { start: '2100-12-30', asOf: '2100-12-30' } },
      ['The week would end after 2100. Choose an earlier start date.'], 'f-dateRange-endDate'],
    'G12 a partial calendar month': [{ budget: '100', actual: '0', dates: { start: '2027-01-02', end: '2027-01-31', asOf: '2027-01-12' } },
      ['For a calendar month, use the 1st to the last day of the same month, for example 2027-02-01 to 2027-02-28. Or choose “Dates I choose”.'], 'f-dateRange-endDate'],
    'G12 a week of the wrong length': [{ budget: '70', period: 'weekly', actual: '0', dates: { start: '2027-01-01', end: '2027-01-06', asOf: '2027-01-01' } },
      ['A week runs for 7 days, counting the start date. Leave the end date blank to use the 7th day, or choose “Dates I choose”.'], 'f-dateRange-endDate'],
    'household size out of range': [{ budget: '100', size: '21' }, ['Enter the number of people as a whole number from 1 to 20.'], 'f-householdSize'],
    'household size not a whole number': [{ budget: '100', size: '2.5' }, ['Enter the number of people as a whole number from 1 to 20.'], 'f-householdSize']
  };
  for (const [label, [scenario, expected, field]] of Object.entries(cases)) {
    test(`${label}: no result, and the message is on the field to fix`, async ({ page }) => {
      await openTool(page);
      await fill(page, scenario);
      await submit(page);
      await expect(page.locator('#error-summary')).toBeVisible();
      await expect(page.locator('#result')).toBeHidden();
      expect(await errorList(page)).toEqual(expected);
      await expect(page.locator(`#${field}`)).toHaveAttribute('aria-invalid', 'true');
      await page.locator('#error-summary a').first().click();
      await expect(page.locator(`#${field}`)).toBeFocused();
      await expect(page.locator(`.ferr[data-for="${field}"]`)).toContainText(expected[0].replace(/\.$/, ''));
    });
  }

  test('G11: a partly typed date is reported as not a real date', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'desktop WebKit has no segmented date field to leave partly typed');
    await openTool(page);
    await fill(page, { budget: '100', period: 'custom', dates: { end: '2027-03-02' } });
    await page.click('#f-dateRange-startDate');
    await page.keyboard.type('12');
    expect(await page.locator('#f-dateRange-startDate').evaluate(el => el.validity.badInput)).toBe(true);
    await submit(page);
    expect(await errorList(page)).toEqual(['Enter a real start date from 2000 to 2100.']);
    await expect(page.locator('#result')).toBeHidden();
  });
});

test('F4: money parsing is strict for the currency', async ({ page }) => {
  await openTool(page);
  await fill(page, { budget: '1,234.50' });
  await submit(page);
  expect((await shownTiles(page)).budget).toBe('£1,234.50');
  for (const bad of ['1.234,50', '1e3', '12.345', '-5']) {
    await page.fill('#f-budget', bad);
    await submit(page);
    await expect(page.locator('#error-summary'), bad).toBeVisible();
    await expect(page.locator('#f-budget')).toHaveAttribute('aria-invalid', 'true');
  }
});

test.describe('G06: stale results and confirmed changes', () => {
  test('an edit makes the result stale; it can neither print nor export until recalculated', async ({ page }) => {
    await calculate(page, 'g04');
    await page.fill('#f-actualSpent', '41');
    await expect(page.locator('#result-stale')).toBeVisible();
    for (const action of EXPORTS) await expect(page.locator(`[data-action="${action}"]`)).toBeDisabled();
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    await expect(page.locator('.print-root')).toContainText('This result is out of date.');
    await expect(page.locator('.print-root')).not.toContainText('£30.00');
    await submit(page);
    for (const action of EXPORTS) await expect(page.locator(`[data-action="${action}"]`)).toBeEnabled();
  });

  test('changing the period asks first; cancelling keeps everything, including a current result', async ({ page }) => {
    await calculate(page, 'family');
    await page.selectOption('#f-period', 'weekly');
    await expect(page.locator('#confirm-dialog')).toBeVisible();
    await page.click('#confirm-dialog [data-confirm="no"]');
    await expect(page.locator('#f-period')).toHaveValue('monthly');
    await expect(page.locator('#f-budget')).toHaveValue('520');
    await expect(page.locator('#f-dateRange-startDate')).toHaveValue('2027-03-01');
    await expect(page.locator('#result-stale')).toBeHidden();
    await expect(page.locator('[data-action="csv"]')).toBeEnabled();
  });

  test('a confirmed period change clears money and dates, and keeps names, percentages, size and note', async ({ page }) => {
    await calculate(page, 'family');
    await page.selectOption('#f-period', 'weekly');
    await confirmIfAsked(page);
    await expect(page.locator('#f-period')).toHaveValue('weekly');
    for (const id of ['f-budget', 'f-actualSpent', 'f-dateRange-startDate', 'f-dateRange-endDate']) await expect(page.locator(`#${id}`)).toHaveValue('');
    await expect(page.locator('#f-categories-0-label')).toHaveValue('Fruit and veg');
    await expect(page.locator('#f-categories-0-percent')).toHaveValue('25');
    await expect(page.locator('#f-householdSize')).toHaveValue('4');
    await expect(page.locator('#f-note')).toHaveValue('Big shop on Saturdays; top-up shop midweek.');
    await expect(page.locator('#result-stale')).toBeVisible();
  });

  test('changing the allocation mode asks first when values exist; cancelling keeps them', async ({ page }) => {
    await calculate(page, 'g01');
    await page.check('input[name="mode"][value="percentage"]');
    await expect(page.locator('#confirm-dialog')).toContainText('clears the category amounts');
    await page.click('#confirm-dialog [data-confirm="no"]');
    await expect(page.locator('input[name="mode"][value="amount"]')).toBeChecked();
    await expect(page.locator('#f-categories-0-amount')).toHaveValue('30');
    await expect(page.locator('#result-stale')).toBeHidden();
    await page.check('input[name="mode"][value="percentage"]');
    await confirmIfAsked(page);
    await expect(page.locator('#f-categories-0-percent')).toBeVisible();
    await expect(page.locator('#f-categories-0-percent')).toHaveValue('');
    await expect(page.locator('#f-categories-0-label')).toHaveValue('Produce');
    await expect(page.locator('#result-stale')).toBeVisible();
  });

  test('114.29% shows a full bar and the full figure in text, with no benchmark copy', async ({ page }) => {
    await calculate(page, 'g04over');
    const meter = page.locator('#result-usage meter');
    await expect(meter).toHaveAttribute('value', '10000');
    await expect(meter).toHaveAttribute('max', '10000');
    await expect(page.locator('#result-usage-text')).toContainText('114.29%');
    const all = (await text(page.locator('main'))).toLowerCase();
    for (const phrase of ['average household', 'typical household', 'national average', 'recommended', 'benchmark', 'most families', 'most households']) expect(all).not.toContain(phrase);
  });
});

test('F7: HTML-like and formula-like category names show literally and export guarded', async ({ page }) => {
  let dialogs = 0;
  page.on('dialog', d => { dialogs++; d.dismiss(); });
  await calculate(page, { budget: '100', categories: [{ label: '<img src=x onerror=alert(1)>', amount: '10' }, { label: '=SUM(A1)', amount: '5' }] });
  expect((await tableRows(page, 'result-table'))[0][0]).toBe('<img src=x onerror=alert(1)>');
  expect(await page.locator('#result-tiles img, #result-table img, #result-usage img').count()).toBe(0);
  const { body } = await csvOf(page);
  expect(body).toContain('\r\ncategory,monthly,,\'=SUM(A1),5.00,GBP,,,,,\r\n');
  expect(body).toContain('\r\ncategory,monthly,,<img src=x onerror=alert(1)>,10.00,GBP,,,,,\r\n');
  expect(dialogs).toBe(0);
});

test.describe('exports', () => {
  test('CSV: exactly the approved columns, typed rows, a neutral filename and no planning note', async ({ page }) => {
    await calculate(page, { ...SCENARIOS.g04, size: '2', note: 'Secret plan =1+1' });
    const { name, body } = await csvOf(page);
    expect(name).toBe('grocery-budget.csv');
    expect(body).toBe('\ufeffrow_type,period,household_size,category,amount,currency,percent,start_date,end_date,as_of_date,remaining_days\r\n'
      + 'budget,weekly,2,,70.00,GBP,,2027-01-01,2027-01-07,,\r\n'
      + 'category,weekly,,Produce,15.00,GBP,,,,,\r\n'
      + 'allocated,weekly,,,15.00,GBP,,,,,\r\n'
      + 'unallocated,weekly,,,55.00,GBP,,,,,\r\n'
      + 'weekly_budget,weekly,,,70.00,GBP,,,,,\r\n'
      + 'monthly_estimate,weekly,,,303.33,GBP,,,,,\r\n'
      + 'per_person,weekly,2,,35.00,GBP,,,,,\r\n'
      + 'actual_spent,weekly,,,40.00,GBP,,,,,\r\n'
      + 'balance,weekly,,,30.00,GBP,,,,,\r\n'
      + 'daily_average,weekly,,,10.00,GBP,,2027-01-01,2027-01-07,2027-01-05,3\r\n'
      + 'utilisation_actual,weekly,,,,GBP,57.14,,,,\r\n');
    expect(body).not.toContain('Secret');
  });

  test('CSV: percentages, a signed deficit, an expired daily row and KWD precision', async ({ page }) => {
    await calculate(page, { ...SCENARIOS.g10, dates: { ...SCENARIOS.g10.dates, asOf: '2028-03-02' } });
    let { body } = await csvOf(page);
    expect(body).toContain('\r\ncategory,custom,,Fruit,3.33,GBP,33.33,,,,\r\n');
    expect(body).toContain('\r\nweekly_estimate,custom,,,23.33,GBP,,,,,\r\n');
    expect(body).toContain('\r\nbalance,custom,,,-0.01,GBP,,,,,\r\n');
    expect(body).toContain('\r\ndaily_average,custom,,,,GBP,,2028-02-28,2028-03-01,2028-03-02,0\r\n');
    expect(body).toContain('\r\nutilisation_actual,custom,,,,GBP,100.10,,,,\r\n');
    await calculate(page, 'g13kwd');
    ({ body } = await csvOf(page));
    expect(body).toContain('\r\nbudget,custom,,,0.001,KWD,,2027-12-31,2028-01-01,,\r\n');
    expect(body).toContain('\r\ndaily_average,custom,,,0.001,KWD,,2027-12-31,2028-01-01,2027-12-31,2\r\n');
  });

  test('copy summary: labelled figures with the estimate beside its original, and no planning note', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'clipboard read is Chromium-only in Playwright');
    await calculate(page, { ...SCENARIOS.g01, note: 'Private note' });
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.click('[data-action="copy"]');
    const copied = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');
    expect(copied).toBe('Grocery budget: £100.00 a week (GBP)\nCategories (by amount):\n- Produce: £30.00\n- Pantry: £25.00\nAllocated: £55.00\nUnallocated: £45.00\n'
      + 'Estimated monthly equivalent: £433.33 (from £100.00 a week)\nWe use 52 weeks per year to estimate an average month. Your spending in a particular month may differ.\n'
      + 'Per person: £25.00 per week (average for 4 people)\nBudget allocated: 55.00%');
  });
});

test('F8: calculating and exporting sends nothing and stores no entries', async ({ page }) => {
  await openTool(page);
  const requests = [];
  page.on('request', r => requests.push(r.url()));
  await fill(page, 'family');
  await submit(page);
  await expect(page.locator('#result')).toBeVisible();
  await csvOf(page);
  expect(requests.filter(u => !u.startsWith(DEV) && !u.startsWith('blob:'))).toEqual([]);
  expect(requests.filter(u => u.startsWith(DEV) && !/\.(?:js|mjs|css|svg|png|ico|woff2?)(?:\?|$)/.test(u))).toEqual([]);
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }) + document.cookie + location.href);
  for (const value of ['Fruit and veg', '520', '212.40', 'Saturdays']) expect(stored).not.toContain(value);
});

test('F15: limits are errors, never silent truncation or a partial result', async ({ page }) => {
  await openTool(page);
  await fill(page, { budget: '1000000000' });
  await submit(page);
  expect(await errorList(page)).toEqual(['The budget: enter an amount no larger than 999,999,999.']);
  await expect(page.locator('#result')).toBeHidden();
  const longName = 'L'.repeat(61);
  await fill(page, { budget: '100', categories: [{ label: longName, amount: '1' }] });
  await expect(page.locator('#f-categories-0-label')).toHaveValue(longName);
  await submit(page);
  expect(await errorList(page)).toEqual([`Shorten ${longName}’s name to 60 characters or fewer.`]);
  await page.fill('#f-categories-0-label', 'Produce');
  await fill(page, { budget: '100', categories: [{ label: 'Produce', amount: '1' }], note: 'N'.repeat(241) });
  await expect(page.locator('#f-note')).toHaveValue('N'.repeat(241));
  await submit(page);
  expect(await errorList(page)).toEqual(['Shorten the note to 240 characters or fewer.']);
  await expect(page.locator('#result')).toBeHidden();
  await setRows(page, 12);
  const add = page.locator('[data-rows="categories"] [data-row-add]');
  await expect(add).toBeDisabled();
  await expect(page.locator('[data-rows="categories"] [data-row-limit]')).toBeVisible();
});

test.describe('form behaviour', () => {
  test('R1: categories start empty; default names are editable, selected on focus, and never repeat', async ({ page }) => {
    await openTool(page);
    await expect(page.locator('[data-rows="categories"] [data-row]')).toHaveCount(0);
    await expect(page.locator('[data-mode-choice]')).toBeHidden();
    await page.click('[data-rows="categories"] [data-row-add]');
    await expect(page.locator('[data-mode-choice]')).toBeVisible();
    await expect(page.locator('#f-categories-0-label')).toBeFocused();
    expect(await page.evaluate(() => { const el = document.activeElement; return el.value.slice(el.selectionStart, el.selectionEnd); })).toBe('Category 1');
    // Untouched defaults are not work to lose: Start over asks nothing.
    await page.click('[data-action="reset"]');
    await expect(page.locator('#confirm-dialog')).toBeHidden();
    await expect(page.locator('[data-rows="categories"] [data-row]')).toHaveCount(0);
    await page.click('[data-rows="categories"] [data-row-add]');
    await page.fill('#f-categories-0-label', 'Category 2');
    await page.click('[data-rows="categories"] [data-row-add]');
    await expect(page.locator('#f-categories-1-label')).toHaveValue('Category 3');
    await page.click('[data-action="reset"]');
    await expect(page.locator('#confirm-dialog')).toBeVisible();
  });

  test('R2: fields side by side keep their controls in line when one shows an error', async ({ page }) => {
    await openTool(page);
    await fill(page, { budget: '', categories: [{ label: 'Produce', amount: '' }] });
    await submit(page);
    const top = id => page.locator(`#${id}`).evaluate(el => Math.round(el.getBoundingClientRect().top));
    expect(await top('f-budget')).toBe(await top('f-currency'));
    expect(await top('f-budget')).toBe(await top('f-period'));
    expect(await top('f-categories-0-label')).toBe(await top('f-categories-0-amount'));
  });

  test('custom dates sit under the period and are required; other periods keep them optional in step 3', async ({ page }) => {
    await openTool(page);
    await expect(page.locator('#f-dateRange-startDate')).toBeHidden();
    await page.selectOption('#f-period', 'custom');
    await expect(page.locator('#f-dateRange-startDate')).toBeVisible();
    expect(await page.locator('#f-dateRange-startDate').evaluate(el => el.closest('.wstep').querySelector('legend').textContent)).toContain('Your budget');
    await page.fill('#f-dateRange-startDate', '2027-12-22');
    await page.fill('#f-dateRange-endDate', '2028-01-25');
    await expect(page.locator('#dates-preview')).toHaveText('Your dates: 22 December 2027 to 25 January 2028, both days included.');
    await page.selectOption('#f-period', 'weekly');
    await confirmIfAsked(page);
    await reveal(page, '#f-dateRange-startDate');
    expect(await page.locator('#f-dateRange-startDate').evaluate(el => el.closest('.wstep').querySelector('legend').textContent)).toContain('Spending so far');
    await expect(page.locator('label[for="f-dateRange-endDate"]')).toHaveText('End date (optional)');
  });

  test('"Spent up to" starts as today in the visitor\'s time zone', async ({ page }) => {
    await openTool(page);
    const local = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
    await expect(page.locator('#f-dateRange-asOfDate')).toHaveValue(local);
  });

  test('changing currency asks first and clears only the amounts', async ({ page }) => {
    await openTool(page);
    await fill(page, { ...SCENARIOS.g01, actual: '12' });
    await page.selectOption('#f-currency', 'EUR');
    await expect(page.locator('#confirm-dialog')).toBeVisible();
    await confirmIfAsked(page);
    for (const id of ['f-budget', 'f-actualSpent', 'f-categories-0-amount']) await expect(page.locator(`#${id}`)).toHaveValue('');
    await expect(page.locator('#f-categories-0-label')).toHaveValue('Produce');
    await expect(page.locator('#f-householdSize')).toHaveValue('4');
  });

  test('removing a category makes the result stale and keeps the others\' identities', async ({ page }) => {
    await calculate(page, 'g02c');
    await page.locator('[data-rows="categories"] [data-row]').first().locator('[data-row-remove]').click();
    await expect(page.locator('#result-stale')).toBeVisible();
    await submit(page);
    expect(await tableRows(page, 'result-table')).toEqual([['Earlier', '50%', 'JP¥1'], ['Unallocated', '', 'JP¥0']]);
  });
});

test.describe('accessibility and layout', () => {
  for (const width of [320, 1280]) {
    test(`axe: empty, error and result states at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await openTool(page);
      expect(await axeViolations(page), 'empty').toEqual([]);
      await fill(page, { budget: '', period: 'custom', categories: [{ label: '', amount: '' }] });
      await submit(page);
      await expect(page.locator('#error-summary')).toBeVisible();
      expect(await axeViolations(page), 'error').toEqual([]);
      await page.click('[data-action="reset"]');
      await confirmIfAsked(page);
      await fill(page, 'family');
      await submit(page);
      await expect(page.locator('#result')).toBeVisible();
      expect(await axeViolations(page), 'result').toEqual([]);
    });

    test(`reflow: no horizontal scrolling at ${width} px with twelve categories`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await calculate(page, 'long');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }

  test('guide page: axe clean, links to the tool', async ({ page }) => {
    await open(page, '/guides/how-to-set-a-grocery-budget/');
    expect(await axeViolations(page)).toEqual([]);
    await expect(page.locator(`main a[href="${URL}"]`).first()).toBeVisible();
  });

  test('keyboard: a budget, a category and spending without a mouse', async ({ page }) => {
    await openTool(page);
    await page.focus('#f-budget');
    await page.keyboard.type('100');
    await page.focus('[data-rows="categories"] [data-row-add]');
    await page.keyboard.press('Enter');
    await expect(page.locator('#f-categories-0-label')).toBeFocused();
    await page.keyboard.type('Produce');
    await page.keyboard.press('Tab');
    await expect(page.locator('#f-categories-0-amount')).toBeFocused();
    await page.keyboard.type('30');
    await page.focus('#f-actualSpent');
    await page.keyboard.type('20');
    await page.focus('#workspace button[type="submit"]');
    await page.keyboard.press('Enter');
    await expect(page.locator('#result')).toBeVisible();
    await expect(page.locator('#result-title')).toBeFocused();
    expect((await shownTiles(page)).left).toBe('£80.00');
  });
});

test.describe('without JavaScript (F13)', () => {
  test.use({ javaScriptEnabled: false });
  test('method, worked examples and FAQs are there; the form is hidden and explained', async ({ page }) => {
    await open(page, URL);
    await expect(page.locator('h1')).toHaveText('Grocery budget calculator');
    for (const region of ['method', 'example', 'faqs']) await expect(page.locator(`[data-region="${region}"] h2`).first()).toBeVisible();
    await expect(page.locator('.notice--noscript')).toBeVisible();
    await expect(page.locator('#workspace')).toBeHidden();
  });
});

test.describe('print (Chromium page.pdf)', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'page.pdf() is Chromium-only');
  const pages = pdf => (pdf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g) || []).length;
  async function pdfOf(page, format, mode) {
    await page.check(`input[name="print-mode"][value="${mode}"]`);
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    return page.pdf({ format, preferCSSPageSize: false });
  }

  for (const [id, options, ceiling] of [['g01', [], 1], ['g01b', [], 1], ['family', ['note'], 1], ['g04over', [], 1], ['long', [], 2], ['long', ['note', 'log'], 2]]) {
    test(`page ceiling, ${id}${options.length ? ` + ${options.join(', ')}` : ''}: ≤ ${ceiling} in A4 and Letter, colour and ink`, async ({ page }) => {
      await calculate(page, id);
      for (const option of options) await page.check(`input[name="print-option"][value="${option}"]`);
      for (const format of ['A4', 'Letter']) for (const mode of ['colour', 'ink']) {
        const n = pages(await pdfOf(page, format, mode));
        expect(n, `${format} ${mode}`).toBeGreaterThan(0);
        expect(n, `${format} ${mode}`).toBeLessThanOrEqual(ceiling);
      }
    });
  }

  test('print view: summary, allocations, estimate wording, spending and dates; note and log only when ticked', async ({ page }) => {
    await calculate(page, 'family');
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    const root = page.locator('.print-root');
    for (const t of ['Grocery budget', '£520.00', 'Fruit and veg', '£130.00', 'Unallocated', '£52.00', 'Estimated weekly equivalent', '£120.00',
      'We use 52 weeks per year to estimate an average month. Your spending in a particular month may differ.', '£212.40', '£307.60', '40.85%', '1 to 31 March 2027', 'Per day, 20 days left', '£15.38']) {
      await expect(root).toContainText(t);
    }
    await expect(root).not.toContainText('Saturdays');
    await expect(root).not.toContainText('Spending log');
    await page.check('input[name="print-option"][value="note"]');
    await expect(root).toContainText('Big shop on Saturdays; top-up shop midweek.');
    await page.check('input[name="print-option"][value="log"]');
    await expect(root).toContainText('Spending log');
  });

  test('print view: over budget shows the deficit and the full percentage', async ({ page }) => {
    await calculate(page, 'g04over');
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    const root = page.locator('.print-root');
    for (const t of ['Over budget', '£10.00', '114.29%', '1 to 7 January 2027', 'nothing is left to spend']) await expect(root).toContainText(t);
  });
});
