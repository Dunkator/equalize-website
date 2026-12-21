/* Lab smoke checks (plan §13), Chromium only (DevTools CPU throttling):
   mobile viewport with the CPU slowed 4×: CLS < 0.1 and LCP < 2.5 s on the
   fixture tool and guide, and the fixture's largest case (20 people,
   weighted) calculates and renders in < 100 ms once warm (median of three). Not field data: none is
   collected. */
'use strict';
const { test, expect } = require('@playwright/test');
const { open, openSplit, fillSplit, PEOPLE } = require('../helpers/site.cjs');

// Runs only in the 'lab' project (Chromium, after the other projects, serially).
test.use({ viewport: { width: 375, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

async function throttle(page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
}

for (const url of ['/dev/tools/fixture-split/', '/dev/guides/fixture-split-guide/']) {
  test(`CLS < 0.1 and LCP < 2.5 s: ${url}`, async ({ page }) => {
    await page.addInitScript(() => {
      window.__cls = 0; window.__lcp = 0;
      new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver(list => { for (const e of list.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    });
    await throttle(page);
    await open(page, url);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);
    const { cls, lcp } = await page.evaluate(() => ({ cls: window.__cls, lcp: window.__lcp }));
    expect(cls).toBeLessThan(0.1);
    expect(lcp).toBeGreaterThan(0);
    expect(lcp).toBeLessThan(2500);
  });
}

test('the largest fixture case calculates and renders in < 100 ms', async ({ page }) => {
  await openSplit(page);
  await fillSplit(page, { total: '98,765.43', names: PEOPLE(20), weights: Array.from({ length: 20 }, (_, i) => i % 7 + 1) });
  const run = () => page.evaluate(() => {
    const t = performance.now();
    document.getElementById('workspace').requestSubmit();
    const shown = !document.getElementById('result').hidden && document.querySelectorAll('#result-table tbody tr').length === 20;
    return shown ? performance.now() - t : -1;
  });
  expect(await run()).toBeGreaterThanOrEqual(0); // warm-up (first render), unthrottled
  await throttle(page);
  const times = [];
  for (const total of ['98,765.44', '98,765.45', '98,765.46']) {
    await page.fill('#f-total', total);
    times.push(await run());
  }
  expect(Math.min(...times)).toBeGreaterThanOrEqual(0);
  // Median of three, so one scheduling hiccup on a busy runner does not decide it.
  expect([...times].sort((a, b) => a - b)[1]).toBeLessThan(100);
});
