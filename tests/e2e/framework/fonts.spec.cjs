/* CR-14: pages and printouts render in the production font (Inter, served
   locally from tests/fixtures/fonts/inter/), so print page counts in every
   tool spec reflect what visitors print. */
'use strict';
const { test, expect } = require('@playwright/test');
const { splitState } = require('../helpers/site.cjs');

test('screen and print use the production Inter, loaded from the local fixture', async ({ page }) => {
  const fontRequests = [];
  page.on('requestfinished', r => { if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) fontRequests.push(r.url()); });
  await splitState(page, 'result');
  expect(await page.evaluate(() => document.fonts.check('16px Inter'))).toBe(true);
  expect(await page.evaluate(() => [...document.fonts].some(f => f.family.replace(/"/g, '') === 'Inter' && f.status === 'loaded'))).toBe(true);
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  const family = await page.locator('[data-print-root]').evaluate(el => getComputedStyle(el).fontFamily);
  expect(family).toMatch(/^"?Inter"?/);
  await page.emulateMedia({ media: null });
  expect(fontRequests.some(u => u.includes('/equalize-test/inter-latin.woff2'))).toBe(true);
});
