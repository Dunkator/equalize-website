/* Rent split calculator (W06-P01 C1; acceptance matrix §D). Drives the real
   page in the dev + Preview build: fixtures R1–R7 and F1–F15 where they are
   tool-specific (the framework suites cover the rest for every tool),
   R1–R3 review items (editable default names, aligned fields, named
   errors), axe, reflow, print and exports. Scenarios are shared with
   scripts/review-evidence.cjs. */
'use strict';
const fs = require('node:fs');
const { test, expect } = require('@playwright/test');
const { DEV, open } = require('../helpers/site.cjs');
const { axeViolations } = require('../helpers/axe.cjs');
const { URL, SCENARIOS, fill, shownAmounts, confirmIfAsked } = require('./rent-split-calculator.scenarios.cjs');

const submit = page => page.click('#workspace button[type="submit"]');
const openTool = async page => { await open(page, URL); await expect(page.locator('#workspace')).toBeVisible(); };
async function calculate(page, scenario) {
  await openTool(page);
  await fill(page, scenario);
  await submit(page);
  await expect(page.locator('#result')).toBeVisible();
}
const errorList = page => page.locator('#error-summary li').allInnerTexts();

test.describe('fixtures through the page', () => {
  for (const id of ['r1', 'r2', 'r3', 'r4', 'r5', 'r6a', 'r6b', 'f1', 'f2', 'f3']) {
    test(`${id.toUpperCase()}: ${SCENARIOS[id].expect.join(' / ')}`, async ({ page }) => {
      await calculate(page, id);
      const shown = await shownAmounts(page);
      expect(shown).toHaveLength(SCENARIOS[id].expect.length);
      SCENARIOS[id].expect.forEach((amount, i) => expect(shown[i].endsWith(amount), `${shown[i]} ends with ${amount}`).toBe(true));
    });
  }

  test('R4: shared space and bedroom parts in the breakdown', async ({ page }) => {
    await calculate(page, 'r4');
    const rows = await page.locator('#result-table tbody tr').allInnerTexts();
    expect(rows.map(r => r.split('\t').map(c => c.trim()))).toEqual([
      ['Alex', 'Bedroom 1', '10 m²', '£300.00', '£200.00', '£500.00'],
      ['Sam', 'Bedroom 2', '20 m²', '£300.00', '£400.00', '£700.00']
    ]);
  });

  test('exact reconciliation: a long room split adds up to the penny and says where leftovers went', async ({ page }) => {
    await calculate(page, 'long');
    const amounts = (await shownAmounts(page)).map(t => Math.round(Number(t.replace(/[£,]/g, '')) * 100));
    expect(amounts.reduce((a, b) => a + b, 0)).toBe(345000);
    await expect(page.locator('#result-table tfoot')).toContainText('£3,450.00');
    await expect(page.locator('#result-method')).toContainText('add up to exactly £3,450.00');
  });
});

test.describe('R7 and named errors (review item R3)', () => {
  const cases = {
    'zero rent': [{ ...SCENARIOS.r1, amount: '0' }, ['Enter a rent above zero.']],
    'all-zero income': [{ ...SCENARIOS.r2, people: [{ name: 'Alex', income: '0' }, { name: 'Sam', income: '0' }] }, ['At least one person needs an income above zero to split by income.']],
    'zero bedroom size': [{ ...SCENARIOS.r4, rooms: [{ name: 'Bedroom 1', size: '0' }, { name: 'Bedroom 2', size: '20' }] }, /Bedroom 1/],
    'unassigned person': [{ ...SCENARIOS.r5, people: [{ name: 'Alex', room: 'Bedroom A' }, { name: 'Sam', room: 'Bedroom B' }, { name: 'Jo', room: '' }] }, ['Choose a bedroom for Jo.']],
    'missing incomes': [{ ...SCENARIOS.r2, people: [{ name: 'Alex', income: '' }, { name: 'Sam', income: '' }] },
      ['Enter Alex’s income. Enter 0 if they have no income.', 'Enter Sam’s income. Enter 0 if they have no income.']],
    'duplicate names': [{ ...SCENARIOS.r1, people: [{ name: 'Alex' }, { name: 'alex' }] }, /Alex is listed more than once/]
  };
  for (const [label, [scenario, expected]] of Object.entries(cases)) {
    test(`${label}: no result, and the message names who or what`, async ({ page }) => {
      await openTool(page);
      await fill(page, scenario);
      await submit(page);
      await expect(page.locator('#error-summary')).toBeVisible();
      await expect(page.locator('#result')).toBeHidden();
      const errors = await errorList(page);
      if (Array.isArray(expected)) expect(errors).toEqual(expected);
      else expect(errors.join(' ')).toMatch(expected);
      // Each summary link moves focus to its field, which shows the same message.
      await page.locator('#error-summary a').first().click();
      const focused = await page.evaluate(() => document.activeElement.id);
      await expect(page.locator(`.ferr[data-for="${focused}"]`)).toContainText(errors[0].replace(/\.$/, ''));
    });
  }

  test('an empty bedroom is named, on the bedroom', async ({ page }) => {
    await openTool(page);
    await fill(page, { ...SCENARIOS.r4, people: [{ name: 'Alex', room: 'Bedroom 1' }, { name: 'Sam', room: 'Bedroom 1' }] });
    await submit(page);
    await expect(page.locator('#f-rooms-1-name-error')).toContainText('Nobody is in Bedroom 2.');
  });
});

test('F4: money parsing is strict for the currency', async ({ page }) => {
  await openTool(page);
  await fill(page, { ...SCENARIOS.r1, amount: '1,234.50' });
  await submit(page);
  await expect(page.locator('#result-tiles .tile--total .tile__value')).toHaveText('£1,234.50');
  for (const bad of ['1.234,50', '1e3', '12.345']) {
    await page.fill('#f-amount', bad);
    await submit(page);
    await expect(page.locator('#error-summary'), bad).toBeVisible();
    await expect(page.locator('#f-amount')).toHaveAttribute('aria-invalid', 'true');
  }
});

test('F5: an edit makes the result stale and blocks exports until recalculated', async ({ page }) => {
  await calculate(page, 'r5');
  await page.fill('#f-rooms-0-weight', '13');
  await expect(page.locator('#result-stale')).toBeVisible();
  for (const action of ['print', 'csv', 'copy']) await expect(page.locator(`[data-action="${action}"]`)).toBeDisabled();
  await submit(page);
  for (const action of ['print', 'csv', 'copy']) await expect(page.locator(`[data-action="${action}"]`)).toBeEnabled();
});

test('F6: renaming people keeps identities, so the leftover penny does not move', async ({ page }) => {
  await calculate(page, 'f1');
  await page.fill('#f-members-0-name', 'Zed');
  await submit(page);
  expect(await page.locator('#result-tiles .tile:not(.tile--total) .tile__label').allInnerTexts()).toEqual(['Zed', 'Sam', 'Jo']);
  expect(await shownAmounts(page)).toEqual(['£3.34', '£3.33', '£3.33']);
});

test('F7: HTML-like and formula-like names show literally and export guarded', async ({ page }) => {
  const scenario = { ...SCENARIOS.r1, people: [{ name: '<img src=x onerror=alert(1)>' }, { name: '=SUM(A1)' }] };
  let dialogs = 0;
  page.on('dialog', d => { dialogs++; d.dismiss(); });
  await calculate(page, scenario);
  await expect(page.locator('#result-tiles .tile__label').first()).toHaveText('<img src=x onerror=alert(1)>');
  expect(await page.locator('#result-tiles img, #result-table img').count()).toBe(0);
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-action="csv"]')]);
  const csv = fs.readFileSync(await download.path(), 'utf8');
  expect(csv).toContain('\r\n\'=SUM(A1),Equally,600.00,GBP,Monthly,50.0\r\n');
  expect(dialogs).toBe(0);
});

test('CSV: typed room columns, no raw incomes, and the agreed filename', async ({ page }) => {
  await calculate(page, 'r5');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-action="csv"]')]);
  expect(download.suggestedFilename()).toBe('rent-split.csv');
  expect(fs.readFileSync(await download.path(), 'utf8')).toBe('\ufeffPerson,Method,Contribution,Currency,Period,Share of rent (%),Bedroom,Bedroom size,Size unit,Shared space (%),Shared space part,Bedroom part\r\n'
    + 'Alex,By room size,440.00,GBP,Monthly,36.7,Bedroom A,12.00,m²,50,200.00,240.00\r\n'
    + 'Sam,By room size,380.00,GBP,Monthly,31.7,Bedroom B,18.00,m²,50,200.00,180.00\r\n'
    + 'Jo,By room size,380.00,GBP,Monthly,31.7,Bedroom B,18.00,m²,50,200.00,180.00\r\n');
});

test('CSV and copy for an income split never include anyone\'s income', async ({ page, context, browserName }) => {
  await calculate(page, 'weekly');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-action="csv"]')]);
  const csv = fs.readFileSync(await download.path(), 'utf8');
  for (const income of ['2650', '1900', '2200', '2,650']) expect(csv).not.toContain(income);
  test.skip(browserName !== 'chromium', 'clipboard read is Chromium-only in Playwright');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.click('[data-action="copy"]');
  const copied = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');
  expect(copied).toBe('Rent split: £450.00 a week (GBP), split by income\nPriya: £176.67 (39.3% of household income)\nTom: £126.67 (28.1% of household income)\nMei: £146.66 (32.6% of household income)\nTotal: £450.00');
});

test('F8: calculating and exporting sends nothing and stores no entries', async ({ page }) => {
  await openTool(page);
  const requests = [];
  page.on('request', r => requests.push(r.url()));
  await fill(page, 'weekly');
  await submit(page);
  await expect(page.locator('#result')).toBeVisible();
  await Promise.all([page.waitForEvent('download'), page.click('[data-action="csv"]')]);
  expect(requests.filter(u => !u.startsWith(DEV) && !u.startsWith('blob:'))).toEqual([]);
  expect(requests.filter(u => u.startsWith(DEV) && !/\.(?:js|mjs|css|svg|png|ico|woff2?)(?:\?|$)/.test(u))).toEqual([]);
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }) + document.cookie);
  for (const text of ['Priya', '2650', '450']) expect(stored).not.toContain(text);
});

test('F15: limits are errors, never silent truncation or a partial result', async ({ page }) => {
  await openTool(page);
  await fill(page, { ...SCENARIOS.r1, amount: '1000000000000000' });
  await submit(page);
  await expect(page.locator('#error-summary')).toBeVisible();
  await expect(page.locator('#result')).toBeHidden();
  const add = page.locator('[data-rows="members"] [data-row-add]');
  for (let i = 2; i < 20; i++) await add.click();
  await expect(page.locator('[data-rows="members"] [data-row]')).toHaveCount(20);
  await expect(add).toBeDisabled();
  await expect(page.locator('[data-rows="members"] [data-row-limit]')).toBeVisible();
});

test.describe('form behaviour', () => {
  test('review item R1: default names are editable, selected on focus, and never repeat', async ({ page }) => {
    await openTool(page);
    await expect(page.locator('#f-members-0-name')).toHaveValue('Person 1');
    await page.click('#f-members-0-name');
    expect(await page.evaluate(() => { const el = document.activeElement; return el.value.slice(el.selectionStart, el.selectionEnd); })).toBe('Person 1');
    // Untouched defaults are not work to lose: Start over asks nothing.
    await page.click('[data-action="reset"]');
    await expect(page.locator('#confirm-dialog')).toBeHidden();
    // A new row takes the first default name nobody is using.
    await page.fill('#f-members-1-name', 'Person 3');
    await page.click('[data-rows="members"] [data-row-add]');
    await expect(page.locator('#f-members-2-name')).toHaveValue('Person 4');
    // An edited name is work: Start over now asks first.
    await page.click('[data-action="reset"]');
    await expect(page.locator('#confirm-dialog')).toBeVisible();
  });

  test('review item R2: fields side by side keep their controls in line when one shows an error', async ({ page }) => {
    await openTool(page);
    await fill(page, { ...SCENARIOS.r5, rooms: [{ name: 'Bedroom A', size: '12' }, { name: 'Bedroom B', size: '' }] });
    await submit(page);
    const top = id => page.locator(`#${id}`).evaluate(el => Math.round(el.getBoundingClientRect().top));
    expect(await top('f-rooms-1-name')).toBe(await top('f-rooms-1-weight'));
    expect(await top('f-members-0-name')).toBe(await top('f-members-0-room'));
    expect(await top('f-amount')).toBe(await top('f-currency'));
  });

  test('method choice shows only its fields and renumbers the steps', async ({ page }) => {
    await openTool(page);
    const stepTitles = async () => (await page.locator('#workspace .wstep:visible > legend').allInnerTexts()).map(t => t.replace(/\s+/g, ' ').replace(/:\s*/, ': ').trim());
    expect(await stepTitles()).toEqual(['1 Step 1: The rent', '2 Step 2: How to split it', '3 Step 3: Who\'s sharing']);
    await page.check('input[name="method"][value="room"]');
    expect(await stepTitles()).toEqual(['1 Step 1: The rent', '2 Step 2: How to split it', '3 Step 3: Bedrooms', '4 Step 4: Who\'s sharing']);
    await expect(page.locator('#f-members-0-room')).toBeVisible();
    await expect(page.locator('#f-members-0-income')).toBeHidden();
    await page.check('input[name="method"][value="income"]');
    await expect(page.locator('#f-members-0-income')).toBeVisible();
    await expect(page.locator('#f-rooms-0-name')).toBeHidden();
  });

  test('removing an occupied bedroom asks first, naming who is in it', async ({ page }) => {
    await openTool(page);
    await fill(page, 'r5');
    await page.locator('[data-rows="rooms"] [data-row]').first().locator('[data-row-remove]').click();
    await expect(page.locator('#confirm-dialog')).toContainText('Alex is in this bedroom.');
    await page.click('#confirm-dialog [data-confirm="no"]');
    await expect(page.locator('[data-rows="rooms"] [data-row]')).toHaveCount(2);
  });

  test('changing currency asks first and clears only the amounts', async ({ page }) => {
    await openTool(page);
    await fill(page, 'r2');
    await page.selectOption('#f-currency', 'EUR');
    await expect(page.locator('#confirm-dialog')).toBeVisible();
    await confirmIfAsked(page);
    await expect(page.locator('#f-amount')).toHaveValue('');
    await expect(page.locator('#f-members-0-income')).toHaveValue('');
    await expect(page.locator('#f-members-0-name')).toHaveValue('Alex');
  });
});

test.describe('independent review fixes (Wave 1)', () => {
  test.describe('an en-US visitor', () => {
    test.use({ locale: 'en-US' });
    test('USD by default, on people added later, after a currency change, and after Start over', async ({ page }) => {
      await openTool(page);
      await expect(page.locator('#f-currency')).toHaveValue('USD');
      await page.check('input[name="method"][value="income"]');
      await page.click('[data-rows="members"] [data-row-add]');
      const unit = i => page.locator('[data-rows="members"] [data-row]').nth(i).locator('[data-currency-unit]');
      await expect(unit(2)).toHaveText(await unit(0).innerText());
      await page.selectOption('#f-currency', 'EUR');
      await page.click('[data-rows="members"] [data-row-add]');
      await expect(unit(3)).toHaveText('€');
      await page.fill('#f-amount', '1200');
      await page.click('[data-action="reset"]');
      await confirmIfAsked(page);
      await expect(page.locator('#f-currency')).toHaveValue('USD');
    });
  });

  test('an error inside closed More options opens it, and its summary link reaches the field', async ({ page }) => {
    await openTool(page);
    await fill(page, { ...SCENARIOS.r5, common: '150' });
    const more = page.locator('details.more', { has: page.locator('#f-commonPercent') });
    await more.locator('summary').click();
    await expect(more).not.toHaveAttribute('open', '');
    await submit(page);
    await expect(more).toHaveAttribute('open', '');
    await page.click('#error-summary a[href="#f-commonPercent"]');
    await expect(page.locator('#f-commonPercent')).toBeFocused();
  });

  test('agreed weights read as weights, not sizes', async ({ page }) => {
    await calculate(page, 'r6a');
    await expect(page.locator('#result-table thead')).toContainText('Weight');
    await expect(page.locator('#result-table thead')).not.toContainText('Size');
    await expect(page.locator('#result-method')).toContainText('by agreed weight (a total weight of 3)');
  });

  test('a shared bedroom\'s leftover penny is named', async ({ page }) => {
    // £1,200.02: the bedroom part is £600.01, so Bedroom B gets £360.01 (largest remainder),
    // which Sam (listed first) and Jo split as £180.01 and £180.00.
    await calculate(page, { ...SCENARIOS.r5, amount: '1200.02' });
    await expect(page.locator('#result-method')).toContainText("Bedroom B's part didn't divide exactly, so £0.01 was left over. Sam pays £0.01 more");
    await expect(page.locator('#result-table tbody tr').nth(1)).toContainText('£180.01');
  });
});

test.describe('accessibility and layout', () => {
  for (const width of [320, 1280]) {
    test(`axe: empty, error and result states at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await openTool(page);
      expect(await axeViolations(page), 'empty').toEqual([]);
      await page.check('input[name="method"][value="room"]');
      await submit(page);
      await expect(page.locator('#error-summary')).toBeVisible();
      expect(await axeViolations(page), 'error').toEqual([]);
      await fill(page, 'r5');
      await submit(page);
      await expect(page.locator('#result')).toBeVisible();
      expect(await axeViolations(page), 'result').toEqual([]);
    });

    test(`reflow: no horizontal scrolling at ${width} px with a long room result`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await calculate(page, 'long');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }

  test('guide page: axe clean, links to the tool', async ({ page }) => {
    await open(page, '/guides/how-to-split-rent/');
    expect(await axeViolations(page)).toEqual([]);
    await expect(page.locator(`main a[href="${URL}"]`).first()).toBeVisible();
  });

  test('keyboard: the whole room split can be done without a mouse', async ({ page }) => {
    await openTool(page);
    await page.focus('#f-amount');
    await page.keyboard.type('1200');
    await page.focus('input[name="method"][value="equal"]');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('input[name="method"][value="room"]')).toBeChecked();
    for (const [id, text] of [['f-rooms-0-weight', '12'], ['f-rooms-1-weight', '18']]) { await page.focus(`#${id}`); await page.keyboard.type(text); }
    await page.focus('#workspace button[type="submit"]');
    await page.keyboard.press('Enter');
    await expect(page.locator('#result')).toBeVisible();
    await expect(page.locator('#result-tiles .tile--total .tile__value')).toHaveText('£1,200.00');
  });
});

test.describe('without JavaScript (F13)', () => {
  test.use({ javaScriptEnabled: false });
  test('method, worked examples and FAQs are there; the form is hidden and explained', async ({ page }) => {
    await open(page, URL);
    await expect(page.locator('h1')).toHaveText('Rent split calculator');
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

  for (const [id, ceiling] of [['r5', 1], ['weekly', 1], ['long', 2]]) {
    test(`F11 page ceiling, ${id}: ≤ ${ceiling} in A4 and Letter, colour and ink`, async ({ page }) => {
      await calculate(page, id);
      for (const format of ['A4', 'Letter']) for (const mode of ['colour', 'ink']) {
        const n = pages(await pdfOf(page, format, mode));
        expect(n, `${format} ${mode}`).toBeGreaterThan(0);
        expect(n, `${format} ${mode}`).toBeLessThanOrEqual(ceiling);
      }
    });
  }

  test('print view: every amount, the tenancy note, and incomes only when asked for', async ({ page }) => {
    await calculate(page, 'weekly');
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    const root = page.locator('.print-root');
    for (const text of ['£176.67', '£126.67', '£146.66', '£450.00', 'Agreeing a split doesn’t change anyone’s obligations under your tenancy.']) await expect(root).toContainText(text);
    await expect(root).not.toContainText('£2,650.00');
    await page.check('input[name="print-option"][value="incomes"]');
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    await expect(root).toContainText('£2,650.00');
  });
});
