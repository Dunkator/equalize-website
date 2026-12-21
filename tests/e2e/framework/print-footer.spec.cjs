/* CR-18 (Codex's CR-pending-cleaning-schedule-generator-3): the printed page
   address appears once. Engines that print @page margin boxes show it in the
   running footer, so the endnote's fallback copy is hidden; engines without
   them (Firefox, Safari), or a page whose footer rule is missing, keep the
   fallback. The browser-processing statement always prints. */
'use strict';
const { test, expect } = require('@playwright/test');
const { splitState } = require('../helpers/site.cjs');

const ADDRESS = 'equalizeapp.com/dev/tools/fixture-split/';

async function printView(page) {
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await page.emulateMedia({ media: 'print' });
  return page.locator('[data-print-root] .p-endnote');
}

test('the address prints once: hidden in the endnote only where the running footer carries it', async ({ page, browserName }) => {
  await splitState(page, 'result');
  const endnote = await printView(page);
  await expect(endnote).toContainText('Entries were processed in your browser.');
  const fallback = endnote.locator('.p-url-fallback');
  await expect(fallback).toHaveText(ADDRESS);
  if (browserName === 'chromium') {
    await expect(page.locator('html')).toHaveAttribute('data-print-footer', 'margin');
    await expect(fallback).toBeHidden();
    // The running footer still carries the address and the attribution.
    const footer = await page.evaluate(() => document.getElementById('print-page-footer').textContent);
    expect(footer).toContain(ADDRESS);
    expect(footer).toContain('Made with Equalize');
  } else {
    // No margin boxes in this engine: the endnote is the only printed address.
    await expect(page.locator('html')).not.toHaveAttribute('data-print-footer', /.+/);
    await expect(fallback).toBeVisible();
  }
});

test('without a parsed footer rule the fallback address stays visible (every engine)', async ({ page }) => {
  await splitState(page, 'result');
  await page.evaluate(() => { document.getElementById('print-page-footer').textContent = '@page { margin: 13mm }'; });
  const endnote = await printView(page);
  await expect(page.locator('html')).not.toHaveAttribute('data-print-footer', /.+/);
  await expect(endnote.locator('.p-url-fallback')).toBeVisible();
  await expect(endnote).toContainText(ADDRESS);
});
