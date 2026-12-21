/* D-6 screen month calendar (js/ui/calendar.js, calendarView macro) on the
   calendar fixture: the agenda stays complete and visible; the calendar is a
   display-only disclosure, open on wide screens and closed on narrow ones; it
   scrolls in its own labelled region, never the page; states are in words. */
'use strict';
const { test, expect } = require('@playwright/test');
const { open } = require('../helpers/site.cjs');

const URL = '/dev/tools/fixture-rota/';
const text = locator => locator.evaluate(el => el.innerText.replace(/\s+/g, ' ').trim());
const rows = page => page.locator('#result-calendar tbody tr');

test('wide screens: calendar open, seven columns from Monday, every date once, agenda complete', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, URL);
  const view = page.locator('[data-calendar-view]');
  await expect(view).toHaveAttribute('open', '');
  await expect(page.locator('#result-calendar thead th')).toHaveCount(7);
  expect(await page.locator('#result-calendar thead th').allTextContents()).toEqual(
    ['MonMonday', 'TueTuesday', 'WedWednesday', 'ThuThursday', 'FriFriday', 'SatSaturday', 'SunSunday']);
  await expect(rows(page)).toHaveCount(5); // March 2027 starts on a Monday: 31 days, five rows.
  await expect(page.locator('#result-calendar td[data-date]')).toHaveCount(31);
  await expect(page.locator('#result-calendar td[data-date="2027-03-05"] .sr-only')).toHaveText('Friday 5 March 2027');
  // Every calendar entry is also in the agenda, which is visible and holds them all.
  await expect(page.locator('#result-agenda')).toBeVisible();
  await expect(page.locator('#result-agenda li')).toHaveCount(11);
  // States in words: today, paid, overdue, and a dense day points to the list.
  await expect(page.locator('#result-calendar .cal__today .cal__tag')).toHaveText('Today');
  expect(await text(page.locator('#result-calendar td[data-date="2027-03-01"]'))).toContain('Paid');
  expect(await text(page.locator('#result-calendar td[data-date="2027-03-08"]'))).toContain('Overdue');
  await expect(page.locator('#result-calendar td[data-date="2027-03-15"] .cal__item')).toHaveCount(4);
  await expect(page.locator('#result-calendar td[data-date="2027-03-15"] .cal__more')).toHaveText('2 more in the list');
  // Display only: no controls inside the calendar.
  await expect(page.locator('#result-calendar').locator('button, input, select, a, textarea')).toHaveCount(0);
});

test('week start and month changes re-lay the grid (Sunday start, four-week and six-week months)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, URL);
  await page.selectOption('#f-week-start', '6');
  await expect(page.locator('#result-calendar thead th').first()).toContainText('Sunday');
  // March 2027 from Sunday: the 1st is a Monday, in the second column.
  await expect(rows(page).first().locator('td').nth(1)).toHaveAttribute('data-date', '2027-03-01');
  await page.selectOption('#f-week-start', '0');
  await page.selectOption('#f-month', '2027-02');
  await expect(rows(page)).toHaveCount(4);
  await page.selectOption('#f-month', '2026-08');
  await expect(rows(page)).toHaveCount(6);
  await page.selectOption('#f-month', '2028-02');
  await expect(page.locator('#result-calendar td[data-date="2028-02-29"]')).toHaveCount(1);
});

test('narrow screens: calendar closed, agenda first-class, region scrolls instead of the page', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page, URL);
  const view = page.locator('[data-calendar-view]');
  await expect(view).not.toHaveAttribute('open', '');
  await expect(page.locator('#result-agenda')).toBeVisible();
  await view.locator('summary').click();
  await expect(view).toHaveAttribute('open', '');
  const region = page.locator('.calview__wrap');
  await expect(region).toHaveAttribute('role', 'region');
  await expect(region).toHaveAttribute('aria-labelledby', 'result-calendar-caption');
  const sizes = await page.evaluate(() => {
    const wrap = document.querySelector('.calview__wrap');
    return { page: document.documentElement.scrollWidth - document.documentElement.clientWidth, wrap: wrap.scrollWidth - wrap.clientWidth };
  });
  expect(sizes.page).toBeLessThanOrEqual(1);
  expect(sizes.wrap).toBeGreaterThan(0);
  // A visitor's choice is kept when the result is redrawn.
  await view.locator('summary').click();
  await page.selectOption('#f-month', '2027-02');
  await expect(view).not.toHaveAttribute('open', '');
});

test('keyboard: the summary toggles and the scroll region takes focus', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page, URL);
  const summary = page.locator('[data-calendar-view] summary');
  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-calendar-view]')).toHaveAttribute('open', '');
  await page.keyboard.press('Tab');
  await expect(page.locator('.calview__wrap')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => page.locator('.calview__wrap').evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
});
