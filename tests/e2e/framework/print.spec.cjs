/* Print (plan §10, §14.2), Chromium only (page.pdf()): page-count ceilings in
   A4 and Letter, colour and ink modes, and with print-color-adjust: economy
   forced; and, in print emulation, only the print view shows, it carries the
   page address, no promotion prints, and no text is under the 7.5 pt floor
   set by print.css. Firefox and Safari print is a manual check each wave. */
'use strict';
const { test, expect } = require('@playwright/test');
const { splitState, PEOPLE } = require('../helpers/site.cjs');

test.skip(({ browserName }) => browserName !== 'chromium', 'page.pdf() is Chromium-only');

const pages = pdf => (pdf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g) || []).length;

async function pdfOf(page, { format, mode = 'colour', economy = false }) {
  await page.check(`input[name="print-mode"][value="${mode}"]`);
  if (economy) await page.addStyleTag({ content: '*, *::before, *::after { print-color-adjust: economy !important; -webkit-print-color-adjust: economy !important; }' });
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  return page.pdf({ format, preferCSSPageSize: false });
}

for (const [label, fill, ceiling] of [['two people', { weights: [2, 1] }, 1], ['twenty people', { names: PEOPLE(20), weights: Array(20).fill(1) }, 2]]) {
  test(`page-count ceiling, ${label}: ≤ ${ceiling} in A4 and Letter, colour, ink and forced economy`, async ({ page }) => {
    await splitState(page, 'result', fill);
    const counts = {};
    for (const format of ['A4', 'Letter']) {
      for (const mode of ['colour', 'ink']) counts[`${format} ${mode}`] = pages(await pdfOf(page, { format, mode }));
    }
    counts['A4 economy'] = pages(await pdfOf(page, { format: 'A4', economy: true }));
    for (const [k, n] of Object.entries(counts)) {
      expect(n, k).toBeGreaterThan(0);
      expect(n, k).toBeLessThanOrEqual(ceiling);
    }
  });
}

test('print media: only the print view shows, with the page address and no promotion; text ≥ 7.5 pt', async ({ page }) => {
  await splitState(page, 'result');
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await page.emulateMedia({ media: 'print' });
  const shown = await page.evaluate(() => [...document.body.children]
    .filter(el => getComputedStyle(el).display !== 'none' && !['SCRIPT', 'TEMPLATE', 'STYLE'].includes(el.tagName))
    .map(el => el.className || el.tagName));
  expect(shown).toEqual(['print-root']);
  const root = page.locator('.print-root');
  await expect(root.locator('.p-endnote')).toContainText('equalizeapp.com/dev/tools/fixture-split/');
  await expect(root.locator('.p-endnote')).toContainText('Entries were processed in your browser.');
  const text = await root.innerText();
  expect(text).not.toMatch(/App Store|Google Play|Get the app|free trial|subscription|Download Equalize/i);
  const small = await page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll('.print-root *')) {
      const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
      if (!own || !el.checkVisibility()) continue;
      const px = parseFloat(getComputedStyle(el).fontSize);
      if (px < 10 - 0.01) out.push(`${el.className || el.tagName}: ${px}px`);
    }
    return out;
  });
  expect(small).toEqual([]);
});

test('stale result: the print view says so instead of printing old numbers', async ({ page }) => {
  await splitState(page, 'stale');
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.print-root')).toContainText('This result is out of date.');
  await expect(page.locator('.print-root')).not.toContainText('£833.67');
});
