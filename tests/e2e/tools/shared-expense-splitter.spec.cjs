/* Shared expense splitter (W06-P01 C3; acceptance matrix §D, settlement S1–S8).
   Drives the real page in the dev + Preview build: S1–S8, F1–F15 where they
   are tool-specific (the framework suites cover the rest for every tool),
   R1–R4 review items (editable default names, aligned fields, named errors,
   leftover pennies explained), axe, reflow, keyboard, print and the two CSV
   exports. Scenarios are shared with scripts/review-evidence.cjs. */
'use strict';
const fs = require('node:fs');
const { test, expect } = require('@playwright/test');
const { DEV, open } = require('../helpers/site.cjs');
const { axeViolations } = require('../helpers/axe.cjs');
const { URL, SCENARIOS, fill, setShared, confirmIfAsked, row, shownTransfers, shownBalances, shownPaid, shownShares } = require('./shared-expense-splitter.scenarios.cjs');

const submit = page => page.click('#workspace button[type="submit"]');
const openTool = async page => { await open(page, URL); await expect(page.locator('#workspace')).toBeVisible(); };
async function calculate(page, scenario) {
  await openTool(page);
  await fill(page, scenario);
  await submit(page);
  await expect(page.locator('#result')).toBeVisible();
}
const errorList = page => page.locator('#error-summary li').allInnerTexts();
const EXPORTS = ['print', 'csv', 'csv-transfers', 'copy'];

async function download(page, action) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.click(`[data-action="${action}"]`)]);
  return { name: file.suggestedFilename(), text: fs.readFileSync(await file.path(), 'utf8') };
}
/** CSV text → rows of cells (the exports never need quoting for these fixtures, but quoted cells are handled). */
function parseCsv(text) {
  return text.replace(/^\ufeff/, '').trim().split('\r\n').map(line => [...line.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map(m => m[1].replace(/^"|"$/g, '').replace(/""/g, '"')).slice(0, -1));
}
/** A CSV decimal as integer minor units (BigInt), for exact checks in the test only. */
const minor = (value, places) => {
  const [whole, fraction = ''] = value.replace(/^-/, '').split('.');
  const n = BigInt(whole + fraction.padEnd(places, '0'));
  return value.startsWith('-') ? -n : n;
};

test.describe('fixtures through the page (S1–S5, F2, F3)', () => {
  for (const id of ['s1', 's2', 's3', 's4', 's5', 'jpy', 'kwd', 'joint', 'trip']) {
    test(`${id.toUpperCase()}: ${SCENARIOS[id].expect.transfers.join('; ') || 'already balanced'}`, async ({ page }) => {
      const { expect: want } = SCENARIOS[id];
      await calculate(page, id);
      expect(await shownTransfers(page)).toEqual(want.transfers);
      expect(await shownBalances(page)).toEqual(want.balances);
      if (want.shares) expect(await shownShares(page)).toEqual(want.shares);
      if (want.paid) expect(await shownPaid(page)).toEqual(want.paid);
      await expect(page.locator('#transfers-title')).toHaveText(want.transfers.length ? `${want.transfers.length} payment${want.transfers.length === 1 ? ' settles' : 's settle'} everything` : 'Already balanced');
    });
  }

  test('S4 and S5: "Already balanced" is said in words, with no payments', async ({ page }) => {
    await calculate(page, 's5');
    await expect(page.locator('#result-transfers li')).toHaveText(['Already balanced: nobody needs to pay anyone.']);
    await expect(page.locator('#result-status')).toContainText('Already balanced');
    await expect(page.locator('#result-method')).toContainText('nothing to settle');
  });

  test('S2: the payer can be outside the people sharing the expense', async ({ page }) => {
    await calculate(page, 's2');
    const ledger = await page.locator('#result-expenses tbody tr').first().locator('th, td').allTextContents();
    expect(ledger.map(t => t.trim())).toEqual(['Tickets', 'Alex', 'Sam and Jo', 'Sam £15.00, Jo £15.00', '£30.00']);
  });

  test('S3 and R4: each expense rounds separately, and the leftover penny is named', async ({ page }) => {
    await calculate(page, 's3');
    await expect(page.locator('#result-expenses tbody tr').first()).toContainText('Alex £3.34, Sam £3.33, Jo £3.33');
    await expect(page.locator('#result-method')).toContainText('Taxi didn\'t divide exactly, so Alex has £0.01 more in their share');
    await expect(page.locator('#result-method')).toContainText('one expense at a time');
    // The joint payment: two portions, two roundings (C3.3).
    await calculate(page, 'joint');
    await expect(page.locator('#result-method')).toContainText('Meal (Alex’s part) (Alex); Meal (Sam’s part) (Alex and Sam)');
  });

  test('S1: shares, totals and the ledger reconcile to the penny', async ({ page }) => {
    await calculate(page, 's1');
    await expect(page.locator('#result-balances tfoot')).toContainText('£120.00');
    await expect(page.locator('#result-tiles .tile--total .tile__value')).toHaveText('£120.00');
    await expect(page.locator('#result-expenses tfoot')).toContainText('Total of 2 expenses');
    expect(await page.locator('#result-tiles .tile--person .tile__label').allInnerTexts()).toEqual(['Alex', 'Sam', 'Jo']);
  });
});

test.describe('S6 and named errors (review item R3)', () => {
  const ABC = ['Alex', 'Sam', 'Jo'];
  const cases = {
    'nobody sharing': [{ people: ABC, expenses: [{ label: 'Pizza', amount: '18', payer: 'Sam', shared: [] }] }, ['Choose at least one person who shared Pizza.']],
    'missing payer': [{ people: ABC, expenses: [{ label: 'Taxi', amount: '12' }] }, ['Choose who paid for Taxi.']],
    'negative expense': [{ people: ABC, expenses: [{ label: 'Refund', amount: '-5', payer: 'Jo' }] }, ['Enter the amount for Refund without a minus sign. Refunds and repayments can’t be entered: add only what still needs sharing.']],
    'zero expense': [{ people: ABC, expenses: [{ label: 'Bus', amount: '0', payer: 'Jo' }] }, ['Enter an amount above zero for Bus.']],
    'missing amount': [{ people: ABC, expenses: [{ label: 'Bus', amount: '', payer: 'Jo' }] }, ['Enter the amount paid for Bus.']],
    'duplicate names': [{ people: ['Alex', 'alex'], expenses: [{ label: 'Bus', amount: '4', payer: 'Alex' }] }, [/alex is listed more than once/i]],
    'no expenses': [{ people: ABC, expenses: [] }, ['Add at least one expense to work out who owes whom.']]
  };
  for (const [label, [scenario, expected]] of Object.entries(cases)) {
    test(`${label}: no result, entries kept, and the message names what to fix`, async ({ page }) => {
      await openTool(page);
      await fill(page, scenario);
      await submit(page);
      await expect(page.locator('#error-summary')).toBeVisible();
      await expect(page.locator('#result')).toBeHidden();
      const errors = await errorList(page);
      expected.forEach((want, i) => (want instanceof RegExp ? expect(errors[i]).toMatch(want) : expect(errors[i]).toBe(want)));
      expect(errors).toHaveLength(expected.length);
      // The row is retained, as typed.
      await expect(page.locator('[data-rows="expenses"] [data-row]')).toHaveCount(scenario.expenses.length);
      for (const [i, e] of scenario.expenses.entries()) await expect(page.locator(`#f-expenses-${i}-amount`)).toHaveValue(e.amount);
      // The summary link moves focus into the field, which shows the same message.
      await page.locator('#error-summary a').first().click();
      const id = await page.evaluate(() => document.activeElement.id || document.activeElement.closest('[id]').id);
      await expect(page.locator('.ferr').filter({ hasText: errors[0].replace(/\.$/, '') }).first()).toBeVisible();
      expect(id).toBeTruthy();
    });
  }

  test('several problems surface together, each on its own expense', async ({ page }) => {
    await openTool(page);
    await fill(page, { people: ABC, expenses: [{ label: 'Taxi', amount: '12' }, { label: 'Pizza', amount: '18', payer: 'Sam', shared: [] }, { label: 'Refund', amount: '-5', payer: 'Jo' }] });
    await submit(page);
    await expect(page.locator('#f-expenses-0-payerId-error')).toContainText('Choose who paid for Taxi.');
    await expect(page.locator('#f-expenses-1-participantIds-error')).toContainText('Choose at least one person who shared Pizza.');
    await expect(page.locator('#f-expenses-2-amount-error')).toContainText('Refund');
    // The participant error opened its disclosure, so the message and the boxes are visible.
    await expect(row(page, 'expenses', 1).locator('details.more')).toHaveAttribute('open', '');
    await page.click('#error-summary a[href="#f-expenses-1-participantIds"]');
    await expect(row(page, 'expenses', 1).locator('[data-shared-list] input').first()).toBeFocused();
  });
});

test.describe('S7: removing someone others depend on', () => {
  test('asks first, says what will change, and never reassigns silently', async ({ page }) => {
    await openTool(page);
    await fill(page, 's1');
    const removeAlex = row(page, 'members', 0).locator('[data-row-remove]');
    await expect(removeAlex).toHaveAccessibleName('Remove Alex');
    await removeAlex.click();
    const dialog = page.locator('#confirm-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('#confirm-title')).toHaveText('Remove Alex?');
    await expect(dialog).toContainText('Alex paid for Cottage. If you remove Alex, choose who paid for it again.');
    await expect(dialog).toContainText('Alex shares 2 expenses, which will then be split between the others who share them.');
    // Cancel keeps everything.
    await dialog.locator('[data-confirm="no"]').click();
    await expect(page.locator('[data-rows="members"] [data-row]')).toHaveCount(3);
    await expect(page.locator('#f-expenses-0-payerId option:checked')).toHaveText('Alex');
    // Confirm: the payer becomes a choice to make again; nobody else is picked.
    await removeAlex.click();
    await dialog.locator('[data-confirm="yes"]').click();
    await expect(page.locator('[data-rows="members"] [data-row]')).toHaveCount(2);
    await expect(page.locator('#f-expenses-0-payerId')).toHaveValue('');
    await expect(page.locator('#f-expenses-1-payerId option:checked')).toHaveText('Jo');
    await expect(row(page, 'expenses', 1).locator('[data-shared-summary]')).toHaveText('Sam');
    await submit(page);
    expect(await errorList(page)).toEqual(['Choose who paid for Cottage.']);
  });

  test('the only person sharing an expense is named, and that expense then needs a choice', async ({ page }) => {
    await openTool(page);
    await fill(page, { people: ['Alex', 'Sam', 'Jo'], expenses: [{ label: 'Lunch', amount: '10', payer: 'Alex', shared: ['Alex'] }] });
    await row(page, 'members', 0).locator('[data-row-remove]').click();
    await expect(page.locator('#confirm-dialog')).toContainText('Alex is the only person sharing Lunch: choose who shares it instead.');
    await confirmIfAsked(page);
    await submit(page);
    expect(await errorList(page)).toEqual(['Choose who paid for Lunch.', 'Choose at least one person who shared Lunch.']);
  });

  test('someone nobody depends on is removed without a question', async ({ page }) => {
    await openTool(page);
    await page.click('[data-rows="members"] [data-row-add]');
    await row(page, 'members', 2).locator('[data-row-remove]').click();
    await expect(page.locator('#confirm-dialog')).toBeHidden();
    await expect(page.locator('[data-rows="members"] [data-row]')).toHaveCount(2);
  });
});

test.describe('S8: applying the payments clears every balance exactly', () => {
  for (const id of ['s1', 's3', 'trip', 'long']) {
    test(`${id}: from the two CSV files the page exports, deterministic`, async ({ page }) => {
      test.setTimeout(90_000);
      await calculate(page, id);
      const balancesFile = await download(page, 'csv');
      const transfersFile = await download(page, 'csv-transfers');
      const [head, ...balances] = parseCsv(balancesFile.text);
      expect(head).toEqual(['Person', 'Paid', 'Fair share', 'Balance', 'Position', 'Currency']);
      const open = new Map(balances.map(([person, , , balance]) => [person, minor(balance, 2)]));
      expect([...open.values()].reduce((a, b) => a + b, 0n)).toBe(0n);
      const [, ...transfers] = parseCsv(transfersFile.text);
      transfers.forEach(([order, from, to, amount], i) => {
        expect(Number(order)).toBe(i + 1);
        const value = minor(amount, 2);
        expect(value > 0n, `payment ${order} is positive`).toBe(true);
        open.set(from, open.get(from) + value);
        open.set(to, open.get(to) - value);
      });
      expect([...open.entries()].filter(([, v]) => v !== 0n)).toEqual([]);
      // The same entries give the same payments, in the same order.
      await submit(page);
      await expect(page.locator('#result')).toBeVisible();
      expect((await download(page, 'csv-transfers')).text).toBe(transfersFile.text);
      expect((await download(page, 'csv')).text).toBe(balancesFile.text);
    });
  }
});

test('F4: money parsing is strict for the currency', async ({ page }) => {
  await openTool(page);
  await fill(page, { people: ['Alex', 'Sam'], expenses: [{ label: 'Sofa', amount: '1,234.50', payer: 'Alex' }] });
  await submit(page);
  await expect(page.locator('#result-tiles .tile--total .tile__value')).toHaveText('£1,234.50');
  for (const bad of ['1.234,50', '1e3', '12.345']) {
    await page.fill('#f-expenses-0-amount', bad);
    await submit(page);
    await expect(page.locator('#error-summary'), bad).toBeVisible();
    await expect(page.locator('#f-expenses-0-amount')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#f-expenses-0-amount-error')).toContainText('Sofa');
  }
});

test('F5: an edit makes the result stale and blocks every export until recalculated', async ({ page }) => {
  await calculate(page, 's1');
  for (const action of EXPORTS) await expect(page.locator(`[data-action="${action}"]`)).toBeEnabled();
  await page.fill('#f-expenses-0-amount', '91');
  await expect(page.locator('#result-stale')).toBeVisible();
  for (const action of EXPORTS) await expect(page.locator(`[data-action="${action}"]`)).toBeDisabled();
  await submit(page);
  for (const action of EXPORTS) await expect(page.locator(`[data-action="${action}"]`)).toBeEnabled();
  // Changing who shares an expense is an edit too.
  await setShared(page, 0, ['Alex', 'Sam']);
  await expect(page.locator('#result-stale')).toBeVisible();
  await expect(page.locator('[data-action="csv-transfers"]')).toBeDisabled();
  // So is choosing another payer.
  await submit(page);
  await page.selectOption('#f-expenses-1-payerId', { label: 'Sam' });
  await expect(page.locator('#result-stale')).toBeVisible();
});

test('F6: renaming people keeps identities, payer choices and shares', async ({ page }) => {
  await calculate(page, 's3');
  await page.fill('#f-members-0-name', 'Zed');
  await expect(page.locator('#f-expenses-0-payerId option:checked')).toHaveText('Zed');
  await submit(page);
  expect(await page.locator('#result-tiles .tile--person .tile__label').allInnerTexts()).toEqual(['Zed', 'Sam', 'Jo']);
  expect(await shownTransfers(page)).toEqual(['Sam pays Zed £3.33', 'Jo pays Zed £3.33']);
  await expect(page.locator('#result-expenses tbody tr').first()).toContainText('Zed £3.34, Sam £3.33, Jo £3.33');
});

test('F7: HTML-like and formula-like text shows literally and both CSVs are guarded', async ({ page }) => {
  let dialogs = 0;
  page.on('dialog', d => { dialogs++; d.dismiss(); });
  await calculate(page, { people: ['<img src=x onerror=alert(1)>', '=SUM(A1)'], expenses: [{ label: '@cmd', amount: '10', payer: '=SUM(A1)' }] });
  await expect(page.locator('#result-tiles .tile__label').first()).toHaveText('<img src=x onerror=alert(1)>');
  await expect(page.locator('#result-expenses tbody th').first()).toHaveText('@cmd');
  expect(await page.locator('#result-transfers img, #result-tiles img, #result-balances img, #result-expenses img').count()).toBe(0);
  expect((await download(page, 'csv')).text).toContain('\r\n\'=SUM(A1),10.00,5.00,5.00,Receives,GBP\r\n');
  expect((await download(page, 'csv-transfers')).text).toBe('\ufeffPayment,From,To,Amount,Currency\r\n1,<img src=x onerror=alert(1)>,\'=SUM(A1),5.00,GBP\r\n');
  expect(dialogs).toBe(0);
});

test('CSV: two typed files, the agreed columns and neutral filenames', async ({ page }) => {
  await calculate(page, 's1');
  const balances = await download(page, 'csv');
  expect(balances.name).toBe('expense-balances.csv');
  expect(balances.text).toBe('\ufeffPerson,Paid,Fair share,Balance,Position,Currency\r\n'
    + 'Alex,90.00,45.00,45.00,Receives,GBP\r\n'
    + 'Sam,0.00,45.00,-45.00,Pays,GBP\r\n'
    + 'Jo,30.00,30.00,0.00,Settled,GBP\r\n');
  const transfers = await download(page, 'csv-transfers');
  expect(transfers.name).toBe('expense-payments.csv');
  expect(transfers.text).toBe('\ufeffPayment,From,To,Amount,Currency\r\n1,Sam,Alex,45.00,GBP\r\n');
  await expect(page.locator('[data-action="csv"]')).toHaveText('Download balances CSV');
  await expect(page.locator('[data-action="csv-transfers"]')).toHaveText('Download payments CSV');
});

test('CSV: JPY and KWD keep their precision; an already balanced ledger has no payment rows', async ({ page }) => {
  await calculate(page, 'kwd');
  expect((await download(page, 'csv')).text).toContain('Alex,1.000,0.334,0.666,Receives,KWD\r\n');
  await calculate(page, 'jpy');
  expect((await download(page, 'csv-transfers')).text).toContain('1,Sam,Alex,333,JPY\r\n');
  await calculate(page, 's4');
  expect((await download(page, 'csv-transfers')).text).toBe('\ufeffPayment,From,To,Amount,Currency\r\n');
});

test('copy: the settlement text, in words', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'clipboard read is Chromium-only in Playwright');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await calculate(page, 's2');
  await page.click('[data-action="copy"]');
  const copied = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');
  expect(copied).toBe('Settling up: £30.00 across 1 expense (GBP)\n2 payments settle everything:\nSam pays Alex £15.00\nJo pays Alex £15.00\n'
    + 'Where everyone stands, before any payments:\nAlex: receives £30.00 (paid £30.00, fair share £0.00)\nSam: pays £15.00 (paid £0.00, fair share £15.00)\nJo: pays £15.00 (paid £0.00, fair share £15.00)\n'
    + 'A record only: no payments are sent or requested.');
  await calculate(page, 's4');
  await page.click('[data-action="copy"]');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Already balanced: nobody needs to pay anyone.');
});

test('F8: calculating and exporting sends nothing and stores no entries', async ({ page }) => {
  await openTool(page);
  const requests = [];
  page.on('request', r => requests.push(r.url()));
  await fill(page, 'trip');
  await submit(page);
  await expect(page.locator('#result')).toBeVisible();
  await download(page, 'csv');
  await download(page, 'csv-transfers');
  expect(requests.filter(u => !u.startsWith(DEV) && !u.startsWith('blob:'))).toEqual([]);
  expect(requests.filter(u => u.startsWith(DEV) && !/\.(?:js|mjs|css|svg|png|ico|woff2?)(?:\?|$)/.test(u))).toEqual([]);
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }) + document.cookie);
  for (const text of ['Priya', 'Cottage', '480']) expect(stored).not.toContain(text);
  expect(page.url()).toBe(DEV + URL);
});

test('F15: limits are errors, never silent truncation or a partial result', async ({ page }) => {
  test.setTimeout(60_000);
  await openTool(page);
  await fill(page, { people: ['Alex', 'Sam'], expenses: [{ label: 'Boat', amount: '1000000000', payer: 'Alex' }] });
  await submit(page);
  await expect(page.locator('#error-summary')).toBeVisible();
  await expect(page.locator('#f-expenses-0-amount-error')).toContainText('The amount for Boat: enter an amount no larger than 999,999,999.');
  await expect(page.locator('#result')).toBeHidden();
  // 200 expenses first, then 20 people, so adding people re-syncs every expense row at full size.
  const addExpense = page.locator('[data-rows="expenses"] [data-row-add]');
  await page.evaluate(() => { const b = document.querySelector('[data-rows="expenses"] [data-row-add]'); for (let i = 0; i < 205; i++) b.click(); });
  await expect(page.locator('[data-rows="expenses"] [data-row]')).toHaveCount(200);
  await expect(addExpense).toBeDisabled();
  await expect(page.locator('[data-rows="expenses"] [data-row-limit]')).toHaveText('You can add up to 200.');
  const addPerson = page.locator('[data-rows="members"] [data-row-add]');
  await page.evaluate(() => { const b = document.querySelector('[data-rows="members"] [data-row-add]'); for (let i = 0; i < 25; i++) b.click(); });
  await expect(page.locator('[data-rows="members"] [data-row]')).toHaveCount(20);
  await expect(addPerson).toBeDisabled();
  await expect(page.locator('[data-rows="members"] [data-row-limit]')).toBeVisible();
  // Each expense lists all 20 people, shared by everyone by default.
  await expect(row(page, 'expenses', 199).locator('[data-shared-list] input:checked')).toHaveCount(20);
});

test.describe('form behaviour', () => {
  test('review item R1: default names are editable, selected on focus, and never repeat', async ({ page }) => {
    await openTool(page);
    await expect(page.locator('#f-members-0-name')).toHaveValue('Person 1');
    await expect(page.locator('[data-rows="expenses"] [data-row]')).toHaveCount(0);
    await page.click('#f-members-0-name');
    expect(await page.evaluate(() => { const el = document.activeElement; return el.value.slice(el.selectionStart, el.selectionEnd); })).toBe('Person 1');
    // Untouched defaults are not work to lose: Start over asks nothing.
    await page.click('[data-action="reset"]');
    await expect(page.locator('#confirm-dialog')).toBeHidden();
    await page.click('[data-rows="expenses"] [data-row-add]');
    await expect(page.locator('#f-expenses-0-label')).toHaveValue('Expense 1');
    await expect(page.locator('#f-expenses-0-label')).toBeFocused();
    await page.fill('#f-expenses-0-label', 'Expense 2');
    await page.click('[data-rows="expenses"] [data-row-add]');
    await expect(page.locator('#f-expenses-1-label')).toHaveValue('Expense 3');
    // Any expense is work: Start over now asks first.
    await page.click('[data-action="reset"]');
    await expect(page.locator('#confirm-dialog')).toBeVisible();
    await confirmIfAsked(page);
    await expect(page.locator('[data-rows="expenses"] [data-row]')).toHaveCount(0);
  });

  test('review item R2: an expense\'s fields keep their controls in line when one shows an error', async ({ page }) => {
    await openTool(page);
    await fill(page, { people: ['Alex', 'Sam'], expenses: [{ label: 'Taxi', amount: '' }] });
    await submit(page);
    const top = id => page.locator(`#${id}`).evaluate(el => Math.round(el.getBoundingClientRect().top));
    expect(await top('f-expenses-0-amount')).toBe(await top('f-expenses-0-label'));
    expect(await top('f-expenses-0-payerId')).toBe(await top('f-expenses-0-label'));
  });

  test('a new expense is shared by everyone; someone added later joins only the expenses shared by everyone', async ({ page }) => {
    await openTool(page);
    await fill(page, { people: ['Alex', 'Sam'], expenses: [{ label: 'Food', amount: '10', payer: 'Alex' }, { label: 'Taxi', amount: '6', payer: 'Sam', shared: ['Sam'] }] });
    await expect(row(page, 'expenses', 0).locator('[data-shared-summary]')).toHaveText('everyone');
    await expect(row(page, 'expenses', 1).locator('[data-shared-summary]')).toHaveText('Sam');
    await page.click('[data-rows="members"] [data-row-add]');
    await page.fill('#f-members-2-name', 'Jo');
    await expect(row(page, 'expenses', 0).locator('[data-shared-summary]')).toHaveText('everyone');
    await expect(row(page, 'expenses', 1).locator('[data-shared-summary]')).toHaveText('Sam');
    await expect(page.locator('#f-expenses-1-payerId option')).toHaveText(['Choose who paid', 'Alex', 'Sam', 'Jo']);
    await submit(page);
    await expect(page.locator('#result-expenses tbody tr').first()).toContainText('Alex £3.34, Sam £3.33, Jo £3.33');
  });

  test('changing currency asks first and clears only the amounts', async ({ page }) => {
    await openTool(page);
    await fill(page, 's1');
    await page.selectOption('#f-currency', 'EUR');
    await expect(page.locator('#confirm-dialog')).toBeVisible();
    await confirmIfAsked(page);
    await expect(page.locator('#f-expenses-0-amount')).toHaveValue('');
    await expect(page.locator('#f-expenses-0-label')).toHaveValue('Cottage');
    await expect(page.locator('#f-expenses-0-payerId option:checked')).toHaveText('Alex');
    await expect(page.locator('#f-members-0-name')).toHaveValue('Alex');
    await expect(row(page, 'expenses', 0).locator('[data-currency-unit]')).toHaveText('€');
  });

  test.describe('an en-US visitor', () => {
    test.use({ locale: 'en-US' });
    test('USD by default, on expenses added later, and after Start over', async ({ page }) => {
      await openTool(page);
      await expect(page.locator('#f-currency')).toHaveValue('USD');
      await page.click('[data-rows="expenses"] [data-row-add]');
      await expect(row(page, 'expenses', 0).locator('[data-currency-unit]')).toHaveText('US$');
      await page.click('[data-action="reset"]');
      await confirmIfAsked(page);
      await expect(page.locator('#f-currency')).toHaveValue('USD');
    });
  });
});

test.describe('accessibility and layout', () => {
  for (const width of [320, 1280]) {
    test(`axe: empty, error and result states at ${width} px`, async ({ page }) => {
      test.setTimeout(60_000);
      await page.setViewportSize({ width, height: 900 });
      await openTool(page);
      expect(await axeViolations(page), 'empty').toEqual([]);
      await fill(page, { people: ['Alex', 'Sam'], expenses: [{ label: 'Taxi', amount: '' }, { label: 'Pizza', amount: '5', payer: 'Sam', shared: [] }] });
      await submit(page);
      await expect(page.locator('#error-summary')).toBeVisible();
      expect(await axeViolations(page), 'error').toEqual([]);
      await fill(page, 'trip');
      await submit(page);
      await expect(page.locator('#result')).toBeVisible();
      await page.locator('#result-breakdown details.how summary').click();
      expect(await axeViolations(page), 'result').toEqual([]);
    });

    test(`reflow: no horizontal scrolling at ${width} px with the ledger open`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await calculate(page, { ...SCENARIOS.trip, people: ['Alexandra Montgomery-Hughes', 'Tom', 'Ana', 'Kwame'], expenses: SCENARIOS.trip.expenses.map(e => ({ ...e, payer: e.payer === 'Priya' ? 'Alexandra Montgomery-Hughes' : e.payer, shared: e.shared && e.shared.map(n => (n === 'Priya' ? 'Alexandra Montgomery-Hughes' : n)) })) });
      await page.locator('#result-breakdown details.how summary').click();
      await row(page, 'expenses', 5).locator('details.more summary').click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }

  test('guide page: axe clean, links to the tool', async ({ page }) => {
    await open(page, '/guides/how-to-split-shared-expenses/');
    expect(await axeViolations(page)).toEqual([]);
    await expect(page.locator(`main a[href="${URL}"]`).first()).toBeVisible();
    await expect(page.locator('h1')).toHaveText('How to split shared expenses and settle up');
  });

  test('keyboard: a whole settlement without a mouse, with focus where expected', async ({ page }) => {
    await openTool(page);
    await page.focus('#f-members-0-name');
    await page.keyboard.type('Alex');
    await page.keyboard.press('Tab');
    await expect(page.locator('#f-members-1-name')).toBeFocused();
    await page.keyboard.type('Sam');
    await page.focus('[data-rows="expenses"] [data-row-add]');
    await page.keyboard.press('Enter');
    await expect(page.locator('#f-expenses-0-label')).toBeFocused();
    await page.keyboard.type('Taxi');
    await page.keyboard.press('Tab');
    await expect(page.locator('#f-expenses-0-amount')).toBeFocused();
    await page.keyboard.type('12');
    await page.keyboard.press('Tab');
    await expect(page.locator('#f-expenses-0-payerId')).toBeFocused();
    await page.selectOption('#f-expenses-0-payerId', { label: 'Sam' }); // a native select: arrow keys differ by engine
    await page.keyboard.press('Tab');
    await expect(row(page, 'expenses', 0).locator('details.more summary')).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(row(page, 'expenses', 0).locator('[data-shared-list] input').first()).toBeFocused();
    await page.keyboard.press('Space');
    await expect(row(page, 'expenses', 0).locator('[data-shared-summary]')).toHaveText('Sam');
    await page.focus('#workspace button[type="submit"]');
    await page.keyboard.press('Enter');
    await expect(page.locator('#result')).toBeVisible();
    await expect(page.locator('#result-title')).toBeFocused();
    await expect(page.locator('#result-transfers li')).toHaveText(['Already balanced: nobody needs to pay anyone.']);
  });
});

test.describe('without JavaScript (F13)', () => {
  test.use({ javaScriptEnabled: false });
  test('method, worked examples and FAQs are there; the form is hidden and explained', async ({ page }) => {
    await open(page, URL);
    await expect(page.locator('h1')).toHaveText('Split expenses calculator');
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
  const beforePrint = page => page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));

  for (const [id, ceiling, options] of [['trip', 1, []], ['s4', 1, []], ['trip', 1, ['shares']], ['long', 3, []], ['long', 1, ['-ledger']]]) {
    test(`F11 page ceiling, ${id}${options.length ? ` (${options.join(', ')})` : ''}: ≤ ${ceiling} in A4 and Letter, colour and ink`, async ({ page }) => {
      test.setTimeout(90_000);
      await calculate(page, id);
      for (const option of options) await page.locator(`input[name="print-option"][value="${option.replace(/^-/, '')}"]`).setChecked(!option.startsWith('-'));
      for (const format of ['A4', 'Letter']) for (const mode of ['colour', 'ink']) {
        const n = pages(await pdfOf(page, format, mode));
        expect(n, `${format} ${mode}`).toBeGreaterThan(0);
        expect(n, `${format} ${mode}`).toBeLessThanOrEqual(ceiling);
      }
    });
  }

  test('print view: payments with Paid boxes, balances, the ledger and the record-only line', async ({ page }) => {
    await calculate(page, 'trip');
    await beforePrint(page);
    const root = page.locator('.print-root');
    await expect(root.locator('.p-title')).toHaveText('Settling up');
    await expect(root.locator('.p-sec').first()).toContainText('3 payments settle everything');
    expect((await root.locator('.p-pay').allTextContents()).map(t => t.replace(/\s+/g, ''))).toEqual([
      'KKwamepaysPPriya£190.23Paid', 'AAnapaysPPriya£68.83Paid', 'AAnapaysTTom£58.06Paid']);
    await expect(root.locator('.p-bal')).toHaveCount(4);
    await expect(root.locator('.p-bal').first()).toContainText('Receives£259.06');
    await expect(root.locator('table.p-t tbody tr')).toHaveCount(8);
    await expect(root.locator('table.p-t tfoot')).toContainText('£1,136.75');
    await expect(root).toContainText('A record only. Equalize’s free tools don’t send, request or track payments.');
    await expect(root).not.toContainText('Each share');
    // The detailed ledger is an option.
    await page.check('input[name="print-option"][value="shares"]');
    await beforePrint(page);
    await expect(root.locator('table.p-t thead')).toContainText('Each share');
    await expect(root.locator('table.p-t tbody tr').nth(5)).toContainText('Priya £20.00, Tom £20.00, Ana £20.00');
  });

  test('long ledgers go to an appendix; summary only says what it leaves out', async ({ page }) => {
    test.setTimeout(90_000);
    await calculate(page, 'long');
    await beforePrint(page);
    const root = page.locator('.print-root');
    await expect(root).toContainText('Expense appendix. All 46 expenses behind these figures (£2,407.65 in total) are listed in the appendix');
    await expect(root.locator('.p-break')).toContainText('Appendix: every expense');
    await expect(root.locator('table.p-t tbody tr')).toHaveCount(46);
    await page.uncheck('input[name="print-option"][value="ledger"]');
    await beforePrint(page);
    await expect(root).toContainText('Summary only. The 46 expenses behind these figures (£2,407.65 in total) are not printed.');
    await expect(root.locator('table.p-t')).toHaveCount(0);
  });

  test('a stale result never prints old figures', async ({ page }) => {
    await calculate(page, 's1');
    await page.fill('#f-expenses-0-amount', '95');
    await beforePrint(page);
    await expect(page.locator('.print-root')).toContainText('This result is out of date.');
    await expect(page.locator('.print-root')).not.toContainText('£45.00');
  });
});
