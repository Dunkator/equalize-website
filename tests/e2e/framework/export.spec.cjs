/* Exports (plan §11, §14.2): CSV content and filename, copy and its fallback,
   and every export disabled while the result is stale. */
'use strict';
const fs = require('node:fs');
const { test, expect } = require('@playwright/test');
const { splitState } = require('../helpers/site.cjs');

const fill = { names: ['Alex', '=SUM(A1)'], weights: [2, 1] };

test('CSV: BOM, CRLF rows, typed columns, formula guard, front-matter filename', async ({ page }) => {
  await splitState(page, 'result', fill);
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-action="csv"]')]);
  expect(download.suggestedFilename()).toBe('shared-cost.csv');
  const text = fs.readFileSync(await download.path(), 'utf8');
  expect(text).toBe('\ufeffPerson,Method,Weight,Share,Currency\r\nAlex,Weighted,2,833.67,GBP\r\n\'=SUM(A1),Weighted,1,416.83,GBP\r\n');
  await expect(page.locator('#export-status')).toHaveText('CSV downloaded: shared-cost.csv.');
});

test('copy: the summary reaches the clipboard', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'clipboard permissions are Chromium-only in Playwright; the fallback test covers the others');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await splitState(page, 'result', fill);
  await page.click('[data-action="copy"]');
  await expect(page.locator('#export-status')).toHaveText('Summary copied.');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.replace(/\r\n/g, '\n')).toBe('Shared cost: £1,250.50 (GBP), split by agreed weights\nAlex: £833.67 (weight 2)\n=SUM(A1): £416.83 (weight 1)');
});

test('copy fallback: when the clipboard refuses, the text is shown selected to copy by hand', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('denied')) } });
  });
  await splitState(page, 'result', fill);
  await page.click('[data-action="copy"]');
  const fallback = page.locator('#copy-fallback');
  await expect(fallback).toBeVisible();
  await expect(fallback).toHaveValue(/^Shared cost: £1,250\.50 \(GBP\)/);
  await expect(fallback).toBeFocused();
  await expect(page.locator('#export-status')).toContainText('Copying is not available in this browser.');
});

test('stale result: every export is disabled until recalculated', async ({ page }) => {
  await splitState(page, 'stale', fill);
  for (const action of ['print', 'csv', 'copy']) await expect(page.locator(`[data-action="${action}"]`)).toBeDisabled();
  await page.click('#workspace button[type="submit"]');
  for (const action of ['print', 'csv', 'copy']) await expect(page.locator(`[data-action="${action}"]`)).toBeEnabled();
});
