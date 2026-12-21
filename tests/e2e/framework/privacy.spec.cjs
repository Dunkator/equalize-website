/* Runtime privacy (plan §14.2, §15): a full tool session makes no request
   after page load except same-origin static files (print images when the
   print view is built), no request carries an entered value, nothing is
   stored, and the address and title never change. Analytics cannot send
   locally (no /_vercel endpoints), so any analytics call would show here as a
   request and fail the test. */
'use strict';
const { test, expect } = require('@playwright/test');
const { SPLIT, DEV, openSplit, fillSplit, submit } = require('../helpers/site.cjs');

test('a full session sends nothing, stores nothing and leaves the URL and title alone', async ({ page, context }) => {
  const requests = [];
  page.on('request', r => requests.push({ url: r.url(), method: r.method(), body: r.postData() || '' }));
  await openSplit(page);
  await page.waitForLoadState('networkidle');
  const atLoad = requests.length;
  const snapshot = () => page.evaluate(async () => ({
    local: localStorage.length, session: sessionStorage.length, cookie: document.cookie,
    idb: indexedDB.databases ? (await indexedDB.databases()).map(d => d.name) : []
  }));
  const before = { store: await snapshot(), cookies: await context.cookies(), url: page.url(), title: await page.title() };

  await fillSplit(page, { total: '4,321.98', names: ['Zebedee', 'Quentin'], weights: [3, 1] });
  await submit(page);
  await expect(page.locator('#result')).toBeVisible();
  const download = page.waitForEvent('download');
  await page.click('[data-action="csv"]');
  await download;
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await page.fill('#f-total', '12.34');
  await page.click('[data-action="reset"]');
  await page.keyboard.press('Escape');
  await page.waitForLoadState('networkidle');

  const after = requests.slice(atLoad);
  const allowed = r => r.method === 'GET' && r.url.startsWith(DEV + '/') && /^\/(?:css|images|js)\/[^?]*$/.test(new URL(r.url).pathname)
    || r.url.startsWith('blob:') || r.url.startsWith('data:');
  expect(after.filter(r => !allowed(r)).map(r => `${r.method} ${r.url}`)).toEqual([]);
  const entered = /Zebedee|Quentin|4321|4,321|12\.34/;
  expect(requests.filter(r => entered.test(decodeURIComponent(r.url)) || entered.test(r.body)).map(r => r.url)).toEqual([]);
  expect(await snapshot()).toEqual(before.store);
  expect(await context.cookies()).toEqual(before.cookies);
  expect(page.url()).toBe(before.url);
  expect(page.url()).toBe(SPLIT);
  expect(await page.title()).toBe(before.title);
});
