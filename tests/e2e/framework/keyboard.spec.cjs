/* Keyboard-only flows on the fixture tool (plan §8, §14.2): rows, the error
   summary, result focus, and the confirm dialog. Controls are reached with
   focus() and operated with keys; Tab order is checked where the browser tabs
   to buttons by default (Safari needs Full Keyboard Access for that). */
'use strict';
const { test, expect } = require('@playwright/test');
const { openSplit } = require('../helpers/site.cjs');

test('empty submit with Enter → error summary focused → its link moves focus to the field', async ({ page }) => {
  await openSplit(page);
  await page.focus('#f-total');
  await page.keyboard.press('Enter');
  await expect(page.locator('#error-summary')).toBeFocused();
  const first = page.locator('#error-summary a').first();
  await expect(first).toHaveText('Enter the total cost.');
  await first.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#f-total')).toBeFocused();
  await expect(page.locator('#f-total')).toHaveAttribute('aria-invalid', 'true');
});

test('add and remove rows by keyboard: focus lands on the new row, then on a neighbour', async ({ page }) => {
  await openSplit(page);
  await page.locator('[data-row-add]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#f-members-2-name')).toBeFocused();
  await page.keyboard.type('Priya');
  const remove = page.locator('[data-row]').nth(2).locator('[data-row-remove]');
  await expect(remove).toHaveAttribute('aria-label', 'Remove Priya');
  await remove.focus();
  await page.keyboard.press('Space');
  await expect(page.locator('[data-row]')).toHaveCount(2);
  await expect(page.locator('#f-members-1-name')).toBeFocused();
  await expect(page.locator('#announcer')).toHaveText('Priya removed.');
});

test('a complete calculation by keyboard → result heading focused; Start over dialog traps focus, Escape returns it', async ({ page }) => {
  await openSplit(page);
  await page.focus('#f-total');
  await page.keyboard.type('90');
  await page.focus('#f-members-0-name');
  await page.keyboard.type('Alex');
  await page.focus('#f-members-1-name');
  await page.keyboard.type('Sam');
  await page.keyboard.press('Enter');
  await expect(page.locator('#result-title')).toBeFocused();
  await expect(page.locator('#result-status')).toContainText('£90.00 split equally between 2 people.');

  const reset = page.locator('[data-action="reset"]');
  await reset.focus();
  await page.keyboard.press('Enter');
  const dialog = page.locator('#confirm-dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('[data-confirm="no"]')).toBeFocused();
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Tab');
    // Modal: nothing outside the dialog can take focus.
    expect(await page.evaluate(() => !document.activeElement || document.activeElement === document.body || !!document.activeElement.closest('#confirm-dialog'))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(reset).toBeFocused();
  await expect(page.locator('#f-total')).toHaveValue('90');
});

test('Tab order follows the visual order through the form', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Safari tabs to buttons only with Full Keyboard Access');
  await openSplit(page);
  await page.focus('#f-total');
  const order = [];
  for (let i = 0; i < 7; i++) {
    order.push(await page.evaluate(() => {
      const el = document.activeElement;
      if (el.type === 'submit') return 'submit';
      if (el.matches('[data-row-add]')) return 'add';
      return el.id || (el.name ? `${el.name}:${el.value}` : el.tagName);
    }));
    await page.keyboard.press('Tab');
  }
  // Radios are one tab stop; the remove buttons are hidden at the two-row minimum.
  expect(order).toEqual(['f-total', 'f-currency', 'method:equal', 'f-members-0-name', 'f-members-1-name', 'add', 'submit']);
});
