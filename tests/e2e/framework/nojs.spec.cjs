/* Without JavaScript (plan §8, §14.2): the education content is all there and
   no form control is visible; the noscript notice explains why. */
'use strict';
const { test, expect } = require('@playwright/test');
const { open } = require('../helpers/site.cjs');

test.use({ javaScriptEnabled: false });

test('tool page: H1, method, example and FAQs visible; workspace and result hidden; no visible controls', async ({ page }) => {
  await open(page, '/dev/tools/fixture-split/');
  await expect(page.locator('h1')).toHaveText('Shared cost splitter fixture');
  for (const region of ['method', 'example', 'faqs']) await expect(page.locator(`[data-region="${region}"] h2`)).toBeVisible();
  await expect(page.locator('.notice--noscript')).toBeVisible();
  await expect(page.locator('#workspace')).toBeHidden();
  await expect(page.locator('#result')).toBeHidden();
  const visibleControls = await page.locator('main').locator('input, select, textarea, button').evaluateAll(els => els.filter(el => el.checkVisibility()).length);
  expect(visibleControls).toBe(0);
  // FAQs are native details: they open without script.
  await page.locator('[data-region="faqs"] summary').first().click();
  await expect(page.locator('[data-region="faqs"] details').first()).toHaveAttribute('open', '');
});

test('guide page: contents, key points, body and sources readable without script', async ({ page }) => {
  await open(page, '/dev/guides/fixture-split-guide/');
  for (const sel of ['h1', '[data-region="keypoints"]', '[data-region="body"] h2', '[data-region="sources"]']) await expect(page.locator(sel).first()).toBeVisible();
});
