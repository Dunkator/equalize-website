/* Income-based bill splitter (W06-P01 C2; acceptance matrix §D I1–I7, with the
   shared F-fixtures where they are tool-specific). Drives the real page in the
   dev + Preview build: fixtures through the page, named errors (R3), F4–F8, F13,
   F15, R1/R2 review items, axe, reflow, keyboard, print ceilings and options, and
   exports. Scenarios are shared with scripts/review-evidence.cjs. */
'use strict';
const fs = require('node:fs');
const { test, expect } = require('@playwright/test');
const { DEV, open } = require('../helpers/site.cjs');
const { axeViolations } = require('../helpers/axe.cjs');
const { URL, SCENARIOS, fill, setRows, confirmIfAsked, comparison } = require('./split-bills-by-income.scenarios.cjs');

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
const pence = shown => BigInt(shown.replace(/[^\d]/g, ''));
const csvOf = async page => {
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-action="csv"]')]);
  return { name: download.suggestedFilename(), text: fs.readFileSync(await download.path(), 'utf8') };
};

test.describe('fixtures through the page', () => {
  for (const id of ['i1', 'i2', 'i4', 'i5', 'i6a', 'i6b', 'f1', 'f2', 'f3', 'household', 'long']) {
    const s = SCENARIOS[id];
    test(`${id.toUpperCase()}: equal ${s.expect.equal.join(' / ')}; by income ${s.expect.proportional.join(' / ')}`, async ({ page }) => {
      await calculate(page, id);
      const rows = await comparison(page);
      expect(rows.map(r => r.name)).toEqual(s.people.map(p => p.name));
      expect(rows.map(r => r.equal)).toEqual(s.expect.equal);
      expect(rows.map(r => r.proportional)).toEqual(s.expect.proportional);
      if (s.expect.difference) expect(rows.map(r => r.difference)).toEqual(s.expect.difference);
    });
  }

  test('I1: the signed difference is in words on the tiles too, never colour alone', async ({ page }) => {
    await calculate(page, 'i1');
    const tiles = page.locator('#result-tiles .tile--person');
    await expect(tiles.nth(0)).toContainText('£100.00 more than an equal share');
    await expect(tiles.nth(1)).toContainText('£100.00 less than an equal share');
    await expect(tiles.nth(0)).toContainText('Equal split: £500.00');
    await expect(page.locator('#result-people tfoot')).toContainText('Adds up to zero');
  });

  test('I2: combined income gives the same result as entering both incomes, and shows the worked-out income read-only', async ({ page }) => {
    await calculate(page, 'i1');
    const individual = { people: await comparison(page), bills: await page.locator('#result-bills').innerText() };
    await openTool(page);
    await fill(page, 'i2');
    // Sam's entry field is replaced by a read-only field, announced as such.
    await expect(page.locator('#f-members-1-income')).toBeHidden();
    await expect(page.locator('#f-members-1-derived')).toBeVisible();
    await expect(page.locator('#f-members-1-derived')).toHaveAttribute('readonly', '');
    await expect(page.locator('#f-members-1-derived-hint')).toHaveText('Worked out from the combined household income when you compare');
    // Announced when the mode changed, before the names were typed.
    await expect(page.locator('#announcer')).toHaveText('Person 2’s income will be worked out from the combined household income.');
    await submit(page);
    await expect(page.locator('#result')).toBeVisible();
    await expect(page.locator('#f-members-1-derived')).toHaveValue(SCENARIOS.i2.derived);
    const combined = await comparison(page);
    expect(combined.map(({ share, ...rest }) => rest)).toEqual(individual.people.map(({ share, ...rest }) => rest));
    expect(combined.map(r => r.share)).toEqual(['60.0%', '40.0%']);
    expect(await page.locator('#result-bills').innerText()).toBe(individual.bills);
    await expect(page.locator('#result-method')).toContainText('Sam’s income, £2,000.00, was worked out from the combined household income of £5,000.00');
  });

  test('I4: a zero income is valid and pays nothing by income, explained', async ({ page }) => {
    await calculate(page, 'i4');
    await expect(page.locator('#result-method')).toContainText('Alex has no income, so pays nothing by income.');
    expect((await comparison(page))[0].share).toBe('0.0%');
  });

  test('I5: each bill is rounded on its own, every penny to the first person, and that is explained', async ({ page }) => {
    await calculate(page, 'i5');
    const rows = await page.locator('#result-bills tbody tr').evaluateAll(trs => trs.map(tr => [...tr.children].map(c => c.textContent.replace(/\s+/g, ' ').trim())));
    expect(rows).toEqual([
      ['Bill 1', '£0.01', 'Equal £0.01By income £0.01', 'Equal £0.00By income £0.00', 'Equal £0.00By income £0.00'],
      ['Bill 2', '£0.01', 'Equal £0.01By income £0.01', 'Equal £0.00By income £0.00', 'Equal £0.00By income £0.00']
    ]);
    const method = page.locator('#result-method');
    await expect(method).toContainText('Each bill is split on its own, to the nearest £0.01, and then the bills are added up.');
    await expect(method).toContainText('With an equal split, 2 bills didn’t divide exactly. Across them, the leftovers came to £0.02 for Alex.');
    await expect(method).toContainText('the totals can differ by a few pennies from splitting all the bills as one amount');
  });

  test('I6: the same incomes monthly and yearly give the same shares', async ({ page }) => {
    await calculate(page, 'i6a');
    const monthly = await comparison(page);
    await openTool(page);
    await fill(page, 'i6b');
    await submit(page);
    await expect(page.locator('#result')).toBeVisible();
    expect(await comparison(page)).toEqual(monthly);
    await expect(page.locator('#result-method')).toContainText('yearly take-home pay');
  });

  test('reconciliation: each bill adds up both ways and the differences sum to zero (long example)', async ({ page }) => {
    await calculate(page, 'long');
    const rows = await page.locator('#result-bills tbody tr').evaluateAll(trs => trs.map(tr => [...tr.children].map(c => c.textContent.replace(/\s+/g, ' ').trim())));
    for (const [, amount, ...cells] of rows) {
      const equal = cells.map(c => /Equal ([^B]+)By/.exec(c)[1]);
      const income = cells.map(c => /By income (.+)$/.exec(c)[1]);
      expect(equal.reduce((a, b) => a + pence(b), 0n), amount).toBe(pence(amount));
      expect(income.reduce((a, b) => a + pence(b), 0n), amount).toBe(pence(amount));
    }
    const people = await comparison(page);
    const sign = d => (d.includes('more') ? 1n : d.includes('less') ? -1n : 0n);
    expect(people.reduce((a, p) => a + sign(p.difference) * (p.difference.startsWith('The same') ? 0n : pence(p.difference)), 0n)).toBe(0n);
    await expect(page.locator('#result-tiles .tile--total .tile__value')).toHaveText('£823.45');
  });
});

test.describe('I7 and named errors (review item R3)', () => {
  const cases = {
    'I3 negative residual': ['i3', SCENARIOS.i3.errors, 'f-combinedIncome'],
    'I7 combined total only': [{ ...SCENARIOS.i2, people: [{ name: 'Alex', income: '' }, { name: 'Sam' }] }, ['Enter Alex’s income. Enter 0 if they have no income.'], 'f-members-0-income'],
    'I7 all-zero incomes': [{ ...SCENARIOS.i1, people: [{ name: 'Alex', income: '0' }, { name: 'Sam', income: '0' }] }, ['At least one person needs an income above zero to split by income.'], 'f-members-0-income'],
    'I7 missing incomes': [{ ...SCENARIOS.i1, people: [{ name: 'Alex', income: '' }, { name: 'Sam', income: '' }] },
      ['Enter Alex’s income. Enter 0 if they have no income.', 'Enter Sam’s income. Enter 0 if they have no income.'], 'f-members-0-income'],
    'combined income of zero': [{ ...SCENARIOS.i2, combined: '0' }, ['Enter a combined household income above zero.'], 'f-combinedIncome'],
    'zero bill and a blank bill row': [{ ...SCENARIOS.i1, bills: [{ label: 'Energy', amount: '0' }, { amount: '' }, { label: 'Water', amount: '' }] },
      ['Enter an amount above zero for Energy.', 'Enter an amount for Bill 2, or remove it.', 'Enter the amount for Water.'], 'f-bills-0-amount'],
    'duplicate names': [{ ...SCENARIOS.i1, people: [{ name: 'Alex', income: '1' }, { name: 'alex', income: '1' }] }, ['Alex is listed more than once. Give each person a different name.'], 'f-members-1-name'],
    'custom period without a description': [{ ...SCENARIOS.i1, period: 'custom' }, ['Describe the period the bills cover, for example every quarter.'], 'f-periodLabel'],
    'three people, residual named in full': [{ mode: 'combined', combined: '100', people: [{ name: 'Mei', income: '60' }, { name: 'Jordan', income: '50' }, { name: 'Sasha' }], bills: [{ amount: '10' }] },
      ['The combined household income is less than the incomes for Mei and Jordan added together. Check the combined income and each income you entered.'], 'f-combinedIncome']
  };
  for (const [label, [scenario, expected, field]] of Object.entries(cases)) {
    test(`${label}: no result, and the message names who or what`, async ({ page }) => {
      await openTool(page);
      await fill(page, scenario);
      await submit(page);
      await expect(page.locator('#error-summary')).toBeVisible();
      await expect(page.locator('#result')).toBeHidden();
      expect(await errorList(page)).toEqual(expected);
      // The first summary link moves focus to its field, which shows the same message.
      await page.locator('#error-summary a').first().click();
      await expect(page.locator(`#${field}`)).toBeFocused();
      await expect(page.locator(`.ferr[data-for="${field}"]`)).toContainText(expected[0].replace(/\.$/, ''));
    });
  }

  test('I7 no bills: an empty state, not an error, by click and by Enter', async ({ page }) => {
    await openTool(page);
    await fill(page, { people: [{ name: 'Alex', income: '3000' }, { name: 'Sam', income: '2000' }], bills: [{ amount: '' }] });
    await submit(page);
    await expect(page.locator('#bills-empty')).toBeVisible();
    await expect(page.locator('#bills-empty')).toContainText('Enter the amount of at least one bill to compare');
    await expect(page.locator('#error-summary')).toBeHidden();
    await expect(page.locator('#result')).toBeHidden();
    await expect(page.locator('#f-bills-0-amount')).toBeFocused();
    expect(await page.locator('[aria-invalid="true"]').count()).toBe(0);
    // Typing a bill hides the note; clearing it and pressing Enter in a field shows it again.
    await page.fill('#f-bills-0-amount', '12');
    await expect(page.locator('#bills-empty')).toBeHidden();
    await page.fill('#f-bills-0-amount', '');
    await page.focus('#f-members-0-name');
    await page.keyboard.press('Enter');
    await expect(page.locator('#bills-empty')).toBeVisible();
    await expect(page.locator('#result')).toBeHidden();
  });

  test('income period and basis: the More options summary and the explanation follow the choice', async ({ page }) => {
    await calculate(page, { ...SCENARIOS.i1, incomePeriod: 'weekly', incomeBasis: 'gross' });
    await expect(page.locator('details.more summary')).toContainText('Weekly pay before tax');
    await expect(page.locator('#result-method')).toContainText('weekly pay before tax');
  });
});

test('F4: money parsing is strict for the currency', async ({ page }) => {
  await openTool(page);
  await fill(page, { ...SCENARIOS.i1, bills: [{ label: 'Energy', amount: '1,234.50' }] });
  await submit(page);
  await expect(page.locator('#result-tiles .tile--total .tile__value')).toHaveText('£1,234.50');
  for (const bad of ['1.234,50', '1e3', '12.345', '-5', '£12']) {
    await page.fill('#f-bills-0-amount', bad);
    await submit(page);
    await expect(page.locator('#error-summary'), bad).toBeVisible();
    await expect(page.locator('#f-bills-0-amount')).toHaveAttribute('aria-invalid', 'true');
  }
  await page.fill('#f-bills-0-amount', '12.345');
  await submit(page);
  expect(await errorList(page)).toEqual(['The amount for Energy: use no more than 2 decimal places.']);
  await page.fill('#f-bills-0-amount', '10');
  await page.fill('#f-members-0-income', '2,50');
  await submit(page);
  expect(await errorList(page)).toEqual(['Enter Alex’s income using digits and an optional decimal point, for example 2500.00.']);
});

test('F5: an edit makes the result stale, blocks exports and clears the worked-out income', async ({ page }) => {
  await calculate(page, 'i2');
  await expect(page.locator('#f-members-1-derived')).toHaveValue('£2,000.00');
  await page.fill('#f-combinedIncome', '6000');
  await expect(page.locator('#result-stale')).toBeVisible();
  await expect(page.locator('#f-members-1-derived')).toHaveValue('');
  for (const action of ['print', 'csv', 'copy']) await expect(page.locator(`[data-action="${action}"]`)).toBeDisabled();
  await submit(page);
  await expect(page.locator('#f-members-1-derived')).toHaveValue('£3,000.00');
  for (const action of ['print', 'csv', 'copy']) await expect(page.locator(`[data-action="${action}"]`)).toBeEnabled();
});

test.describe('F6: identities', () => {
  test('renaming people keeps identities, so the leftover penny does not move', async ({ page }) => {
    await calculate(page, 'f1');
    await page.fill('#f-members-0-name', 'Zed');
    await submit(page);
    const rows = await comparison(page);
    expect(rows.map(r => r.name)).toEqual(['Zed', 'Sam', 'Jo']);
    expect(rows.map(r => r.equal)).toEqual(['£3.34', '£3.33', '£3.33']);
  });

  test('combined mode: the worked-out income follows the last-created person through adds and removals', async ({ page }) => {
    await openTool(page);
    await fill(page, { ...SCENARIOS.i2 });
    await page.click('[data-rows="members"] [data-row-add]');
    // Person 3 is now worked out; Sam needs an income again.
    await expect(page.locator('#f-members-2-derived')).toBeVisible();
    await expect(page.locator('#f-members-1-income')).toBeVisible();
    await expect(page.locator('#announcer')).toHaveText('Person 3’s income will be worked out from the combined household income.');
    await page.fill('#f-members-1-income', '1500');
    await submit(page);
    expect((await comparison(page)).map(r => r.share)).toEqual(['60.0%', '30.0%', '10.0%']);
    await expect(page.locator('#f-members-2-derived')).toHaveValue('£500.00');
    // Removing the first person keeps Sam and Person 3 (and who is worked out) as they were.
    await page.locator('[data-rows="members"] [data-row]').first().locator('[data-row-remove]').click();
    await expect(page.locator('#f-members-0-name')).toHaveValue('Sam');
    await expect(page.locator('#f-members-1-derived')).toBeVisible();
    await page.fill('#f-combinedIncome', '2000');
    await submit(page);
    expect((await comparison(page)).map(r => [r.name, r.share])).toEqual([['Sam', '75.0%'], ['Person 3', '25.0%']]);
  });
});

test('F7: HTML-like and formula-like names show literally and export guarded', async ({ page }) => {
  const scenario = { ...SCENARIOS.i1, people: [{ name: '<img src=x onerror=alert(1)>', income: '3000' }, { name: '=SUM(A1)', income: '2000' }], bills: [{ label: '+cmd|calc', amount: '1000' }] };
  let dialogs = 0;
  page.on('dialog', d => { dialogs++; d.dismiss(); });
  await calculate(page, scenario);
  await expect(page.locator('#result-tiles .tile__label').first()).toHaveText('<img src=x onerror=alert(1)>');
  expect(await page.locator('#result img').count()).toBe(1); // the app bridge logo only
  const { text: csv } = await csvOf(page);
  expect(csv).toContain('\r\n\'+cmd|calc,\'=SUM(A1),500.00,400.00,-100.00,GBP\r\n');
  expect(dialogs).toBe(0);
});

test.describe('exports', () => {
  test('CSV: exactly the approved columns, one row per bill per person, the neutral filename, no incomes', async ({ page }) => {
    await calculate(page, 'household');
    const { name, text: csv } = await csvOf(page);
    expect(name).toBe('bill-split.csv');
    const lines = csv.split('\r\n');
    expect(lines[0]).toBe('\ufeffBill,Person,Equal amount,Proportional amount,Difference,Currency');
    expect(lines.slice(1, 5)).toEqual(['Council Tax,Priya,78.00,89.56,11.56,GBP', 'Council Tax,Tom,78.00,66.44,-11.56,GBP', 'Energy,Priya,71.00,81.52,10.52,GBP', 'Energy,Tom,71.00,60.48,-10.52,GBP']);
    expect(lines.at(-2)).toBe('Streaming,Tom,8.99,7.66,-1.33,GBP');
    expect(lines).toHaveLength(1 + 14 + 1);
    for (const income of ['3100', '2300', '3,100', '57.4']) expect(csv).not.toContain(income);
  });

  test('CSV: JPY with no decimals and KWD with three', async ({ page }) => {
    await calculate(page, 'f2');
    expect((await csvOf(page)).text).toContain('Bill 1,Alex,334,500,166,JPY\r\n');
    await openTool(page);
    await fill(page, 'f3');
    await submit(page);
    await expect(page.locator('#result')).toBeVisible();
    expect((await csvOf(page)).text).toContain('Bill 1,Jo,0.333,0.167,-0.166,KWD\r\n');
  });

  test('copy summary: both ways per person, no incomes', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'clipboard read is Chromium-only in Playwright');
    await calculate(page, 'household');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.click('[data-action="copy"]');
    const copied = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');
    expect(copied).toBe('Bills: equal or by income? £418.97 of monthly bills (GBP), 7 bills, 2 people\n'
      + 'Priya: equal £209.49, by income £240.52 (£31.03 more than an equal split)\n'
      + 'Tom: equal £209.48, by income £178.45 (£31.03 less than an equal split)\n'
      + 'Total: £418.97 both ways');
  });
});

test('F8: calculating and exporting sends nothing and stores no entries', async ({ page }) => {
  await openTool(page);
  const requests = [];
  page.on('request', r => requests.push(r.url()));
  await fill(page, 'combined3');
  await submit(page);
  await expect(page.locator('#result')).toBeVisible();
  await Promise.all([page.waitForEvent('download'), page.click('[data-action="csv"]')]);
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  expect(requests.filter(u => !u.startsWith(DEV) && !u.startsWith('blob:'))).toEqual([]);
  expect(requests.filter(u => u.startsWith(DEV) && !/\.(?:js|mjs|css|svg|png|ico|woff2?)(?:\?|$)/.test(u))).toEqual([]);
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }) + document.cookie + location.href);
  for (const value of ['Mei', '3250', '3,250', '6750', 'Food shop']) expect(stored).not.toContain(value);
});

test.describe('F15: limits', () => {
  test('an amount over the limit is an error, never a partial result; rows stop at 20 people', async ({ page }) => {
    await openTool(page);
    await fill(page, { ...SCENARIOS.i1, bills: [{ label: 'Energy', amount: '1000000000' }] });
    await submit(page);
    expect(await errorList(page)).toEqual(['The amount for Energy: enter an amount no larger than 999,999,999.']);
    await expect(page.locator('#result')).toBeHidden();
    const add = page.locator('[data-rows="members"] [data-row-add]');
    for (let i = 2; i < 20; i++) await add.click();
    await expect(page.locator('[data-rows="members"] [data-row]')).toHaveCount(20);
    await expect(add).toBeDisabled();
    await expect(page.locator('[data-rows="members"] [data-row-limit]')).toBeVisible();
  });

  test('100 bills and 20 people: a complete, reconciled result, and no 101st bill', async ({ page }) => {
    test.setTimeout(90000);
    await calculate(page, 'max');
    const add = page.locator('[data-rows="bills"] [data-row-add]');
    await expect(add).toBeDisabled();
    await expect(page.locator('[data-rows="bills"] [data-row-limit]')).toBeVisible();
    await expect(page.locator('#result-bills tbody tr')).toHaveCount(100);
    const people = await comparison(page);
    expect(people).toHaveLength(20);
    const total = pence(await page.locator('#result-tiles .tile--total .tile__value').innerText());
    expect(people.reduce((a, p) => a + pence(p.equal), 0n)).toBe(total);
    expect(people.reduce((a, p) => a + pence(p.proportional), 0n)).toBe(total);
  });
});

test.describe('form behaviour', () => {
  test('review item R1: default names are editable, selected on focus, and never repeat', async ({ page }) => {
    await openTool(page);
    await expect(page.locator('#f-members-0-name')).toHaveValue('Person 1');
    await expect(page.locator('#f-bills-0-label')).toHaveValue('Bill 1');
    await page.click('#f-bills-0-label');
    expect(await page.evaluate(() => { const el = document.activeElement; return el.value.slice(el.selectionStart, el.selectionEnd); })).toBe('Bill 1');
    // Untouched defaults are not work to lose: Start over asks nothing.
    await page.click('[data-action="reset"]');
    await expect(page.locator('#confirm-dialog')).toBeHidden();
    await page.fill('#f-bills-0-label', 'Bill 2');
    await page.click('[data-rows="bills"] [data-row-add]');
    await expect(page.locator('#f-bills-1-label')).toHaveValue('Bill 3');
    await page.click('[data-action="reset"]');
    await expect(page.locator('#confirm-dialog')).toBeVisible();
    await confirmIfAsked(page);
    await expect(page.locator('[data-rows="bills"] [data-row]')).toHaveCount(1);
  });

  test('review item R2: fields side by side keep their controls in line when one shows an error', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await openTool(page);
    await fill(page, { ...SCENARIOS.i2, period: 'weekly', bills: [{ label: 'Energy', amount: '' }], people: [{ name: 'Alex', income: '' }, { name: 'Sam' }] });
    await submit(page);
    const top = id => page.locator(`#${id}`).evaluate(el => Math.round(el.getBoundingClientRect().top));
    expect(await top('f-bills-0-label')).toBe(await top('f-bills-0-amount'));
    expect(await top('f-members-0-name')).toBe(await top('f-members-0-income'));
    expect(await top('f-members-1-name')).toBe(await top('f-members-1-derived'));
    expect(await top('f-currency')).toBe(await top('f-period'));
  });

  test('changing currency asks first and clears only the amounts, the combined income included', async ({ page }) => {
    await openTool(page);
    await fill(page, 'i2');
    await page.selectOption('#f-currency', 'EUR');
    await expect(page.locator('#confirm-dialog')).toBeVisible();
    await confirmIfAsked(page);
    for (const id of ['f-bills-0-amount', 'f-combinedIncome', 'f-members-0-income']) await expect(page.locator(`#${id}`)).toHaveValue('');
    await expect(page.locator('#f-members-0-name')).toHaveValue('Alex');
    await expect(page.locator('#f-bills-0-label')).toHaveValue('Rent and bills');
    await expect(page.locator('[data-rows="members"] [data-currency-unit]').first()).toHaveText('€');
  });

  test('switching back to individual incomes keeps what was typed', async ({ page }) => {
    await openTool(page);
    await fill(page, SCENARIOS.i1);
    await page.check('input[name="incomeMode"][value="combined"]');
    await expect(page.locator('#f-combinedIncome')).toBeVisible();
    await expect(page.locator('#f-members-1-income')).toBeHidden();
    await page.check('input[name="incomeMode"][value="individual"]');
    await expect(page.locator('#f-combinedIncome')).toBeHidden();
    await expect(page.locator('#f-members-1-income')).toHaveValue('2000');
    await submit(page);
    expect((await comparison(page)).map(r => r.proportional)).toEqual(['£600.00', '£400.00']);
  });

  test.describe('an en-US visitor', () => {
    test.use({ locale: 'en-US' });
    test('USD by default, and after Start over', async ({ page }) => {
      await openTool(page);
      await expect(page.locator('#f-currency')).toHaveValue('USD');
      await page.fill('#f-bills-0-amount', '12');
      await page.click('[data-action="reset"]');
      await confirmIfAsked(page);
      await expect(page.locator('#f-currency')).toHaveValue('USD');
    });
  });
});

test.describe('accessibility and layout', () => {
  for (const width of [320, 1280]) {
    test(`axe: empty, error, empty-bills and result states at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await openTool(page);
      expect(await axeViolations(page), 'empty').toEqual([]);
      await page.check('input[name="incomeMode"][value="combined"]');
      await page.fill('#f-bills-0-amount', '0');
      await submit(page);
      await expect(page.locator('#error-summary')).toBeVisible();
      expect(await axeViolations(page), 'error').toEqual([]);
      await page.fill('#f-bills-0-amount', '');
      await submit(page);
      await expect(page.locator('#bills-empty')).toBeVisible();
      expect(await axeViolations(page), 'no bills').toEqual([]);
      await openTool(page);
      await fill(page, 'combined3');
      await submit(page);
      await expect(page.locator('#result')).toBeVisible();
      expect(await axeViolations(page), 'result').toEqual([]);
    });

    test(`reflow: no horizontal scrolling at ${width} px with a long result`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await calculate(page, 'long');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }

  test('selects are never cut short, from 320 to 1440 px', async ({ page }) => {
    await openTool(page);
    await page.check('input[name="incomeMode"][value="combined"]');
    await page.locator('details.more summary').click();
    const found = {};
    for (const width of [320, 375, 414, 640, 768, 900, 1024, 1280, 1440]) {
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
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}`).toBeLessThanOrEqual(width);
    }
    expect(found).toEqual({});
  });

  test('guide page: axe clean, links to the tool', async ({ page }) => {
    await open(page, '/guides/how-to-split-bills-by-income/');
    expect(await axeViolations(page)).toEqual([]);
    await expect(page.locator('h1')).toHaveText('How to split bills by income');
    await expect(page.locator(`main a[href="${URL}"]`).first()).toBeVisible();
  });

  test('keyboard: a combined-income comparison can be done without a mouse', async ({ page }) => {
    await openTool(page);
    await page.focus('#f-bills-0-amount');
    await page.keyboard.type('1000');
    await page.focus('input[name="incomeMode"][value="individual"]');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('input[name="incomeMode"][value="combined"]')).toBeChecked();
    await page.keyboard.press('Tab');
    await expect(page.locator('#f-combinedIncome')).toBeFocused();
    await page.keyboard.type('5000');
    await page.focus('#f-members-0-income');
    await page.keyboard.type('3000');
    // The worked-out income is reachable and read-only: typing changes nothing.
    await page.focus('#f-members-1-derived');
    await page.keyboard.type('99');
    await expect(page.locator('#f-members-1-derived')).toHaveValue('');
    await page.focus('#workspace button[type="submit"]');
    await page.keyboard.press('Enter');
    await expect(page.locator('#result')).toBeVisible();
    await expect(page.locator('#result-title')).toBeFocused();
    expect((await comparison(page)).map(r => r.proportional)).toEqual(['£600.00', '£400.00']);
  });
});

test.describe('without JavaScript (F13)', () => {
  test.use({ javaScriptEnabled: false });
  test('method, worked examples and FAQs are there; the form is hidden and explained', async ({ page }) => {
    await open(page, URL);
    await expect(page.locator('h1')).toHaveText('Income-based bill splitting calculator');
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

  for (const [id, ceiling, options] of [['household', 1, []], ['household', 1, ['shares', 'incomes']], ['combined3', 1, ['shares', 'incomes']], ['long', 2, []], ['max', 24, []]]) {
    test(`F11 page ceiling, ${id}${options.length ? ' with ' + options.join(' and ') : ''}: ≤ ${ceiling} in A4 and Letter, colour and ink`, async ({ page }) => {
      test.setTimeout(120000);
      await calculate(page, id);
      for (const option of options) await page.check(`input[name="print-option"][value="${option}"]`);
      for (const format of ['A4', 'Letter']) for (const mode of ['colour', 'ink']) {
        const n = pages(await pdfOf(page, format, mode));
        expect(n, `${format} ${mode}`).toBeGreaterThan(0);
        expect(n, `${format} ${mode}`).toBeLessThanOrEqual(ceiling);
      }
    });
  }

  test('print view: every figure, and incomes or percentages only when asked for', async ({ page }) => {
    await calculate(page, 'household');
    const root = page.locator('.print-root');
    const rebuild = () => page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    await rebuild();
    for (const value of ['Bills: equal or by income?', '£418.97', '£209.49', '£240.52', '£209.48', '£178.45', '£31.03 more than an equal split', '£31.03 less than an equal split', 'Council Tax', '£89.56', 'Incomes and income percentages are not printed.']) {
      await expect(root).toContainText(value);
    }
    for (const value of ['£3,100.00', '57.4%']) await expect(root).not.toContainText(value);
    await page.check('input[name="print-option"][value="shares"]');
    await expect(root).toContainText('57.4% of household income');
    await expect(root).toContainText('Each person’s percentage of household income is printed because you chose to include it.');
    await expect(root).not.toContainText('£3,100.00');
    await page.check('input[name="print-option"][value="incomes"]');
    await expect(root).toContainText('Income £3,100.00 · 57.4%');
    await expect(root).toContainText('Each person’s income and percentage of household income are printed because you chose to include them.');
    await page.uncheck('input[name="print-option"][value="shares"]');
    await expect(root).toContainText('Income £3,100.00');
    await expect(root).not.toContainText('57.4%');
  });

  test('print view: a combined income is marked as worked out, four people stack, 20 people continue in tables of six', async ({ page }) => {
    test.setTimeout(90000);
    await calculate(page, 'combined3');
    await page.check('input[name="print-option"][value="incomes"]');
    const root = page.locator('.print-root');
    await expect(root).toContainText('Income £1,400.00 (worked out)');
    await expect(root).toContainText('Incomes from a combined household total');
    await expect(root).toContainText('£225.85 of weekly bills · compared for 3 people');
    await openTool(page);
    await fill(page, 'long');
    await submit(page);
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    await expect(root.locator('.p-sec small').nth(1)).toHaveText('each person: equal split above, by income below');
    await expect(root.locator('table.p-t thead th').nth(2)).toContainText('Alexandra');
    await openTool(page);
    await fill(page, 'max');
    await submit(page);
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    await expect(root.locator('table.p-t')).toHaveCount(4);
    await expect(root.locator('.p-sec small').nth(4)).toContainText('people 19–20 of 20');
    await expect(root.locator('.p-cmp-card')).toHaveCount(20);
  });

  test('a stale result prints only a notice', async ({ page }) => {
    await calculate(page, 'i1');
    await page.fill('#f-bills-0-amount', '900');
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    await expect(page.locator('.print-root')).toContainText('This result is out of date.');
    await expect(page.locator('.print-root')).not.toContainText('£600.00');
  });
});
