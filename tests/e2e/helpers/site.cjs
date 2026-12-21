/* Shared e2e helpers for the framework suites (plan §14.2). The dev + Preview
   build (_site-dev/) is served at DEV by playwright.config.cjs. Google Fonts
   requests are aborted so runs are hermetic and identical offline and in CI
   (pages fall back to system fonts, which are wider: a stricter reflow test). */
'use strict';
const { expect } = require('@playwright/test');

// The dev server's port follows playwright.config.cjs (EQUALIZE_E2E_PORT + 1).
const DEV = `http://127.0.0.1:${(Number(process.env.EQUALIZE_E2E_PORT) || 4174) + 1}`;
const SPLIT = DEV + '/dev/tools/fixture-split/';
const FONTS = /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//;

/** Every framework page in the dev build (preview pages included). */
const DEV_PAGES = ['/dev/', '/dev/tools/', '/dev/tools/fixture-split/', '/dev/tools/fixture-rota/', '/dev/tools/fixture-preview/',
  '/dev/guides/', '/dev/guides/fixture-split-guide/', '/dev/guides/fixture-rota-guide/'];

async function hermetic(page) {
  await page.route(FONTS, route => route.abort());
}

async function open(page, url) {
  await hermetic(page);
  const response = await page.goto(url.startsWith('http') ? url : DEV + url);
  expect(response.status()).toBe(200);
  return response;
}

async function openSplit(page) {
  await open(page, SPLIT);
  await expect(page.locator('#workspace')).toBeVisible();
}

/** Fills the fixture: total, people (adding rows as needed) and, if given, weights. */
async function fillSplit(page, { total = '1,250.50', names = ['Alex', 'Sam'], weights = null } = {}) {
  if (weights) await page.check('input[name="method"][value="weighted"]');
  await page.fill('#f-total', total);
  for (let i = 2; i < names.length; i++) await page.click('[data-row-add]');
  for (const [i, name] of names.entries()) await page.fill(`#f-members-${i}-name`, name);
  if (weights) for (const [i, w] of weights.entries()) await page.fill(`#f-members-${i}-weight`, String(w));
}

const submit = page => page.click('#workspace button[type="submit"]');

/** Puts the fixture in a state: empty | error | result | stale | dialog. */
async function splitState(page, state, fill = { weights: [2, 1] }) {
  await openSplit(page);
  if (state === 'empty') return;
  if (state === 'error') {
    await submit(page);
    await expect(page.locator('#error-summary')).toBeVisible();
    return;
  }
  await fillSplit(page, fill);
  await submit(page);
  await expect(page.locator('#result')).toBeVisible();
  if (state === 'stale') {
    await page.fill('#f-total', '99');
    await expect(page.locator('#result-stale')).toBeVisible();
  }
  if (state === 'dialog') {
    await page.click('[data-action="reset"]');
    await expect(page.locator('#confirm-dialog')).toBeVisible();
  }
}

const PEOPLE = n => Array.from({ length: n }, (_, i) => `Person ${String.fromCharCode(65 + (i % 26))}${i >= 26 ? i : ''}`);

module.exports = { DEV, SPLIT, DEV_PAGES, hermetic, open, openSplit, fillSplit, submit, splitState, PEOPLE };
