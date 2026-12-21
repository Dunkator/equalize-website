/* axe-core (WCAG 2.2 AA tags, zero violations) on every framework page in the
   dev build, and on the fixture tool in each state, at 320 and 1280 px. */
'use strict';
const { test, expect } = require('@playwright/test');
const { axeViolations } = require('../helpers/axe.cjs');
const { DEV_PAGES, open, splitState } = require('../helpers/site.cjs');

for (const width of [320, 1280]) {
  test.describe(`${width} px`, () => {
    test.use({ viewport: { width, height: 900 } });

    for (const url of DEV_PAGES) {
      test(`axe: ${url}`, async ({ page }) => {
        await open(page, url);
        expect(await axeViolations(page)).toEqual([]);
      });
    }

    for (const state of ['empty', 'error', 'result', 'stale', 'dialog']) {
      test(`axe: fixture tool, ${state} state`, async ({ page }) => {
        await splitState(page, state);
        expect(await axeViolations(page)).toEqual([]);
      });
    }
  });
}
