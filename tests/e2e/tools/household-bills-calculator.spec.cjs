/* Household bills calculator (W06-P04 C3; acceptance §D: F01–F04, H01, X01).
   Drives the real page in the dev + Preview build: the fixtures, the
   definition of done (contract §8: named errors, F4–F8, F13, F15, axe,
   reflow, keyboard, print), R1–R4 and the exports. Scenarios are shared with
   scripts/review-evidence.cjs. */
'use strict';
const fs = require('node:fs');
const { test, expect } = require('@playwright/test');
const { DEV, open } = require('../helpers/site.cjs');
const { axeViolations } = require('../helpers/axe.cjs');
const { URL, GUIDE, SCENARIOS, fill, setRows, confirmIfAsked, shownFigures } = require('./household-bills-calculator.scenarios.cjs');

const submit = page => page.click('#workspace button[type="submit"]');
const openTool = async page => { await open(page, URL); await expect(page.locator('#workspace')).toBeVisible(); };
async function calculate(page, scenario) {
  await openTool(page);
  await fill(page, scenario);
  await submit(page);
  await expect(page.locator('#result')).toBeVisible();
}
const errorList = page => page.locator('#error-summary li').allInnerTexts();
const tableRows = async page => (await page.locator('#result-table tbody tr').evaluateAll(rows => rows.map(r => [...r.cells].map(c => c.textContent.trim()))));
const billNames = async page => (await tableRows(page)).map(r => r[0]);
const csvOf = async page => {
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-action="csv"]')]);
  return { name: download.suggestedFilename(), text: fs.readFileSync(await download.path(), 'utf8') };
};

test.describe('fixtures through the page', () => {
  for (const id of ['f01', 'f02gbp', 'f02jpy', 'f02kwd', 'f03', 'f04', 'h01', 'mixed']) {
    test(`${id.toUpperCase()}: weekly / monthly / annualised = ${SCENARIOS[id].expect.join(' / ')}`, async ({ page }) => {
      await calculate(page, id);
      expect(await shownFigures(page)).toEqual(SCENARIOS[id].expect);
      // Each bill appears once, in the order entered; the estimate is the table's total.
      expect(await page.locator('#result-table tbody tr').count()).toBe(SCENARIOS[id].bills.length);
      await expect(page.locator('#result-table tfoot')).toContainText(SCENARIOS[id].expect[2]);
    });
  }

  test('F01: the labels, each bill\'s factor and yearly estimate, and the factors in words', async ({ page }) => {
    await calculate(page, 'f01');
    expect(await page.locator('#result-tiles .tile__label').allInnerTexts()).toEqual(['Average weekly cost', 'Average monthly cost', 'Annualised cost estimate']);
    expect(await tableRows(page)).toEqual([
      ['Cleaner', 'Weekly (× 52)', '£40.00', '£2,080.00'],
      ['Energy', 'Monthly (× 12)', '£100.00', '£1,200.00'],
      ['Home insurance', 'Yearly (× 1)', '£120.00', '£120.00']
    ]);
    await expect(page.locator('#result-table tfoot')).toContainText('Annualised cost estimate');
    await expect(page.locator('#result-method')).toContainText('weekly × 52, every 2 weeks × 26, monthly × 12, quarterly × 4, yearly × 1');
    await expect(page.locator('#result-method')).toContainText('rounded once to the nearest £0.01');
  });

  test('F02: unnamed bills get stable "Bill n" names; JPY and KWD keep their precision', async ({ page }) => {
    await calculate(page, 'f02gbp');
    expect(await billNames(page)).toEqual(['Bill 1', 'Bill 2', 'Bill 3', 'Bill 4', 'Bill 5', 'Bill 6']);
    await calculate(page, 'f02kwd');
    expect(await tableRows(page)).toEqual([['Subscription', 'Yearly (× 1)', 'KWD\u00a00.006', 'KWD\u00a00.006']]);
    await expect(page.locator('#result-method')).toContainText('nearest KWD\u00a00.001');
  });

  test('F03: an exact month needs no rounding; an unknown cadence fails with no partial total', async ({ page }) => {
    await calculate(page, 'f03');
    await expect(page.locator('#result-method')).toContainText('The average week is rounded once to the nearest £0.01, with halves rounded up, so 52 average weeks may not add up');
    await calculate(page, 'f01');
    await expect(page.locator('#result-method')).toContainText('Each average is rounded once');
    await calculate(page, { bills: [{ label: 'Window cleaner', amount: '6', cadence: 'biweekly' }] });
    expect(await shownFigures(page)).toEqual(['£3.00', '£13.00', '£156.00']);
    await expect(page.locator('#result-method')).toContainText('neither average needed rounding');

    await openTool(page);
    await fill(page, 'f03');
    // A tampered select (no real option offers this) reaches the core, which rejects it.
    await page.locator('#f-bills-1-cadence').evaluate(sel => { sel.append(new Option('Every four weeks', 'four-weekly')); sel.value = 'four-weekly'; });
    await submit(page);
    await expect(page.locator('#result')).toBeHidden();
    expect(await errorList(page)).toEqual(['Choose how often Boiler cover is paid.']);
    await expect(page.locator('#f-bills-1-cadence')).toHaveAttribute('aria-invalid', 'true');
  });

  test('F04: removing the first bill keeps the next one\'s identity and "Bill 2" name', async ({ page }) => {
    await openTool(page);
    await fill(page, 'f04');
    const second = page.locator('[data-rows="bills"] [data-row]').nth(1);
    const id = await second.getAttribute('data-row-id');
    await page.locator('[data-rows="bills"] [data-row]').first().locator('[data-row-remove]').click();
    await expect(page.locator('[data-rows="bills"] [data-row]')).toHaveCount(1);
    await expect(page.locator('[data-rows="bills"] [data-row]').first()).toHaveAttribute('data-row-id', id);
    await expect(page.locator('[data-rows="bills"] [data-row-remove]').first()).toBeHidden(); // one bill is the minimum
    await submit(page);
    expect(await billNames(page)).toEqual(['Bill 2']);
    expect(await shownFigures(page)).toEqual(['£2.31', '£10.00', '£120.00']);
    // With the default names left in place, the same holds: the second bill is still "Bill 2".
    await openTool(page);
    await page.click('[data-rows="bills"] [data-row-add]');
    await page.fill('#f-bills-0-amount', '5');
    await page.fill('#f-bills-1-amount', '7');
    await page.locator('[data-rows="bills"] [data-row]').first().locator('[data-row-remove]').click();
    await expect(page.locator('#f-bills-0-label')).toHaveValue('Bill 2');
    await submit(page);
    expect(await billNames(page)).toEqual(['Bill 2']);
  });

  test('duplicate names are allowed and both bills count', async ({ page }) => {
    await calculate(page, { bills: [{ label: 'Insurance', amount: '10', cadence: 'monthly' }, { label: 'Insurance', amount: '20', cadence: 'monthly' }] });
    expect(await billNames(page)).toEqual(['Insurance', 'Insurance']);
    expect(await shownFigures(page)).toEqual(['£6.92', '£30.00', '£360.00']);
  });

  test('H01: £1 weekly is £52.00, labelled an estimate, with the 53-date caveat; no dates are asked for', async ({ page }) => {
    await calculate(page, 'h01');
    await expect(page.locator('#result-tiles .tile--total .tile__label')).toHaveText('Annualised cost estimate');
    await expect(page.locator('#result-tiles .tile--total .tile__value')).toHaveText('£52.00');
    await expect(page.locator('#result-method')).toContainText('a weekly bill can fall due 53 times in some years');
    await expect(page.locator('#result-method')).toContainText('not the total for a particular year');
    expect(await page.locator('#workspace input[type="date"], #workspace [id*="date"]').count()).toBe(0);
  });
});

test.describe('named errors (R3) and unfinished rows', () => {
  test('every unfinished row is named at once, on the field to fix, and blocks the total', async ({ page }) => {
    await openTool(page);
    await fill(page, { bills: [{ label: 'Energy', amount: '', cadence: 'monthly' }, { label: '', amount: '12.345', cadence: 'weekly' }, { label: 'Water', amount: '0', cadence: 'monthly' }] });
    await submit(page);
    await expect(page.locator('#result')).toBeHidden();
    const errors = await errorList(page);
    expect(errors).toEqual(['Enter an amount for Energy.', 'Bill 2: use no more than 2 decimal places.', 'Enter an amount above zero for Water, or remove the bill.']);
    for (const [i, link] of (await page.locator('#error-summary a').all()).entries()) {
      await link.click();
      const focused = await page.evaluate(() => document.activeElement.id);
      expect(focused).toBe(`f-bills-${i}-amount`);
      await expect(page.locator(`.ferr[data-for="${focused}"]`)).toContainText(errors[i].replace(/\.$/, ''));
    }
  });

  test('a name over 100 characters is an error naming the bill, never truncated', async ({ page }) => {
    await openTool(page);
    await fill(page, { bills: [{ label: 'x'.repeat(101), amount: '10', cadence: 'monthly' }] });
    await submit(page);
    expect(await errorList(page)).toEqual(['Shorten the name of Bill 1 to 100 characters or fewer.']);
    await expect(page.locator('#f-bills-0-label')).toHaveValue('x'.repeat(101));
    await page.fill('#f-bills-0-label', 'y'.repeat(100));
    await submit(page);
    await expect(page.locator('#result')).toBeVisible();
    expect(await billNames(page)).toEqual(['y'.repeat(100)]);
  });
});

test('F4: money parsing is strict for the currency', async ({ page }) => {
  await calculate(page, { bills: [{ label: 'Rent', amount: '1,234.50', cadence: 'monthly' }] });
  expect((await tableRows(page))[0][2]).toBe('£1,234.50');
  for (const bad of ['1.234,50', '1e3', '12.345', '£12', '-5']) {
    await page.fill('#f-bills-0-amount', bad);
    await submit(page);
    await expect(page.locator('#error-summary'), bad).toBeVisible();
    await expect(page.locator('#f-bills-0-amount')).toHaveAttribute('aria-invalid', 'true');
  }
  // Whole yen only.
  await openTool(page);
  await fill(page, { currency: 'JPY', bills: [{ label: 'Rent', amount: '1.5', cadence: 'monthly' }] });
  await submit(page);
  expect(await errorList(page)).toEqual(['Rent: enter a whole amount, with no decimal places.']);
});

test('F5: edits, added and removed bills make the result stale and block exports until recalculated', async ({ page }) => {
  const exports = ['print', 'csv', 'copy'];
  await calculate(page, 'f01');
  await page.fill('#f-bills-0-amount', '41');
  await expect(page.locator('#result-stale')).toBeVisible();
  for (const action of exports) await expect(page.locator(`[data-action="${action}"]`)).toBeDisabled();
  await submit(page);
  for (const action of exports) await expect(page.locator(`[data-action="${action}"]`)).toBeEnabled();
  await page.selectOption('#f-bills-1-cadence', 'quarterly');
  await expect(page.locator('#result-stale')).toBeVisible();
  await submit(page);
  await page.click('[data-rows="bills"] [data-row-add]');
  await expect(page.locator('#result-stale')).toBeVisible();
  await submit(page);
  await expect(page.locator('#error-summary')).toBeVisible(); // the new, empty bill is unfinished
  await page.locator('[data-rows="bills"] [data-row]').last().locator('[data-row-remove]').click();
  await submit(page);
  await expect(page.locator('#result-stale')).toBeHidden();
  // A stale result prints a notice, never old figures.
  await page.fill('#f-bills-0-label', 'Changed');
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await expect(page.locator('.print-root')).toContainText('This result is out of date.');
  await expect(page.locator('.print-root')).not.toContainText('Annualised cost estimate');
});

test('F6: renaming and removing bills keeps every other bill\'s identity and order', async ({ page }) => {
  await calculate(page, 'mixed');
  const ids = await page.locator('[data-rows="bills"] [data-row]').evaluateAll(rows => rows.map(r => r.dataset.rowId));
  await page.fill('#f-bills-0-label', 'Gas and electricity');
  await page.locator('[data-rows="bills"] [data-row]').nth(4).locator('[data-row-remove]').click();
  await submit(page);
  const names = SCENARIOS.mixed.bills.map(b => b.label);
  names[0] = 'Gas and electricity';
  names.splice(4, 1);
  expect(await billNames(page)).toEqual(names);
  expect(await page.locator('[data-rows="bills"] [data-row]').evaluateAll(rows => rows.map(r => r.dataset.rowId))).toEqual(ids.filter((_, i) => i !== 4));
  // Clearing a name shows the stable generic name of that row, whatever its position.
  await page.fill('#f-bills-3-label', '');
  await submit(page);
  expect((await billNames(page))[3]).toBe('Bill 4');
});

test('F7: HTML-like and formula-like names show literally and export guarded', async ({ page }) => {
  let dialogs = 0;
  page.on('dialog', d => { dialogs++; d.dismiss(); });
  await calculate(page, { bills: [{ label: '<img src=x onerror=alert(1)>', amount: '10', cadence: 'monthly' }, { label: '=SUM(A1)', amount: '5', cadence: 'weekly' }] });
  expect(await billNames(page)).toEqual(['<img src=x onerror=alert(1)>', '=SUM(A1)']);
  expect(await page.locator('#result-tiles img, #result-table img, #result-method img, #workspace legend img').count()).toBe(0);
  const { text } = await csvOf(page);
  expect(text).toContain('\r\nbill,\'=SUM(A1),Weekly,5.00,GBP,,,\r\n');
  expect(text).toContain('\r\nbill,<img src=x onerror=alert(1)>,Monthly,10.00,GBP,,,\r\n');
  expect(dialogs).toBe(0);
});

test.describe('exports', () => {
  test('CSV: exactly the spec\'s columns, one row per bill and a total row, with a neutral filename', async ({ page }) => {
    await calculate(page, 'f01');
    const { name, text } = await csvOf(page);
    expect(name).toBe('household-bills.csv');
    expect(text).toBe('\ufeffrow_type,bill,frequency,amount,currency,weekly_equivalent,monthly_equivalent,annualised_estimate\r\n'
      + 'bill,Cleaner,Weekly,40.00,GBP,,,\r\n'
      + 'bill,Energy,Monthly,100.00,GBP,,,\r\n'
      + 'bill,Home insurance,Yearly,120.00,GBP,,,\r\n'
      + 'total,,,,GBP,65.38,283.33,3400.00\r\n');
  });

  test('CSV: every cadence\'s words, and JPY and KWD at full precision without grouping', async ({ page }) => {
    await calculate(page, { currency: 'KWD', bills: [
      { label: 'A', amount: '1,000.5', cadence: 'weekly' }, { label: 'B', amount: '1', cadence: 'biweekly' },
      { label: 'C', amount: '1', cadence: 'quarterly' }] });
    expect((await csvOf(page)).text).toBe('\ufeffrow_type,bill,frequency,amount,currency,weekly_equivalent,monthly_equivalent,annualised_estimate\r\n'
      + 'bill,A,Weekly,1000.500,KWD,,,\r\nbill,B,Every 2 weeks,1.000,KWD,,,\r\nbill,C,Quarterly,1.000,KWD,,,\r\n'
      + 'total,,,,KWD,1001.077,4338.000,52056.000\r\n');
    await calculate(page, 'f02jpy');
    expect((await csvOf(page)).text).toContain('\r\ntotal,,,,JPY,0,1,6\r\n');
  });

  test('copy: the labelled summary, with the factors and the estimate caveat', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'clipboard read is Chromium-only in Playwright');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await calculate(page, 'f01');
    await page.click('[data-action="copy"]');
    const copied = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');
    expect(copied).toBe(['Household bills (GBP), 3 bills', 'Cleaner: £40.00 a week', 'Energy: £100.00 a month', 'Home insurance: £120.00 a year',
      'Average weekly cost: £65.38', 'Average monthly cost: £283.33', 'Annualised cost estimate: £3,400.00',
      'Factors: weekly × 52, every 2 weeks × 26, monthly × 12, quarterly × 4, yearly × 1. A planning estimate: an actual year can have 53 weekly or 27 two-weekly payment dates, so a real year’s total can differ.'].join('\n'));
  });
});

test('F8: calculating and exporting sends nothing and stores no entries', async ({ page }) => {
  await openTool(page);
  const requests = [];
  page.on('request', r => requests.push(r.url()));
  await fill(page, 'mixed');
  await submit(page);
  await expect(page.locator('#result')).toBeVisible();
  await csvOf(page);
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  expect(requests.filter(u => !u.startsWith(DEV) && !u.startsWith('blob:'))).toEqual([]);
  expect(requests.filter(u => u.startsWith(DEV) && !/\.(?:js|mjs|css|svg|png|ico|woff2?)(?:\?|$)/.test(u))).toEqual([]);
  expect(page.url()).toBe(DEV + URL);
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }) + document.cookie);
  for (const text of ['Veg box', '174.50', '4996']) expect(stored).not.toContain(text);
});

test('F15: 100 bills at the amount limit calculate exactly; more is refused, never truncated', async ({ page }) => {
  test.setTimeout(90000);
  await calculate(page, 'max');
  expect(await shownFigures(page)).toEqual(SCENARIOS.max.expect);
  expect(await page.locator('#result-table tbody tr').count()).toBe(100);
  const add = page.locator('[data-rows="bills"] [data-row-add]');
  await expect(add).toBeDisabled();
  await expect(page.locator('[data-rows="bills"] [data-row-limit]')).toBeVisible();
  await expect(page.locator('[data-rows="bills"] [data-row-limit]')).toHaveText('You can add up to 100.');
  // One unit over the per-amount limit is an error on that bill; no partial total.
  await openTool(page);
  await fill(page, { bills: [{ label: 'Big', amount: '1000000000', cadence: 'monthly' }] });
  await submit(page);
  expect(await errorList(page)).toEqual(['Big: enter an amount no larger than 999,999,999.']);
  await expect(page.locator('#result')).toBeHidden();
});

test.describe('form behaviour', () => {
  test('R1: default names are editable, selected on focus, never repeat, and are not work to lose', async ({ page }) => {
    await openTool(page);
    await expect(page.locator('[data-rows="bills"] [data-row]')).toHaveCount(1);
    await expect(page.locator('#f-bills-0-label')).toHaveValue('Bill 1');
    await expect(page.locator('#f-bills-0-cadence')).toHaveValue('monthly');
    await page.click('#f-bills-0-label');
    expect(await page.evaluate(() => { const el = document.activeElement; return el.value.slice(el.selectionStart, el.selectionEnd); })).toBe('Bill 1');
    await page.click('[data-rows="bills"] [data-row-add]');
    await expect(page.locator('#f-bills-1-label')).toHaveValue('Bill 2');
    await expect(page.locator('#f-bills-1-label')).toBeFocused();
    await page.click('[data-action="reset"]');
    await expect(page.locator('#confirm-dialog')).toBeHidden();
    await page.fill('#f-bills-0-amount', '10');
    await page.click('[data-action="reset"]');
    await expect(page.locator('#confirm-dialog')).toBeVisible();
    await confirmIfAsked(page);
    await expect(page.locator('#f-bills-0-amount')).toHaveValue('');
    await expect(page.locator('[data-rows="bills"] [data-row]')).toHaveCount(1);
  });

  test('R2: a bill\'s name, amount and frequency stay in line when one shows an error', async ({ page }) => {
    await openTool(page);
    await fill(page, { bills: [{ label: 'Energy', amount: '', cadence: 'monthly' }] });
    await submit(page);
    const top = id => page.locator(`#${id}`).evaluate(el => Math.round(el.getBoundingClientRect().top));
    expect(await top('f-bills-0-label')).toBe(await top('f-bills-0-amount'));
    expect(await top('f-bills-0-label')).toBe(await top('f-bills-0-cadence'));
  });

  test('each bill\'s fields carry its name for screen readers, and remove says which bill', async ({ page }) => {
    await openTool(page);
    await fill(page, { bills: [{ label: 'Energy', amount: '1', cadence: 'monthly' }, { label: '', amount: '2', cadence: 'monthly' }] });
    await expect(page.locator('[data-rows="bills"] [data-row]').nth(0).locator('legend')).toHaveText('Energy');
    await expect(page.locator('[data-rows="bills"] [data-row]').nth(1).locator('legend')).toHaveText('Bill 2');
    await expect(page.locator('[data-rows="bills"] [data-row]').nth(0).locator('[data-row-remove]')).toHaveAttribute('aria-label', 'Remove Energy');
    await page.locator('[data-rows="bills"] [data-row]').nth(0).locator('[data-row-remove]').click();
    await expect(page.locator('#f-bills-0-label')).toBeFocused();
    await expect(page.locator('#announcer')).toHaveText('Energy removed.');
  });

  test('changing currency asks first and clears only the amounts', async ({ page }) => {
    await openTool(page);
    await fill(page, 'f01');
    await page.selectOption('#f-currency', 'EUR');
    await expect(page.locator('#confirm-dialog')).toBeVisible();
    await page.click('#confirm-dialog [data-confirm="no"]');
    await expect(page.locator('#f-currency')).toHaveValue('GBP');
    await expect(page.locator('#f-bills-0-amount')).toHaveValue('40');
    await page.selectOption('#f-currency', 'EUR');
    await confirmIfAsked(page);
    for (let i = 0; i < 3; i++) await expect(page.locator(`#f-bills-${i}-amount`)).toHaveValue('');
    await expect(page.locator('#f-bills-0-label')).toHaveValue('Cleaner');
    await expect(page.locator('#f-bills-0-cadence')).toHaveValue('weekly');
    await expect(page.locator('[data-rows="bills"] [data-currency-unit]').first()).toHaveText('€');
  });

  test.describe('an en-US visitor', () => {
    test.use({ locale: 'en-US' });
    test('USD by default, on bills added later and after Start over', async ({ page }) => {
      await openTool(page);
      await expect(page.locator('#f-currency')).toHaveValue('USD');
      await page.click('[data-rows="bills"] [data-row-add]');
      await expect(page.locator('[data-rows="bills"] [data-row]').nth(1).locator('[data-currency-unit]')).toHaveText('US$');
      await page.fill('#f-bills-0-amount', '12');
      await page.click('[data-action="reset"]');
      await confirmIfAsked(page);
      await expect(page.locator('#f-currency')).toHaveValue('USD');
    });
  });
});

test.describe('accessibility and layout', () => {
  for (const width of [320, 1280]) {
    test(`axe: empty, error and result states at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await openTool(page);
      expect(await axeViolations(page), 'empty').toEqual([]);
      await page.fill('#f-bills-0-amount', '12.345');
      await submit(page);
      await expect(page.locator('#error-summary')).toBeVisible();
      expect(await axeViolations(page), 'error').toEqual([]);
      await setRows(page, 1);
      await fill(page, 'mixed');
      await submit(page);
      await expect(page.locator('#result')).toBeVisible();
      expect(await axeViolations(page), 'result').toEqual([]);
    });
  }

  test('reflow: no horizontal scrolling or clipped figures from 320 to 1280 px with the largest result', async ({ page }) => {
    test.setTimeout(90000);
    await calculate(page, 'max');
    const found = {};
    for (const width of [320, 375, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const issues = await page.evaluate(() => {
        const out = [];
        const doc = document.documentElement;
        if (doc.scrollWidth > doc.clientWidth + 1) out.push(`page ${doc.scrollWidth} > ${doc.clientWidth}`);
        for (const el of document.querySelectorAll('main .tile__value, main .btn, main .field__label')) {
          if (el.checkVisibility() && el.getBoundingClientRect().right > doc.clientWidth + 1) out.push('off screen ' + el.className);
        }
        return out;
      });
      if (issues.length) found[width] = issues;
    }
    expect(found).toEqual({});
  });

  test('closed selects show their whole label at every width (currency and frequency)', async ({ page }) => {
    await openTool(page);
    // The longest labels: "New Zealand dollar (NZD)" and "Every 2 weeks".
    await page.selectOption('#f-bills-0-cadence', 'biweekly');
    const found = {};
    for (const width of [320, 375, 414, 640, 768, 900, 1024, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const issues = await page.evaluate(() => [...document.querySelectorAll('main select')].filter(sel => sel.checkVisibility()).map(sel => {
        let need = 0;
        for (const option of sel.options) {
          const probe = document.createElement('select');
          probe.className = sel.className;
          probe.style.cssText = 'position:absolute;visibility:hidden;width:auto';
          probe.append(new Option(option.text));
          document.body.append(probe);
          need = Math.max(need, probe.getBoundingClientRect().width);
          probe.remove();
        }
        const have = sel.getBoundingClientRect().width;
        return have + 1 >= need ? null : `#${sel.id} ${Math.round(have)} < ${Math.ceil(need)}`;
      }).filter(Boolean));
      if (issues.length) found[width] = issues;
    }
    expect(found).toEqual({});
  });

  test('guide page: axe clean, and links to the tool', async ({ page }) => {
    await open(page, GUIDE);
    expect(await axeViolations(page)).toEqual([]);
    await expect(page.locator('h1')).toHaveText('How to work out your household bills: weekly, monthly and yearly');
    await expect(page.locator(`main a[href="${URL}"]`).first()).toBeVisible();
  });

  test('keyboard: bills can be added, filled and calculated without a mouse', async ({ page }) => {
    await openTool(page);
    await page.focus('#f-bills-0-label');
    await page.keyboard.type('Energy');
    await page.keyboard.press('Tab');
    await expect(page.locator('#f-bills-0-amount')).toBeFocused();
    await page.keyboard.type('100');
    await page.focus('[data-rows="bills"] [data-row-add]');
    await page.keyboard.press('Enter');
    await expect(page.locator('#f-bills-1-label')).toBeFocused();
    await page.keyboard.type('Cleaner');
    await page.keyboard.press('Tab');
    await page.keyboard.type('40');
    await page.keyboard.press('Tab');
    await expect(page.locator('#f-bills-1-cadence')).toBeFocused();
    await page.selectOption('#f-bills-1-cadence', 'weekly'); // a native select: its keyboard is the browser's own
    await page.focus('#workspace button[type="submit"]');
    await page.keyboard.press('Enter');
    await expect(page.locator('#result')).toBeVisible();
    await expect(page.locator('#result-title')).toBeFocused();
    await expect(page.locator('#result-tiles .tile--total .tile__value')).toHaveText('£3,280.00');
  });
});

test.describe('without JavaScript (F13)', () => {
  test.use({ javaScriptEnabled: false });
  test('method, worked examples and FAQs are there; the form is hidden and explained', async ({ page }) => {
    await open(page, URL);
    await expect(page.locator('h1')).toHaveText('Household bills calculator');
    for (const region of ['method', 'example', 'faqs']) await expect(page.locator(`[data-region="${region}"] h2`).first()).toBeVisible();
    await expect(page.locator('[data-region="method"]')).toContainText('annualised cost estimate');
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

  for (const [id, ceiling] of [['f01', 1], ['mixed', 1], ['long', 2], ['max', 5]]) {
    test(`page ceiling, ${id} (${SCENARIOS[id].bills.length} bills): ≤ ${ceiling} in A4 and Letter, colour and ink`, async ({ page }) => {
      test.setTimeout(90000);
      await calculate(page, id);
      for (const format of ['A4', 'Letter']) for (const mode of ['colour', 'ink']) {
        const n = pages(await pdfOf(page, format, mode));
        expect(n, `${format} ${mode}`).toBeGreaterThan(0);
        expect(n, `${format} ${mode}`).toBeLessThanOrEqual(ceiling);
      }
    });
  }

  test('print view: every bill and figure, the factors, the estimate caveat; notes only when ticked', async ({ page }) => {
    await calculate(page, 'f01');
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    const root = page.locator('.print-root');
    for (const text of ['Household bills', 'Annualised cost estimate', '£3,400.00', '£283.33 a month', '£65.38 a week',
      'Cleaner', '£40.00', '× 52', '£2,080.00', 'Energy', '× 12', '£1,200.00', 'Home insurance', '× 1', '£120.00',
      'weekly × 52, every 2 weeks × 26, monthly × 12, quarterly × 4, yearly × 1',
      'a weekly bill can fall due 53 times in some years', 'Not a calendar-year total.']) await expect(root).toContainText(text);
    await expect(root.locator('.p-sec', { hasText: 'Notes' })).toHaveCount(1);
    await page.uncheck('input[name="print-option"][value="notes"]');
    await expect(root.locator('.p-sec', { hasText: 'Notes' })).toHaveCount(0);
    await expect(root).toContainText('£3,400.00');
    // Ink-saving is a page mode, in memory only.
    await page.check('input[name="print-mode"][value="ink"]');
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'ink');
  });

  test('long lists: compact table with repeating headings and a continuation title', async ({ page }) => {
    await calculate(page, 'long');
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    await expect(page.locator('.print-root table.p-t')).toHaveClass(/p-t--compact/);
    await expect(page.locator('.print-root table.p-t tbody tr')).toHaveCount(40);
    expect(await page.locator('#print-page-dynamic').textContent()).toContain('continued');
  });
});
