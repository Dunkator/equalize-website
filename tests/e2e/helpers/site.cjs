/* Shared e2e helpers for the framework suites (plan §14.2). The dev + Preview
   build (_site-dev/) is served at DEV by playwright.config.cjs.
   Fonts (CR-14): pages render in the production font. The Google Fonts
   stylesheet and the Inter files it names are answered from
   tests/fixtures/fonts/inter/ (latin and latin-ext, SIL OFL), so runs stay
   hermetic, identical offline and in CI, and print page counts match what
   visitors print. Any other font request is aborted. The deliberately wider
   fallback-font stress is now explicit: wideFonts(page), used by the
   framework reflow spec. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { expect } = require('@playwright/test');

// The dev server's port follows playwright.config.cjs (EQUALIZE_E2E_PORT + 1).
const DEV = `http://127.0.0.1:${(Number(process.env.EQUALIZE_E2E_PORT) || 4174) + 1}`;
const SPLIT = DEV + '/dev/tools/fixture-split/';
const FONTS = /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//;

/** Every framework page in the dev build (preview pages included). */
const DEV_PAGES = ['/dev/', '/dev/tools/', '/dev/tools/fixture-split/', '/dev/tools/fixture-rota/', '/dev/tools/fixture-preview/',
  '/dev/guides/', '/dev/guides/fixture-split-guide/', '/dev/guides/fixture-rota-guide/'];

const FONT_DIR = path.join(__dirname, '..', '..', 'fixtures', 'fonts', 'inter');
const FONT_CSS = /^https:\/\/fonts\.googleapis\.com\/css2\?family=Inter:/;
const FONT_FILE = /^https:\/\/fonts\.gstatic\.com\/equalize-test\/(inter-latin(?:-ext)?\.woff2)$/;
const CORS = { 'access-control-allow-origin': '*' };
let fontCss = null;
const fontFiles = new Map();

/** Answers a font request locally (production Inter), or null if it is not one we serve. */
function fontResponse(url) {
  if (FONT_CSS.test(url)) {
    fontCss ??= fs.readFileSync(path.join(FONT_DIR, 'inter.css'), 'utf8');
    return { status: 200, contentType: 'text/css; charset=utf-8', headers: CORS, body: fontCss };
  }
  const m = FONT_FILE.exec(url);
  if (!m) return null;
  if (!fontFiles.has(m[1])) fontFiles.set(m[1], fs.readFileSync(path.join(FONT_DIR, m[1])));
  return { status: 200, contentType: 'font/woff2', headers: CORS, body: fontFiles.get(m[1]) };
}

async function hermetic(page) {
  await page.route(FONTS, route => {
    const response = fontResponse(route.request().url());
    return response ? route.fulfill(response) : route.abort();
  });
}

/** Waits until the production font has loaded (print measurements depend on it). */
const fontsReady = page => page.evaluate(() => document.fonts.ready.then(() => document.fonts.check('16px Inter')));

/**
 * The reflow stress font: wider than Inter on every engine (Verdana on Windows,
 * DejaVu Sans on Linux CI). Layouts must survive it without page-level overflow.
 */
const wideFonts = page => page.addStyleTag({ content: '*, *::before, *::after { font-family: Verdana, "DejaVu Sans", "Bitstream Vera Sans", sans-serif !important; }' });

async function open(page, url) {
  await hermetic(page);
  const response = await page.goto(url.startsWith('http') ? url : DEV + url);
  expect(response.status()).toBe(200);
  // Production Inter (CR-14) before any measurement. Needs page script: in a
  // no-JavaScript context (F13) Firefox never settles evaluate, so it is bounded.
  await Promise.race([page.evaluate(() => document.fonts.ready.then(() => true)).catch(() => false), page.waitForTimeout(3000)]);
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

module.exports = { DEV, SPLIT, DEV_PAGES, hermetic, fontResponse, fontsReady, wideFonts, open, openSplit, fillSplit, submit, splitState, PEOPLE };
