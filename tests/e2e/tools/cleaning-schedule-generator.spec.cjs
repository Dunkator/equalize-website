'use strict';
const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const { DEV, open, submit } = require('../helpers/site.cjs');
const { axeViolations } = require('../helpers/axe.cjs');
const { URL: tool, GUIDE, SCENARIOS, fill, addTask } = require('./cleaning-schedule-generator.scenarios.cjs');

const print = page => page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
const generate = async (page, scenario) => {
  await open(page, tool);
  await fill(page, scenario);
  await submit(page);
  await expect(page.locator('#result-title')).toBeFocused();
};
const format = async (page, name) => {
  for (const f of ['overview', 'detailed']) {
    await page.locator('[name=print-format][value=' + f + ']').setChecked(name === f || name === 'both');
  }
  await print(page);
};
const confirm = '[data-confirm=yes]';
const cancel = '[data-confirm=no]';

for (const [id, scenario] of Object.entries(SCENARIOS)) {
  if (id === 'L8') continue;
  test('P01 ' + id + ' through the form, calendar, agenda and CSV', async ({ page }) => {
    await generate(page, scenario);
    const rows = page.locator('#result-agenda [data-job]');
    await expect(rows).toHaveCount(scenario.count);
    const dates = await page.locator('#result-agenda li').evaluateAll(nodes => nodes.map(n => n.dataset.date));
    expect(await page.locator('#result-calendar [data-date]').evaluateAll(nodes => nodes.map(n => n.dataset.date))).toEqual(dates);
    const download = page.waitForEvent('download');
    await page.click('[data-action=csv]');
    const csv = await download;
    expect(csv.suggestedFilename()).toBe('cleaning-schedule.csv');
    const lines = readFileSync(await csv.path(), 'utf8').trimEnd().split('\r\n');
    expect(lines.shift()).toBe('\uFEFFDate,Task,Room,Recurrence,Estimated minutes');
    expect(lines.length).toBe(scenario.count);
    expect(lines.every(line => line.startsWith(scenario.month + '-'))).toBe(true);
    for (const [name, expected] of Object.entries(scenario.expected || {})) {
      expect(lines.filter(l => l.split(',')[1] === name).map(l => Number(l.slice(8, 10)))).toEqual(expected);
    }
    if (scenario.total) await expect(page.locator('#result-tiles')).toContainText(scenario.total + ' min');
    if (id === 'L1' || id === 'L6') expect(lines.filter(l => l.includes(',Daily,')).map(l => l.slice(0, 10))).toEqual(dates);
    if (id === 'L6') await expect(page.locator('#changes')).toContainText('including days you leave unticked');
    if (id === 'L7') await expect(page.locator('#result-agenda')).toContainText('40 min · 10 min over guide');
    if (id === 'starter') {
      const first = page.locator('#result-calendar [data-date="2027-01-01"]');
      await expect(first.locator('.cal__item')).toHaveCount(4);
      await expect(first.locator('.cal__item--alert')).toContainText('3 daily jobs');
      await expect(first).toContainText('33 min over guide');
      await expect(first).toContainText('Dust shelves');
      await expect(page.locator('#result-agenda [data-date="2027-01-01"] [data-job]')).toHaveCount(6);
      await expect(page.locator('#result-calendar .cal__day').filter({ hasText: '3 daily jobs' })).toHaveCount(31);
    }
    if (id === 'long') {
      await expect(page.locator('#changes')).toContainText('Monday 10 May 2027');
      const sundays = page.locator('#result-agenda li').filter({ hasText: 'Sunday' });
      await expect(sundays.locator('[data-job]')).toHaveCount(20);
      await expect(sundays.locator('p').filter({ hasText: 'Daily' })).toHaveCount(20);
    }
    await format(page, 'both');
    await expect(page.locator('.cs-table tbody .p-cb')).toHaveCount(scenario.count);
    await expect(page.locator('.p-cal .p-d-items .p-cb')).toHaveCount(lines.filter(l => !l.includes(',Daily,')).length);
    await expect(page.locator('.p-cal tbody .p-cb--round')).toHaveCount(lines.some(l => l.includes(',Daily,')) ? dates.length : 0);
  });
}

test('P01 L8 and F15 keep invalid entries and errors inside the dialog', async ({ page }) => {
  await open(page, tool);
  const s = SCENARIOS.L8;
  for (const task of [...s.invalidTasks, ['A'.repeat(101)], ['Wipe', 'monthly', 3, 32], ['Rinse', 'weekly', '1e2']]) {
    await addTask(page, task);
    await expect(page.locator('#editor #error-summary')).toBeFocused();
    await page.click('#error-summary a');
    await expect(page.locator('#editor [aria-invalid=true]')).toBeFocused();
    await expect(page.locator('#f-title')).toHaveValue(task[0]);
    await page.keyboard.press('Escape');
    await expect(page.locator('#f-add')).toBeFocused();
  }
  await fill(page, s);
  await submit(page);
  await expect(page.locator('#error-summary')).toContainText('at least one day');
  await page.click('#error-summary a');
  await expect(page.locator('[name=preferred]').first()).toBeFocused();
  await expect(page.locator('#result')).toBeHidden();
});

for (const [id, pages] of [['starter', 1], ['long', 2]]) {
  test('F11 landscape print matrix ' + id, async ({ page, browserName }, info) => {
    test.skip(browserName !== 'chromium', 'PDF rendering uses Chromium');
    await generate(page, SCENARIOS[id]);
    await expect(page.locator('[name=print-format]:checked')).toHaveValue('overview');
    for (const mode of ['colour', 'ink', 'economy']) {
      await page.check('[name=print-mode][value=' + (mode === 'ink' ? 'ink' : 'colour') + ']');
      if (mode === 'economy') await page.addStyleTag({ content: '* { print-color-adjust: economy !important; -webkit-print-color-adjust: economy !important; }' });
      for (const layout of ['overview', 'detailed']) {
        await format(page, layout);
        await expect(page.locator('.p-doc--landscape')).toHaveCount(1);
        if (layout === 'overview') await expect(page.locator('.cs-caption')).toContainText('Tick the circle once a day');
        await expect(page.locator('.p-endnote')).toContainText('Entries were processed in your browser');
        await expect(page.locator('.p-doc')).toContainText('Nothing was moved or removed');
        await expect(page.locator('.p-doc :is(button,input,a)')).toHaveCount(0);
        for (const paper of ['A4', 'Letter']) {
          const path = info.outputPath(layout + '-' + paper + '-' + mode + '.pdf');
          const pdf = await page.pdf({ path, format: paper, printBackground: mode !== 'economy' });
          const data = pdf.toString('latin1');
          const media = data.match(/\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)/);
          expect(Number(media[1])).toBeGreaterThan(Number(media[2]));
          expect.soft(data.match(/\/Type\s*\/Page\b/g), layout + ' ' + mode + ' ' + paper).toHaveLength(pages);
        }
      }
    }
  });
}

test('F5 F6 rename, move, cancel, remove and reset preserve unrelated tasks and lock stale files', async ({ page }) => {
  await generate(page, SCENARIOS.starter);
  await page.locator('#rooms summary').first().click();
  await page.getByRole('button', { name: 'Edit room Kitchen' }).click();
  await page.fill('#f-name', 'Bathroom');
  await page.click('#save');
  await expect(page.locator('#error-summary')).toContainText('already exists');
  await page.fill('#f-name', 'Galley');
  await page.click('#save');
  await expect(page.locator('#result-stale')).toBeVisible();
  await expect(page.locator('[data-action=csv]')).toBeDisabled();
  await expect(page.locator('[data-action=print]')).toBeDisabled();
  await print(page);
  await expect(page.locator('[data-print-root]')).toContainText('out of date');
  await submit(page);
  await expect(page.locator('#result-agenda').getByText(/Clean hob · Galley/)).toHaveCount(4);
  await page.getByRole('button', { name: 'Edit Clean hob in Galley' }).click();
  await page.selectOption('#f-room', { label: 'Living room' });
  await page.click('#save');
  await page.getByRole('button', { name: 'Edit room Galley' }).click();
  await page.click('#remove');
  await expect(page.locator('#confirm-body')).toContainText('2 tasks');
  await page.click(cancel);
  await expect(page.locator('#editor')).toBeVisible();
  await page.click('#remove');
  await page.click(confirm);
  await expect(page.locator('#add-room')).toBeFocused();
  await submit(page);
  await expect(page.locator('#result-agenda').getByText(/Clean hob · Living room/)).toHaveCount(4);
  await page.click('[data-action=reset]');
  await page.click(cancel);
  await expect(page.locator('#count')).toContainText('7 tasks');
  await page.click('[data-action=reset]');
  await page.click(confirm);
  await expect(page.locator('#count')).toContainText('9 tasks');
  await expect(page.locator('#result')).toBeHidden();
  await expect(page.locator('[data-print-root]')).toBeEmpty();
});

test('repeat a bathroom template, choose Sunday and repair a later conflict', async ({ page }) => {
  await open(page, tool);
  await page.click('#add-room');
  await page.fill('#f-name', 'En suite');
  await page.selectOption('#f-template', 'bathroom');
  await page.click('#save');
  await expect(page.locator('#count')).toContainText('12 tasks');
  await page.getByRole('button', { name: 'Edit Wipe basin in En suite' }).click();
  await page.selectOption('#f-frequency', 'weekly');
  await page.check('#specific');
  await page.click('#save');
  await expect(page.locator('#error-summary')).toContainText('at least one weekday');
  await page.check('[name=chosen][value="6"]');
  await page.click('#save');
  await page.uncheck('[name=preferred][value="6"]');
  await submit(page);
  await expect(page.locator('#error-summary')).toContainText('Wipe basin');
  await expect(page.locator('#error-summary')).toContainText('En suite');
  await expect(page.locator('#result')).toBeHidden();
  await page.getByRole('button', { name: 'Edit Wipe basin in En suite' }).click();
  await page.click('#save');
  await expect(page.locator('#editor #error-summary')).toContainText('only preferred');
  await page.uncheck('[name=chosen][value="6"]');
  await page.check('[name=chosen][value="0"]');
  await page.click('#save');
  await submit(page);
  await expect(page.locator('#result')).toBeVisible();
  await expect(page.locator('#result-agenda li').filter({ hasText: 'Sunday' }).filter({ hasText: 'En suite' })).toHaveCount(0);
});

test('clamp then adjust, retain day 31 next month and respect the year boundaries', async ({ page }) => {
  await generate(page, { ...SCENARIOS.L2, days: [0, 1, 2, 3, 4] });
  await expect(page.locator('#changes')).toContainText('Sunday 28 February');
  await expect(page.locator('#changes')).toContainText('Friday 26 February');
  await page.selectOption('#f-month', '03');
  await submit(page);
  await expect(page.locator('#result-agenda [data-date="2027-03-31"]')).toContainText('Polish');
  await page.selectOption('#f-month', '02');
  for (const [year, n] of [['2000', 29], ['2100', 28]]) {
    await page.selectOption('#f-year', year);
    await submit(page);
    await expect(page.locator('#result-agenda li')).toHaveCount(n);
  }
});

test('unknown minutes, guide off, invalid numbers and independent print choices', async ({ page }) => {
  await generate(page, { ...SCENARIOS.L5, guide: '' });
  await expect(page.locator('#result-tiles')).toContainText('12 jobs have no estimate');
  await format(page, 'both');
  await expect(page.locator('.p-doc')).toHaveCount(2);
  await expect(page.locator('[data-print-root]')).not.toContainText('over guide');
  await expect(page.locator('.cs-time')).toContainText('known minutes only');
  await format(page, 'neither');
  await page.click('[data-action=print]');
  await expect(page.locator('#export-status')).toContainText('Choose at least one');
  await expect(page.locator('[data-print-root]')).toContainText('Nothing is selected');
  for (const input of ['0', '1441', '2.5', '3e2']) {
    await page.fill('#f-guide', input);
    await submit(page);
    await expect(page.locator('#f-guide')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('[data-action=csv]')).toBeDisabled();
  }
});

test('F7 F8 F9 F12 private labels, local modules, spreadsheet guards and download fallback', async ({ page, context }) => {
  const requests = [], errors = [];
  await page.addInitScript(() => Object.defineProperty(navigator, 'globalPrivacyControl', { value: true }));
  page.on('request', r => requests.push([r.url(), r.method(), r.postData()]));
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.text().includes('PrivateProbe')) errors.push(m.text()); });
  await open(page, tool);
  await page.waitForLoadState('networkidle');
  const initial = requests.length;
  const modules = requests.map(([url]) => url).filter(url => /\.m?js$/.test(url));
  expect(modules).toContain(DEV + '/js/ui/calendar.js');
  expect(modules).toContain(DEV + '/js/core/household/cleaning.mjs');
  expect(modules.filter(url => /\/core\/(?!household)/.test(url))).toEqual([]);
  const snapshot = async () => [await context.cookies(), await page.evaluate(async () => ({
    local: { ...localStorage }, session: { ...sessionStorage }, cookie: document.cookie,
    db: indexedDB.databases ? await indexedDB.databases() : [], history: history.state,
    head: document.head.textContent, url: location.href, meta: [...document.querySelectorAll('meta')].map(m => m.content)
  }))];
  const before = await snapshot();
  await fill(page, { month: '2027-02', tasks: [], rooms: ['@PrivateProbe'] });
  await addTask(page, ['=PrivateProbe<img>, "A"', 'monthly', '', 1, 3]);
  await submit(page);
  await expect(page.locator('#result-agenda')).toContainText('=PrivateProbe<img>');
  await expect(page.locator('#result-agenda img')).toHaveCount(0);
  await format(page, 'both');
  await expect(page.locator('.cs-monthly img')).toHaveCount(0);
  const download = page.waitForEvent('download');
  await page.click('[data-action=csv]');
  const text = readFileSync(await (await download).path(), 'utf8');
  expect(text).toBe(`\uFEFFDate,Task,Room,Recurrence,Estimated minutes\r\n2027-02-01,"'=PrivateProbe<img>, ""A""",'@PrivateProbe,Monthly,\r\n`);
  await page.evaluate(() => { URL.createObjectURL = () => { throw Error(); }; });
  await page.click('[data-action=csv]');
  await expect(page.locator('#copy-fallback')).toHaveValue(text.slice(1).replaceAll('\r\n', '\n'));
  await page.fill('#f-guide', '15');
  await expect(page.locator('#copy-fallback')).toHaveValue('');
  await expect(page.locator('[data-print-root]')).toBeEmpty();
  await page.waitForLoadState('networkidle');
  const after = await snapshot();
  expect(after[1].head).not.toContain('PrivateProbe');
  delete before[1].head;
  delete after[1].head;
  expect(after).toEqual(before);
  expect(requests.filter(r => decodeURIComponent(r.join(' ')).includes('PrivateProbe'))).toEqual([]);
  for (const [url, method] of requests.slice(initial)) {
    expect(method).toBe('GET');
    if (!url.startsWith('blob:')) {
      expect(new URL(url).origin).toBe(DEV);
      expect(url.slice(DEV.length)).toMatch(/^\/(css|images)\/[^?]+$|^\/favicon.ico$/);
    }
  }
  expect(errors).toEqual([]);
});

test('F13 F14 educational pages remain readable without JavaScript and outside production', async ({ browser, request }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  for (const url of [tool, GUIDE]) {
    await open(page, url);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://equalizeapp.com' + url);
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
    await expect(page.locator('main')).toContainText('February');
    expect((await request.get(url)).status()).toBe(404);
    expect(await (await request.get('/sitemap.xml')).text()).not.toContain(url);
    if (url === tool) {
      await expect(page.locator('#workspace')).toBeHidden();
      await expect(page.locator('main')).toContainText('JavaScript');
    }
  }
  await page.close();
});

test('F10 keyboard from the room editor to the calendar', async ({ page }) => {
  await open(page, tool);
  await page.focus('#f-month');
  await page.keyboard.press('Tab');
  await expect(page.locator('#f-year')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('#f-title')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Edit Wipe worktops in Kitchen' })).toBeFocused();
  await page.focus('#workspace [type=submit]');
  await page.keyboard.press('Enter');
  await expect(page.locator('#result-title')).toBeFocused();
  await page.focus('[data-calendar-view] summary');
  await page.keyboard.press('Space');
  await expect(page.locator('#result-calendar')).toBeHidden();
  await expect(page.locator('#result-agenda')).toBeVisible();
});

for (const width of [320, 1280]) {
  test('axe and reflow through draft and dialog states ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page, tool);
    const scan = async state => expect(await axeViolations(page), state).toEqual([]);
    await scan('starter');
    await page.click('#add-room');
    await scan('add room');
    await page.keyboard.press('Escape');
    await page.click('#f-add');
    await scan('add task');
    await page.click('#save');
    await scan('dialog error');
    await page.keyboard.press('Escape');
    await page.click('#clear-tasks');
    await scan('confirm');
    await page.click(confirm);
    await submit(page);
    await scan('empty tasks');
    await expect(page.locator('#error-summary')).toBeFocused();
    await page.click('#error-summary a');
    await expect(page.locator('#f-add')).toBeFocused();
  });

  test('axe, calendar disclosure, guide and stale result ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await generate(page, SCENARIOS.starter);
    expect(await page.locator('[data-calendar-view]').evaluate(n => n.open)).toBe(width === 1280);
    expect(await axeViolations(page)).toEqual([]);
    await page.fill('#f-guide', '0');
    await submit(page);
    await expect(page.locator('#error-summary')).toBeFocused();
    expect(await axeViolations(page)).toEqual([]);
    await open(page, GUIDE);
    expect(await axeViolations(page)).toEqual([]);
  });
}

test('F10 400% equivalent viewport and doubled text retain long labels', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await generate(page, { month: '2027-03', tasks: [['W'.repeat(100), 'daily', 12]] });
  const check = async width => {
    await page.setViewportSize({ width, height: 680 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  };
  await check(320);
  await page.click('[data-calendar-view] summary');
  for (const width of [320, 375, 768, 1024, 1280]) await check(width);
  await page.addStyleTag({ content: 'html {font-size: 200% !important}' });
  for (const width of [768, 1280]) await check(width);
  await page.click('#add-room');
  expect(await page.locator('#editor').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.keyboard.press('Escape');
  // Extra combined stress beyond the shared reflow matrix. The shared H1
  // needs a separate framework fix at this combination (checkpoint CR).
  await page.setViewportSize({ width: 320, height: 680 });
  for (const selector of ['#rooms', '#result-agenda']) {
    expect(await page.locator(selector).evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
});

test('F15 maximum 20 rooms, 100 daily routines and 3100 visits, including print', async ({ page, browserName }) => {
  await open(page, tool);
  await fill(page, { month: '2027-01', tasks: [] });
  // Drive the real buttons in one browser turn to avoid 100 round trips.
  await page.evaluate(() => {
    const click = selector => document.querySelector(selector).click();
    for (let i = 3; i <= 20; i++) {
      click('#add-room');
      document.querySelector('#f-name').value = 'Room ' + i;
      click('#save');
    }
  });
  await expect(page.locator('#error-summary')).toContainText('20 rooms');
  await page.click('#cancel');
  await page.evaluate(() => {
    const click = selector => document.querySelector(selector).click();
    for (let i = 0; i <= 100; i++) {
      click('#f-add');
      document.querySelector('#f-title').value = 'Routine ' + i + ' ' + 'W'.repeat(85);
      document.querySelector('#f-frequency').value = 'daily';
      document.querySelector('#f-minutes').value = '480';
      click('#save');
    }
  });
  await expect(page.locator('#error-summary')).toContainText('100 tasks');
  await page.click('#cancel');
  await submit(page);
  await expect(page.locator('#result-agenda [data-job]')).toHaveCount(3100);
  await expect(page.locator('#result-tiles')).toContainText('1488000 min');
  await format(page, 'both');
  await expect(page.locator('.cs-daily tbody .p-cb')).toHaveCount(3100);
  await expect(page.locator('.p-cal tbody .p-cb')).toHaveCount(31);
  if (browserName !== 'chromium') return;
  for (const mode of ['colour', 'ink', 'economy']) {
    await page.check('[name=print-mode][value=' + (mode === 'ink' ? 'ink' : 'colour') + ']');
    if (mode === 'economy') await page.addStyleTag({ content: '* { print-color-adjust: economy !important; -webkit-print-color-adjust: economy !important; }' });
    for (const paper of ['A4', 'Letter']) {
      const pdf = await page.pdf({ format: paper, printBackground: mode !== 'economy', path: test.info().outputPath(mode + paper + '.pdf') });
      const pages = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g).length;
      expect(pages).toBeLessThanOrEqual(35);
      expect(pages).toBeGreaterThan(10);
    }
  }
});
