/* Monthly bill tracker (W06-P04 C2; acceptance B01–B07 and X01). Drives the
   real page in the dev + Preview build: the fixtures, paid-mark matching and
   reconciliation (B05, B06), named errors (R3), F4–F8, F13, F15, axe, reflow,
   keyboard, the shared screen calendar (D-6 contract), exports and print.
   "Today" is fixed with Playwright's clock where a fixture needs one.
   Scenarios are shared with scripts/review-evidence.cjs. */
'use strict';
const fs = require('node:fs');
const { test, expect } = require('@playwright/test');
const { DEV, open } = require('../helpers/site.cjs');
const { axeViolations } = require('../helpers/axe.cjs');
const { URL, SCENARIOS, fill, setRows, confirmIfAsked, tickPaid, payment, shownPayments } = require('./monthly-bill-tracker.scenarios.cjs');

const submit = page => page.click('#workspace button[type="submit"]');
async function openTool(page, today = null) {
  if (today) await page.clock.setFixedTime(new Date(`${today}T12:00:00Z`));
  await open(page, URL);
  await expect(page.locator('#workspace')).toBeVisible();
}
async function build(page, id, scenario = SCENARIOS[id]) {
  await openTool(page, scenario.today);
  await fill(page, scenario);
  await submit(page);
  await expect(page.locator('#result')).toBeVisible();
}
const tileValue = (page, label) => page.locator('#result-tiles .tile', { has: page.locator('.tile__label', { hasText: label }) }).locator('.tile__value');
const tileText = (page, label) => page.locator('#result-tiles .tile', { has: page.locator('.tile__label', { hasText: label }) });
const errorList = page => page.locator('#error-summary li').allInnerTexts();
const tick = (page, date, label) => payment(page, date, label).first().locator('input[type=checkbox]');
const csvOf = async page => {
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-action="csv"]')]);
  return { name: download.suggestedFilename(), text: fs.readFileSync(await download.path(), 'utf8') };
};

test.describe('fixtures through the page (B01–B04, X01 currencies)', () => {
  for (const id of ['b01', 'b02feb', 'b02leap', 'b02mar', 'b02yearly', 'b02yearlyLeap', 'b03feb', 'b03may', 'b03edge', 'b04', 'jpy', 'kwd']) {
    const s = SCENARIOS[id];
    test(`${id}: ${s.expect.count} payments, ${s.expect.total} scheduled`, async ({ page }) => {
      await build(page, id);
      await expect(tileValue(page, 'Scheduled')).toHaveText(s.expect.total);
      const shown = await shownPayments(page);
      expect(shown).toHaveLength(s.expect.count);
      for (const [i, [date, name, amount, detail]] of (s.expect.payments || []).entries()) {
        expect(shown[i].slice(0, 3)).toEqual([date, name, amount]);
        if (detail) expect(shown[i][3]).toContain(detail);
        else expect(shown[i][3]).not.toContain('Moved');
      }
    });
  }

  test('B03: a valid month with no payments is an explicit empty state, with a future next payment', async ({ page }) => {
    await build(page, 'b03empty');
    await expect(tileValue(page, 'Scheduled')).toHaveText('£0.00');
    await expect(page.locator('#result-agenda')).toHaveText('No payments fall due in February 2027.');
    const [amount, name, date] = SCENARIOS.b03empty.expect.next;
    await expect(tileValue(page, 'Next payment due')).toHaveText(amount);
    await expect(tileText(page, 'Next payment due')).toContainText(`${name}${date}`);
    await expect(page.locator('#result-calendar td.cal__day')).toHaveCount(28);
    await expect(page.locator('#result-calendar .cal__item')).toHaveCount(0);
  });

  test('B03: 2101 and impossible dates fail with no partial result', async ({ page }) => {
    await openTool(page);
    await fill(page, { ...SCENARIOS.b03edge, month: '2101-01' });
    await submit(page);
    expect(await errorList(page)).toEqual(['Enter a year from 2000 to 2100.']);
    await expect(page.locator('#result')).toBeHidden();
    await fill(page, { ...SCENARIOS.b03edge, bills: [{ label: 'Rent', amount: '950', cadence: 'monthly', date: '2101-01-01' }] });
    await submit(page);
    expect(await errorList(page)).toEqual(['Enter a real date from 2000 to 2100 for when Rent is first due.']);
    // 30 February: a native date input empties it (the page asks for the date); where the
    // browser falls back to a text box, the core rejects it as not a real date.
    const native = await page.locator('#f-bills-0-firstDueDate').evaluate(el => { el.value = '2027-02-30'; el.dispatchEvent(new Event('input', { bubbles: true })); return el.value === ''; });
    await submit(page);
    expect(await errorList(page)).toEqual([native ? 'Enter the date Rent is first due.' : 'Enter a real date from 2000 to 2100 for when Rent is first due.']);
    await expect(page.locator('#result')).toBeHidden();
  });

  test('B04: an incomplete row blocks the whole schedule and is named', async ({ page }) => {
    await openTool(page);
    await fill(page, { month: '2027-01', bills: [{ label: 'Rent', amount: '400', cadence: 'monthly', date: '2027-01-01' }, { label: 'Rent', amount: '', cadence: 'monthly', date: '2027-01-01' }] });
    await submit(page);
    expect(await errorList(page)).toEqual(['Enter the amount for Rent.']);
    await expect(page.locator('#result')).toBeHidden();
  });
});

test.describe('paid status (B05, B06)', () => {
  test('B05: paid, outstanding, overdue and next due on 10 January; next moves to February', async ({ page }) => {
    const s = SCENARIOS.b05;
    await build(page, 'b05');
    await tickPaid(page, 'b05');
    await expect(tileValue(page, 'Scheduled')).toHaveText(s.expect.total);
    await expect(tileValue(page, 'Paid')).toHaveText(s.expect.paid);
    await expect(tileValue(page, 'Outstanding')).toHaveText(s.expect.outstanding);
    await expect(page.locator('#result-overdue')).toHaveText('Overdue: Water £10.00, due Sunday 3 January.');
    await expect(payment(page, '2027-01-03', 'Water').locator('[data-detail]')).toHaveText('Monthly · Overdue');
    await expect(page.locator('#result-status')).toContainText('Sunday 10 January 2027');
    await expect(tileValue(page, 'Next payment due')).toHaveText(s.expect.next[0]);
    await expect(tileText(page, 'Next payment due')).toContainText(s.expect.next[1] + s.expect.next[2]);
    // Ticking is a status change: no stale banner, exports stay enabled, focus stays on the tick.
    await tick(page, '2027-01-20', 'Phone').focus();
    await page.keyboard.press('Space');
    await expect(tick(page, '2027-01-20', 'Phone')).toBeChecked();
    await expect(tick(page, '2027-01-20', 'Phone')).toBeFocused();
    await expect(page.locator('#result-stale')).toBeHidden();
    await expect(page.locator('[data-action="csv"]')).toBeEnabled();
    await expect(tileValue(page, 'Paid')).toHaveText('£50.00');
    await expect(tileValue(page, 'Next payment due')).toHaveText(s.expect.nextAfter[0]);
    await expect(tileText(page, 'Next payment due')).toContainText(s.expect.nextAfter[1] + s.expect.nextAfter[2]);
    // Explicit unmarking removes the mark.
    await tick(page, '2027-01-01', 'Rent').uncheck();
    await expect(tileValue(page, 'Paid')).toHaveText('£20.00');
    await expect(page.locator('#result-overdue')).toContainText('Rent £30.00, due Friday 1 January and Water £10.00');
  });

  test('B05: a payment due today says so', async ({ page }) => {
    await build(page, 'b05', { ...SCENARIOS.b05, today: '2027-01-20' });
    await expect(payment(page, '2027-01-20', 'Phone').locator('[data-detail]')).toHaveText('Monthly · Due today');
    await expect(page.locator('#result-overdue')).toContainText('Due today: Phone £20.00.');
    await expect(page.locator('#result-agenda li[data-date="2027-01-20"] .agenda__date')).toHaveText('Wednesday 20 January 2027 (today)');
  });

  const rent = { month: '2027-01', today: '2027-01-10', bills: [{ label: 'Rent', amount: '30', cadence: 'monthly', date: '2027-01-01' }] };
  async function markJanAndFeb(page) {
    await build(page, 'rent', rent);
    await tick(page, '2027-01-01', 'Rent').check();
    await page.click('[data-month-step="1"]');
    await expect(page.locator('#result-status')).toContainText('February 2027');
    await tick(page, '2027-02-01', 'Rent').check();
    await page.click('[data-month-step="-1"]');
    await expect(tick(page, '2027-01-01', 'Rent')).toBeChecked();
  }
  const rebuildFebruary = async (page, label = 'Rent') => {
    await page.click('[data-month-step="1"]');
    return tick(page, '2027-02-01', label);
  };

  test('B06: switching months and renaming keep matching marks', async ({ page }) => {
    await markJanAndFeb(page);
    // Navigating months is in place: the form follows, nothing is stale.
    await expect(page.locator('#f-month')).toHaveValue('01');
    await page.fill('#f-bills-0-label', 'Flat rent');
    await expect(page.locator('#result-stale')).toBeVisible();
    await expect(tick(page, '2027-01-01', 'Rent')).toBeDisabled();
    await submit(page);
    await expect(tick(page, '2027-01-01', 'Flat rent')).toBeChecked();
    await expect(await rebuildFebruary(page, 'Flat rent')).toBeChecked();
  });

  for (const [what, change, restore] of [
    ['an amount edit', page => page.fill('#f-bills-0-amount', '31'), page => page.fill('#f-bills-0-amount', '30')],
    ['an anchor change', page => page.fill('#f-bills-0-firstDueDate', '2027-01-02'), page => page.fill('#f-bills-0-firstDueDate', '2027-01-01')],
    ['a currency change', async page => { await page.selectOption('#f-currency', 'EUR'); await confirmIfAsked(page); await page.fill('#f-bills-0-amount', '30'); },
      async page => { await page.selectOption('#f-currency', 'GBP'); await confirmIfAsked(page); await page.fill('#f-bills-0-amount', '30'); }]
  ]) {
    test(`B06: ${what} purges marks in every month, and restoring the row does not revive them`, async ({ page }) => {
      await markJanAndFeb(page);
      await change(page);
      await submit(page);
      await restore(page);
      await submit(page);
      await expect(tick(page, '2027-01-01', 'Rent')).not.toBeChecked();
      await expect(await rebuildFebruary(page)).not.toBeChecked();
      await expect(tileValue(page, 'Paid')).toHaveText('£0.00');
    });
  }

  test('B06: deleting a ticked bill asks first, then its marks are gone for good', async ({ page }) => {
    await markJanAndFeb(page);
    await page.click('[data-rows="bills"] [data-row-add]');
    await fill(page, { bills: [{ label: 'Rent', amount: '30', cadence: 'monthly', date: '2027-01-01' }, { label: 'Rent', amount: '30', cadence: 'monthly', date: '2027-01-01' }] });
    await page.locator('[data-rows="bills"] [data-row]').first().locator('[data-row-remove]').click();
    await expect(page.locator('#confirm-dialog')).toContainText('Rent has 2 payments ticked as paid. Removing it clears those ticks.');
    await page.click('#confirm-dialog [data-confirm="yes"]');
    await submit(page);
    // The remaining row has identical data but its own identity: no tick carries over.
    await expect(tick(page, '2027-01-01', 'Rent')).not.toBeChecked();
    await expect(await rebuildFebruary(page)).not.toBeChecked();
  });

  test('B06: an invalid draft leaves the marks untouched', async ({ page }) => {
    await markJanAndFeb(page);
    await page.fill('#f-bills-0-amount', 'thirty');
    await submit(page);
    await expect(page.locator('#error-summary')).toBeVisible();
    await page.fill('#f-bills-0-amount', '30');
    await submit(page);
    await expect(tick(page, '2027-01-01', 'Rent')).toBeChecked();
    await expect(await rebuildFebruary(page)).toBeChecked();
  });
});

test.describe('named errors (R3) and parsing', () => {
  test('each message names the bill and sits on the field to fix', async ({ page }) => {
    await openTool(page);
    await fill(page, { month: '2027-01', bills: [
      { label: 'Rent', amount: '', cadence: 'monthly', date: '2027-01-01' },
      { label: 'Energy', amount: '12.345', cadence: 'monthly', date: '' },
      { label: 'Water', amount: '0', cadence: 'monthly', date: '2027-01-03' }] });
    await page.fill('#f-year', '');
    await submit(page);
    await expect(page.locator('#result')).toBeHidden();
    const errors = await errorList(page);
    expect(errors).toEqual(['Enter the year to show, for example 2027.', 'Enter the amount for Rent.', 'Energy’s amount: use no more than 2 decimal places.',
      'Enter the date Energy is first due.', 'Enter an amount above zero for Water.']);
    for (const [i, text] of errors.entries()) {
      await page.locator('#error-summary a').nth(i).click();
      const focused = await page.evaluate(() => document.activeElement.id);
      await expect(page.locator(`.ferr[data-for="${focused}"]`)).toContainText(text.replace(/\.$/, ''));
    }
  });

  test('a blank name gets a stable generic label, and messages say which bill', async ({ page }) => {
    await openTool(page);
    await fill(page, { month: '2027-01', bills: [{ label: '', amount: '5', cadence: 'monthly', date: '2027-01-01' }, { label: '', amount: '', cadence: 'monthly', date: '2027-01-02' }] });
    await submit(page);
    expect(await errorList(page)).toEqual(['Enter the amount for bill 2.']);
    await page.fill('#f-bills-1-amount', '6');
    await submit(page);
    expect((await shownPayments(page)).map(p => p[1])).toEqual(['Bill 1', 'Bill 2']);
  });

  test('F4: money parsing is strict for the currency', async ({ page }) => {
    await openTool(page);
    await fill(page, { month: '2027-01', bills: [{ label: 'Rent', amount: '1,234.50', cadence: 'monthly', date: '2027-01-01' }] });
    await submit(page);
    await expect(tileValue(page, 'Scheduled')).toHaveText('£1,234.50');
    for (const bad of ['1.234,50', '1e3', '12.345']) {
      await page.fill('#f-bills-0-amount', bad);
      await submit(page);
      await expect(page.locator('#error-summary'), bad).toBeVisible();
      await expect(page.locator('#f-bills-0-amount')).toHaveAttribute('aria-invalid', 'true');
    }
  });
});

test('F5: an edit makes the result stale and blocks exports, ticks and month steps until rebuilt', async ({ page }) => {
  await build(page, 'b05');
  await page.fill('#f-bills-1-amount', '11');
  await expect(page.locator('#result-stale')).toBeVisible();
  for (const action of ['print', 'csv', 'copy']) await expect(page.locator(`[data-action="${action}"]`)).toBeDisabled();
  await expect(tick(page, '2027-01-01', 'Rent')).toBeDisabled();
  await expect(page.locator('[data-month-step="1"]')).toBeDisabled();
  await submit(page);
  for (const action of ['print', 'csv', 'copy']) await expect(page.locator(`[data-action="${action}"]`)).toBeEnabled();
  await expect(tick(page, '2027-01-01', 'Rent')).toBeEnabled();
});

test('F6: removing the first bill keeps the identities and names of the rest', async ({ page }) => {
  await openTool(page);
  await page.click('[data-rows="bills"] [data-row-add]');
  await expect(page.locator('#f-bills-1-label')).toHaveValue('Bill 2');
  await page.locator('[data-rows="bills"] [data-row]').first().locator('[data-row-remove]').click();
  await expect(page.locator('#f-bills-0-label')).toHaveValue('Bill 2');
  await fill(page, { month: '2027-01', bills: [{ amount: '5', cadence: 'monthly', date: '2027-01-01' }] });
  await page.fill('#f-bills-0-label', '');
  await submit(page);
  // A cleared name falls back to the row's own number, not its position.
  expect((await shownPayments(page)).map(p => p[1])).toEqual(['Bill 2']);
});

test('F7: HTML-like and formula-like names show literally and export guarded', async ({ page }) => {
  let dialogs = 0;
  page.on('dialog', d => { dialogs++; d.dismiss(); });
  await build(page, 'hostile', { month: '2027-01', bills: [{ label: '<img src=x onerror=alert(1)>', amount: '5', cadence: 'monthly', date: '2027-01-01' }, { label: '=SUM(A1)', amount: '6', cadence: 'monthly', date: '2027-01-02' }] });
  await expect(page.locator('#result-agenda strong').first()).toHaveText('<img src=x onerror=alert(1)>');
  await expect(page.locator('#result-calendar .cal__item').first()).toContainText('<img src=x onerror=alert(1)>');
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await expect(page.locator('.print-root')).toContainText('<img src=x onerror=alert(1)>');
  expect(await page.locator('#result-agenda img, #result-calendar img, .print-root img[src="x"]').count()).toBe(0);
  const { text } = await csvOf(page);
  expect(text).toContain('\r\n2027-01-02,\'=SUM(A1),monthly,6.00,GBP,unpaid,');
  expect(dialogs).toBe(0);
});

test.describe('exports', () => {
  test('CSV: exactly the spec columns, current paid status, neutral filename', async ({ page }) => {
    await build(page, 'b05');
    await tickPaid(page, 'b05');
    const { name, text } = await csvOf(page);
    expect(name).toBe('bill-schedule.csv');
    expect(text).toBe('\ufeffdue_date,bill,cadence,amount,currency,paid_status,overdue\r\n'
      + '2027-01-01,Rent,monthly,30.00,GBP,paid,no\r\n'
      + '2027-01-03,Water,monthly,10.00,GBP,unpaid,yes\r\n'
      + '2027-01-20,Phone,monthly,20.00,GBP,unpaid,no\r\n');
  });

  test('CSV keeps currency precision (JPY, KWD) and cadence words', async ({ page }) => {
    await build(page, 'kwd');
    const { text } = await csvOf(page);
    expect(text.split('\r\n').slice(1, 3)).toEqual(['2027-01-01,Rent,monthly,250.125,KWD,unpaid,no', '2027-01-07,Phone,every 2 weeks,4.005,KWD,unpaid,no']);
  });

  test('B07: a valid empty month downloads headings only and says why', async ({ page }) => {
    await build(page, 'empty');
    const { text } = await csvOf(page);
    expect(text).toBe('\ufeffdue_date,bill,cadence,amount,currency,paid_status,overdue\r\n');
    await expect(page.locator('#export-status')).toHaveText('No payments fall due in February 2027, so the CSV has its column headings and no payment rows.');
  });

  test('copy: a plain-text summary of the month', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'clipboard read is Chromium-only in Playwright');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await build(page, 'b05');
    await tickPaid(page, 'b05');
    await page.click('[data-action="copy"]');
    const copied = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');
    expect(copied).toBe([
      'Bills for January 2027 (GBP), paid status as of Sunday 10 January 2027',
      'Scheduled: £60.00 (3 payments)', 'Paid: £30.00 (1 payment)', 'Outstanding: £30.00 (2 payments, 1 overdue)',
      'Next payment due: Phone £20.00, due Wednesday 20 January 2027',
      'Friday 1 January 2027: Rent £30.00 (monthly, paid)', 'Sunday 3 January 2027: Water £10.00 (monthly, overdue)', 'Wednesday 20 January 2027: Phone £20.00 (monthly, unpaid)'
    ].join('\n'));
    // A valid empty month copies too.
    await openTool(page, '2027-02-10');
    await fill(page, 'empty');
    await submit(page);
    await page.click('[data-action="copy"]');
    expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n')).toBe(
      'Bills for February 2027 (GBP), paid status as of Wednesday 10 February 2027\nNo payments fall due in February 2027.\nNext payment due: Gym £29.99, due Monday 15 March 2027');
  });
});

test('F8: building, ticking and exporting send nothing and store nothing', async ({ page }) => {
  await openTool(page, '2027-01-10');
  const requests = [];
  page.on('request', r => requests.push(r.url()));
  await fill(page, 'b05');
  await submit(page);
  await tickPaid(page, 'b05');
  await page.click('[data-month-step="1"]');
  await Promise.all([page.waitForEvent('download'), page.click('[data-action="csv"]')]);
  expect(requests.filter(u => !u.startsWith(DEV) && !u.startsWith('blob:'))).toEqual([]);
  expect(requests.filter(u => u.startsWith(DEV) && !/\.(?:js|mjs|css|svg|png|ico|woff2?)(?:\?|$)/.test(u))).toEqual([]);
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }) + document.cookie + location.href);
  for (const text of ['Rent', 'Water', '2027-01', '30.00']) expect(stored).not.toContain(text);
});

test('F15: limits are errors, never silent truncation or a partial result', async ({ page }) => {
  await openTool(page);
  await fill(page, { month: '2027-01', bills: [{ label: 'x'.repeat(101), amount: '1000000000', cadence: 'monthly', date: '2027-01-01' }] });
  await expect(page.locator('#f-bills-0-label')).toHaveValue('x'.repeat(101));
  await submit(page);
  expect(await errorList(page)).toEqual(['Shorten the name of bill 1 to 100 characters or fewer.', 'Bill 1’s amount: enter an amount no larger than 999,999,999.']);
  await expect(page.locator('#result')).toBeHidden();
  await setRows(page, 100);
  const add = page.locator('[data-rows="bills"] [data-row-add]');
  await expect(page.locator('[data-rows="bills"] [data-row]')).toHaveCount(100);
  await expect(add).toBeDisabled();
  await expect(page.locator('[data-rows="bills"] [data-row-limit]')).toBeVisible();
});

test('F15: the maximum of 100 bills builds a complete, reconciled schedule', async ({ page }) => {
  await build(page, 'max');
  const shown = await shownPayments(page);
  await expect(tileText(page, 'Scheduled')).toContainText(`${shown.length} payments in January 2027`);
  // Every payment is in the agenda; the calendar repeats them, summarising crowded days.
  const inCalendar = await page.$$eval('#result-calendar td.cal__day', cells => cells.reduce((n, td) => n + td.querySelectorAll('.cal__item').length
    + Number((td.querySelector('.cal__more') || { textContent: '0' }).textContent.match(/\d+/)[0]), 0));
  expect(inCalendar).toBe(shown.length);
});

test.describe('form behaviour', () => {
  test('R1: default names are editable, selected on focus, and untouched defaults are not work', async ({ page }) => {
    await openTool(page);
    await expect(page.locator('#f-bills-0-label')).toHaveValue('Bill 1');
    await expect(page.locator('#f-bills-0-cadence')).toHaveValue('monthly');
    await page.click('#f-bills-0-label');
    expect(await page.evaluate(() => { const el = document.activeElement; return el.value.slice(el.selectionStart, el.selectionEnd); })).toBe('Bill 1');
    await page.click('[data-action="reset"]');
    await expect(page.locator('#confirm-dialog')).toBeHidden();
    await page.fill('#f-bills-0-amount', '5');
    await page.click('[data-action="reset"]');
    await expect(page.locator('#confirm-dialog')).toBeVisible();
  });

  test('R2: fields in a bill keep their controls in line when one shows an error', async ({ page }) => {
    await openTool(page);
    await fill(page, { month: '2027-01', bills: [{ label: 'Rent', amount: '', cadence: 'monthly', date: '2027-01-01' }] });
    await submit(page);
    const top = id => page.locator(`#${id}`).evaluate(el => Math.round(el.getBoundingClientRect().top));
    const tops = await Promise.all(['label', 'amount', 'cadence', 'firstDueDate'].map(f => top(`f-bills-0-${f}`)));
    expect(new Set(tops).size).toBe(1);
    expect(await top('f-month')).toBe(await top('f-year'));
  });

  test('defaults: this month, Monday weeks and pounds for en-GB', async ({ page }) => {
    await openTool(page, '2027-03-05');
    await expect(page.locator('#f-month')).toHaveValue('03');
    await expect(page.locator('#f-year')).toHaveValue('2027');
    await expect(page.locator('#f-weekStart')).toHaveValue('0');
    await expect(page.locator('#f-currency')).toHaveValue('GBP');
  });

  test.describe('an en-US visitor', () => {
    test.use({ locale: 'en-US' });
    test('Sunday weeks and US dollars by default, restored by Start over', async ({ page }) => {
      await openTool(page);
      await expect(page.locator('#f-weekStart')).toHaveValue('6');
      await expect(page.locator('#f-currency')).toHaveValue('USD');
      await page.fill('#f-bills-0-amount', '5');
      await page.selectOption('#f-weekStart', '0');
      await page.click('[data-action="reset"]');
      await confirmIfAsked(page);
      await expect(page.locator('#f-weekStart')).toHaveValue('6');
      await expect(page.locator('#f-currency')).toHaveValue('USD');
    });
  });

  test('changing currency asks first and clears amounts and ticks, keeping names and dates', async ({ page }) => {
    await build(page, 'b05');
    await tickPaid(page, 'b05');
    await page.selectOption('#f-currency', 'EUR');
    await expect(page.locator('#confirm-dialog')).toContainText('clears them');
    await page.click('#confirm-dialog [data-confirm="no"]');
    await expect(page.locator('#f-currency')).toHaveValue('GBP');
    await page.selectOption('#f-currency', 'EUR');
    await confirmIfAsked(page);
    await expect(page.locator('#f-bills-0-amount')).toHaveValue('');
    await expect(page.locator('#f-bills-0-label')).toHaveValue('Rent');
    await expect(page.locator('#f-bills-0-firstDueDate')).toHaveValue('2027-01-01');
    for (const i of [0, 1, 2]) await page.fill(`#f-bills-${i}-amount`, ['30', '10', '20'][i]);
    await submit(page);
    await expect(tileValue(page, 'Paid')).toHaveText('€0.00');
  });

  test('removing an unticked bill does not ask', async ({ page }) => {
    await build(page, 'b05');
    await page.locator('[data-rows="bills"] [data-row]').nth(2).locator('[data-row-remove]').click();
    await expect(page.locator('#confirm-dialog')).toBeHidden();
    await expect(page.locator('[data-rows="bills"] [data-row]')).toHaveCount(2);
    await expect(page.locator('#result-stale')).toBeVisible();
  });
});

test.describe('screen calendar (D-6 contract)', () => {
  test('open on wide screens, directly before the agenda, text only, with states in words', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await build(page, 'b05');
    await tickPaid(page, 'b05');
    const view = page.locator('[data-calendar-view]');
    await expect(view).toHaveAttribute('open', '');
    expect(await view.evaluate(el => el.nextElementSibling.id)).toBe('result-agenda');
    await expect(view.locator('input, button, select, a, textarea')).toHaveCount(0);
    await expect(view.locator('thead th')).toHaveCount(7);
    await expect(view.locator('td.cal__day')).toHaveCount(31);
    await expect(view.locator('td[data-date="2027-01-01"]')).toContainText('Rent £30.00Paid');
    await expect(view.locator('td[data-date="2027-01-03"]')).toContainText('Water £10.00Overdue');
    await expect(view.locator('td[data-date="2027-01-10"] .cal__tag')).toHaveText('Today');
    // Every calendar entry is in the agenda.
    expect(await view.locator('.cal__item').count()).toBe((await shownPayments(page)).length);
  });

  test('closed below 48rem; the agenda carries the page', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await build(page, 'b05');
    await expect(page.locator('[data-calendar-view]')).not.toHaveAttribute('open', '');
    await expect(page.locator('#result-agenda')).toBeVisible();
    await expect(tick(page, '2027-01-20', 'Phone')).toBeVisible();
  });

  test('a moved payment keeps its adjustment label in the calendar and agenda', async ({ page }) => {
    await build(page, 'b02feb');
    await expect(page.locator('#result-calendar td[data-date="2027-02-28"]')).toContainText('Moved from the 31st');
    await expect(page.locator('#result-method')).toContainText('February 2027 has no 31st');
  });

  test('week start changes the layout in place, in both conventions', async ({ page }) => {
    await build(page, 'b01');
    const heads = () => page.locator('#result-calendar thead th .sr-only').allTextContents();
    expect(await heads()).toEqual(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']);
    // 1 January 2027 is a Friday: fifth column with Monday weeks, sixth with Sunday weeks.
    expect(await page.locator('#result-calendar tbody tr').first().locator('td').evaluateAll(tds => tds.findIndex(td => td.dataset.date === '2027-01-01'))).toBe(4);
    await page.selectOption('#f-weekStart', '6');
    await expect(page.locator('#result-stale')).toBeHidden();
    expect(await heads()).toEqual(['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']);
    expect(await page.locator('#result-calendar tbody tr').first().locator('td').evaluateAll(tds => tds.findIndex(td => td.dataset.date === '2027-01-01'))).toBe(5);
    await expect(page.locator('#result-calendar caption')).toHaveText('January 2027, weeks starting on Sunday');
  });

  test('month steps run in place, from today’s view to later months, within 2000–2100', async ({ page }) => {
    await build(page, 'b03edge');
    await expect(page.locator('[data-month-step="1"]')).toBeHidden();
    await page.click('[data-month-step="-1"]');
    await expect(page.locator('#result-status')).toContainText('November 2100');
    await expect(page.locator('#f-month')).toHaveValue('11');
    await expect(page.locator('#result-stale')).toBeHidden();
  });
});

test.describe('accessibility and layout', () => {
  for (const width of [320, 1280]) {
    test(`axe: empty, error and result states at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await openTool(page, '2027-01-10');
      expect(await axeViolations(page), 'empty').toEqual([]);
      await submit(page);
      await expect(page.locator('#error-summary')).toBeVisible();
      expect(await axeViolations(page), 'error').toEqual([]);
      await fill(page, 'b05');
      await submit(page);
      await tickPaid(page, 'b05');
      await expect(page.locator('#result')).toBeVisible();
      expect(await axeViolations(page), 'result').toEqual([]);
    });
  }

  test('reflow: no page overflow or clipping, and no truncated select, at 320 to 1280 px', async ({ page }) => {
    await build(page, 'dense');
    const found = {};
    for (const width of [320, 375, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      found[width] = await page.evaluate(() => {
        const doc = document.documentElement;
        const issues = doc.scrollWidth > doc.clientWidth + 1 ? [`page ${doc.scrollWidth} > ${doc.clientWidth}`] : [];
        for (const el of document.querySelectorAll('main .btn, main .tile__value, main .field__label')) {
          if (el.checkVisibility() && getComputedStyle(el).overflow !== 'visible' && (el.scrollWidth > el.clientWidth + 1)) issues.push('clipped ' + el.className);
        }
        for (const sel of document.querySelectorAll('main select')) {
          if (!sel.checkVisibility()) continue;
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
          if (sel.getBoundingClientRect().width + 1 < need) { issues.push(`#${sel.id} truncated`); break; }
        }
        return issues;
      });
    }
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    await page.setViewportSize({ width: 1280, height: 900 });
    found['1280 text 200%'] = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 ? ['page'] : []);
    expect(Object.fromEntries(Object.entries(found).filter(([, v]) => v.length))).toEqual({});
  });

  test('guide page: axe clean, links to the tool', async ({ page }) => {
    await open(page, '/guides/how-to-track-monthly-bills/');
    expect(await axeViolations(page)).toEqual([]);
    await expect(page.locator(`main a[href="${URL}"]`).first()).toBeVisible();
    await expect(page.locator('h1')).toHaveText('How to track monthly bills and due dates');
  });

  test('keyboard: build a schedule and tick a payment without a mouse', async ({ page }) => {
    await openTool(page, '2027-01-10');
    await page.focus('#f-bills-0-label');
    await page.keyboard.type('Rent');
    await page.keyboard.press('Tab');
    await page.keyboard.type('30');
    await page.focus('#f-bills-0-firstDueDate');
    await page.locator('#f-bills-0-firstDueDate').fill('2027-01-01');
    await page.focus('#workspace button[type="submit"]');
    await page.keyboard.press('Enter');
    await expect(page.locator('#result')).toBeVisible();
    await expect(page.locator('#result-title')).toBeFocused();
    await tick(page, '2027-01-01', 'Rent').focus();
    await page.keyboard.press('Space');
    await expect(tick(page, '2027-01-01', 'Rent')).toBeChecked();
    await expect(tileValue(page, 'Paid')).toHaveText('£30.00');
    await page.locator('[data-calendar-view] summary').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-calendar-view]')).not.toHaveAttribute('open', '');
  });
});

test.describe('without JavaScript (F13)', () => {
  test.use({ javaScriptEnabled: false });
  test('method, worked examples and FAQs are there; the form is hidden and explained', async ({ page }) => {
    await open(page, URL);
    await expect(page.locator('h1')).toHaveText('Monthly Bill Tracker');
    for (const region of ['method', 'example', 'faqs']) await expect(page.locator(`[data-region="${region}"] h2`).first()).toBeVisible();
    await expect(page.locator('.notice--noscript')).toBeVisible();
    await expect(page.locator('#workspace')).toBeHidden();
  });
});

test.describe('print (Chromium page.pdf)', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'page.pdf() is Chromium-only');
  const pages = pdf => (pdf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g) || []).length;
  const rebuildPrint = page => page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  async function pdfOf(page, format, mode) {
    await page.check(`input[name="print-mode"][value="${mode}"]`);
    await rebuildPrint(page);
    const pdf = await page.pdf({ format, preferCSSPageSize: false });
    return pdf;
  }

  // Ceilings (A4 and US Letter, colour and ink-saving). A normal month is one
  // landscape calendar page and one agenda page; crowded days add a portrait
  // continuation; the 100-bill limit (147 payments) continues readably.
  for (const [id, ceiling] of [['household', 1], ['sunday', 1], ['empty', 1], ['b05', 1], ['householdAgenda', 1], ['householdBoth', 2], ['emptyBoth', 2],
    ['dense', 2], ['denseBoth', 4], ['max', 8], ['maxBoth', 16]]) {
    test(`page ceiling, ${id}: ≤ ${ceiling} in A4 and Letter, colour and ink`, async ({ page }) => {
      await build(page, id);
      for (const format of ['A4', 'Letter']) for (const mode of ['colour', 'ink']) {
        const n = pages(await pdfOf(page, format, mode));
        expect(n, `${format} ${mode}`).toBeGreaterThan(0);
        expect(n, `${format} ${mode}`).toBeLessThanOrEqual(ceiling);
      }
    });
  }

  test('B07: a true seven-column month in both week starts, with every payment and its status', async ({ page }) => {
    for (const [weekStart, first] of [['monday', 'Monday'], ['sunday', 'Sunday']]) {
      await build(page, 'b05', { ...SCENARIOS.b05, weekStart });
      await tickPaid(page, 'b05');
      await rebuildPrint(page);
      const grid = page.locator('.print-root table.p-cal');
      await expect(grid.locator('thead th')).toHaveCount(7);
      await expect(grid.locator('thead th').first()).toHaveText(first);
      for (const row of await grid.locator('tbody tr').all()) await expect(row.locator('td')).toHaveCount(7);
      await expect(page.locator('.print-root .p-doc--landscape')).toHaveCount(1);
      for (const text of ['January 2027', 'Rent £30.00 · Paid', 'Water £10.00 · Overdue', 'Phone £20.00', '£60.00 scheduled', '£30.00 paid', '£30.00 outstanding']) await expect(page.locator('.print-root')).toContainText(text);
      await expect(grid.locator('.p-cb--done')).toHaveCount(1);
    }
  });

  test('B07: crowded days continue in a dated list, so every payment prints exactly once', async ({ page }) => {
    await build(page, 'dense');
    await rebuildPrint(page);
    const root = page.locator('.print-root');
    await expect(root.locator('.p-cal')).toContainText('+7 more in the list');
    await expect(root.locator('.p-section')).toContainText('More payments by date');
    const inGrid = await root.locator('.p-cal .p-d-items li').evaluateAll(lis => lis.filter(li => !/more in the list/.test(li.textContent)).length);
    const continued = await root.locator('.p-section tbody tr').count();
    expect(inGrid + continued).toBe((await shownPayments(page)).length);
    await expect(root.locator('.p-section tbody')).toContainText('Gym membership');
  });

  test('agenda format: totals, next due and every payment, with the calendar unticked', async ({ page }) => {
    await build(page, 'householdAgenda');
    await tickPaid(page, 'household');
    await rebuildPrint(page);
    const root = page.locator('.print-root');
    await expect(root.locator('.p-cal')).toHaveCount(0);
    for (const text of ['Bills agenda', '£1,339.39', '£1,092.00 paid', 'Next due:', 'Broadband', 'Due today', 'Overdue', 'Streaming', 'Moved']) {
      if (text === 'Moved') continue; // no clamped date in January
      await expect(root).toContainText(text);
    }
    await expect(root.locator('tbody tr')).toHaveCount((await shownPayments(page)).length);
  });

  test('print choices: nothing selected prints a notice; a stale result never prints old figures', async ({ page }) => {
    await build(page, 'b05');
    await page.uncheck('input[name="print-format"][value="calendar"]');
    await rebuildPrint(page);
    await expect(page.locator('.print-root')).toContainText('Nothing is selected to print.');
    await page.check('input[name="print-format"][value="agenda"]');
    await rebuildPrint(page);
    await expect(page.locator('.print-root')).toContainText('Payments by date');
    await page.fill('#f-bills-0-amount', '31');
    await rebuildPrint(page);
    await expect(page.locator('.print-root')).toContainText('This result is out of date.');
    await expect(page.locator('.print-root')).not.toContainText('£30.00');
  });

  test('B07: a valid empty month prints, in both formats', async ({ page }) => {
    await build(page, 'emptyBoth');
    await rebuildPrint(page);
    const root = page.locator('.print-root');
    await expect(root).toContainText('No payments fall due in February 2027');
    await expect(root).toContainText('None of your bills falls due in February 2027.');
    await expect(root).toContainText('Gym £29.99, due Monday 15 March 2027');
    await expect(root.locator('.p-cal tbody td:not(.p-out)')).toHaveCount(28);
  });
});
