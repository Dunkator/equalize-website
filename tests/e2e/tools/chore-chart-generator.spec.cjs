'use strict';
const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const { DEV, open, submit } = require('../helpers/site.cjs');
const { axeViolations } = require('../helpers/axe.cjs');
const { URL, guide, SCENARIOS, fill } = require('./chore-chart-generator.scenarios.cjs');

const print = page => page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
const text = (page, selector) => page.locator(selector).allTextContents();
const owners = page => text(page, '.job-owner');
const confirm = page => page.click('[data-confirm=yes]');
const date = '2027-01-04';
const editFirst = page => page.locator('[data-edit]').first().click();

async function generate(page, scenario) {
  await open(page, URL);
  await fill(page, scenario);
  await submit(page);
  await expect(page.locator('#result-title')).toBeFocused();
}

async function csv(page) {
  const pending = page.waitForEvent('download');
  await page.click('[data-action=csv]');
  const file = await pending;
  expect(file.suggestedFilename()).toBe('chore-chart.csv');
  return readFileSync(await file.path(), 'utf8');
}

for (const [fixture, scenario] of Object.entries(SCENARIOS).filter(([, s]) => s.owners)) {
  test(fixture + ' · complete daily list, grid, print and CSV agree', async ({ page }) => {
    await generate(page, fixture);
    const all = [];
    for (let i = 0; i < (scenario.weeks || 4); i++) {
      await page.selectOption('#week', String(i));
      const week = await owners(page);
      all.push(...week);
      expect((await text(page, '#grid td')).filter(Boolean).sort()).toEqual(week.sort());
    }
    expect(all).toEqual(scenario.owners);
    const lines = (await csv(page)).trim().split('\r\n').slice(1);
    expect(lines.map(line => line.split(',')[4])).toEqual(all);
    if (['H1', 'H2', 'H7'].includes(fixture)) {
      expect(lines.map(line => line.split(',')[0])).toEqual([date, '2027-01-05', '2027-01-11', '2027-01-12']);
    }
    if (fixture === 'H7') {
      await page.selectOption('#sort', 'name');
      expect((await text(page, '#grid tbody th'))[0]).toMatch(/^A/);
      await page.selectOption('#person', { label: 'C' });
      expect(await owners(page)).toEqual(['C']);
      await expect(page.locator('#agenda time')).toHaveAttribute('datetime', '2027-01-12');
      expect((await csv(page)).trim().split('\r\n').slice(1)).toEqual(lines);
    }
    if (fixture === 'H8') await expect(page.locator('#result-tiles li').first()).toContainText('7 jobs70 min estimated');
    await print(page);
    await expect(page.locator('.cc-job')).toHaveCount(all.length);
    if (fixture === 'H2') await expect(page.locator('.cc-job small')).toHaveText(['every week', 'every week']);
  });
}

test('H6 · no eligible member, ineligible fixed owner and no days block the edit in the dialog', async ({ page }) => {
  await open(page, URL);
  await fill(page, 'H6');
  const summary = page.locator('#editor #error-summary');
  await expect(summary).toBeFocused();
  await expect(summary).toContainText('at least one person who can do “T1”');
  await summary.locator('a').click();
  await expect(page.locator('[name=eligible]').first()).toBeFocused();
  await page.keyboard.press('Space');
  await page.click('#save-task');
  await expect(summary).toContainText('fixed owner who can do “T1”');
  await summary.locator('a').click();
  await expect(page.locator('#f-fixedMemberId')).toBeFocused();
  await page.selectOption('#f-fixedMemberId', '');
  await page.uncheck('[name=day][value="0"]');
  await page.click('#save-task');
  await expect(summary).toContainText('at least one day for “T1”');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-edit]').first()).toBeFocused();
  await expect(page.locator('#tasks')).toContainText('Wash dishes');
});

test('Local current week, explicit US Sunday, leap day, date limits and automatic fixed owners', async ({ browser }) => {
  const page = await browser.newPage({ locale: 'en-US', timezoneId: 'America/Los_Angeles' });
  await page.clock.setFixedTime('2028-02-29T00:15:00Z');
  await open(page, URL);
  await expect(page.locator('#f-weekStartsOn')).toHaveValue('6');
  await expect(page.locator('#f-startDate')).toHaveValue('2028-02-27');
  await page.fill('#f-startDate', '2028-02-29');
  await expect(page.locator('#adjusted')).toHaveText('The chart will start on Sunday 27 February 2028.');
  await page.check('[name=mode][value=fixed]');
  await submit(page);
  const first = await owners(page);
  expect(first).toHaveLength(9);
  await expect(page.locator('#grid thead th').nth(1)).toHaveText('Sun 27');
  await expect(page.locator('[datetime="2028-02-29"]')).toHaveCount(2);
  await page.selectOption('#week', '3');
  expect(await owners(page)).toEqual(first);
  await expect(page.locator('#grid tbody th')).toHaveText([/fixed/, /fixed/, /fixed/]);
  await page.fill('#f-startDate', '9999-12-31');
  await submit(page);
  await expect(page.locator('#error-summary')).toContainText('9999');
  await page.fill('#f-startDate', '');
  await submit(page);
  await expect(page.locator('#f-startDate')).toHaveAttribute('aria-invalid', 'true');
  await page.close();
});

test('F5/F6 · member and task identity, eligible order, removal, repair, reset and stale shortcuts', async ({ page }) => {
  await generate(page, 'H2');
  await page.fill('#f-members-2-name', 'Charlie');
  await expect(page.locator('#result-stale')).toBeVisible();
  await expect(page.locator('#result-export button:enabled')).toHaveCount(0);
  await expect(page.locator('#filters select:enabled')).toHaveCount(0);
  await print(page);
  await expect(page.locator('[data-print-root]')).toContainText('out of date');
  await expect(page.locator('.cc-sheet')).toHaveCount(0);
  await submit(page);
  expect(await owners(page)).toEqual(['Charlie', 'B']);
  await page.locator('[data-row-remove]').last().click();
  await expect(page.locator('#confirm-body')).toContainText('T1');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-row]')).toHaveCount(3);
  await page.locator('[data-row-remove]').last().click();
  await confirm(page);
  await submit(page);
  await expect(page.locator('#error-summary')).toContainText('take over');
  await page.click('#error-summary a');
  await page.keyboard.press('Enter');
  await page.click('#save-task');
  await submit(page);
  expect(await owners(page)).toEqual(['A', 'B']);
  await page.locator('[data-remove]').first().click();
  await confirm(page);
  await submit(page);
  expect(await owners(page)).toEqual(['B']);
  await page.click('[data-action=reset]');
  await confirm(page);
  await expect(page.locator('#result')).toBeHidden();
  await expect(page.locator('#tasks li')).toHaveCount(3);
  await expect(page.locator('#f-members-0-name')).toBeFocused();
  await submit(page);
  expect((await owners(page))[0]).toBe('Person 1');
});

test('Rooms, partial times, strict minutes and duplicates preserve the draft', async ({ page }) => {
  await generate(page, { people: ['Mel', 'Kai'], weeks: 1, tasks: [{ title: 'Sweep', room: 'Hall', minutes: '' }, { title: 'Sweep', room: 'Kitchen' }] });
  await expect(page.locator('#result-warnings')).toContainText('7 jobs have no estimate');
  await expect(page.locator('#agenda')).toContainText('Hall · Time unknown');
  await editFirst(page);
  for (const minutes of ['0', '481', '1e2', '1.5']) {
    await page.fill('#f-estimatedMinutes', minutes);
    await page.click('#save-task');
    await expect(page.locator('#f-estimatedMinutes')).toHaveAttribute('aria-invalid', 'true');
  }
  await page.fill('#f-estimatedMinutes', '10');
  await page.fill('#f-room', 'Kitchen');
  await page.click('#save-task');
  await expect(page.locator('#error-summary')).toContainText('already appears');
  await print(page);
  await expect(page.locator('[data-print-root]')).toContainText('out of date');
  await page.click('#cancel');
  await expect(page.locator('[data-action=csv]')).toBeEnabled();
  await expect(page.locator('#tasks')).toContainText('Hall');
});

test('F7/F8/F12 · hostile labels, private requests, formula safety, generic owners and download failure', async ({ page, context }) => {
  const requests = [], errors = [];
  page.on('request', r => requests.push([r.url(), r.method(), r.postData()]));
  page.on('pageerror', e => errors.push(e.message));
  await open(page, URL);
  await page.waitForLoadState('networkidle');
  const before = requests.length;
  const state = () => page.evaluate(() => ({
    local: { ...localStorage }, session: { ...sessionStorage }, url: location.href,
    head: document.head.textContent, title: document.title
  }));
  const initial = await state();
  const cookies = await context.cookies();
  const title = '=PrivateCanary<img>, "abc"';
  await fill(page, { people: ['+PrivateCanary', 'Jill'], weeks: 1,
    tasks: [{ title, days: [0], room: '-PrivateCanary', category: '@PrivateCanary' }] });
  await submit(page);
  await expect(page.locator('#agenda')).toContainText(title);
  await expect(page.locator('#agenda img')).toHaveCount(0);
  const header = '\uFEFFDate,Task,Room,Category,Assignee,Estimated minutes\r\n';
  const named = header + '2027-01-04,"\'=PrivateCanary<img>, ""abc""",\'-PrivateCanary,\'@PrivateCanary,\'+PrivateCanary,10\r\n';
  expect(await csv(page)).toBe(named);
  await page.check('[value=generic]');
  await print(page);
  await expect(page.locator('.cc-sheet')).not.toContainText('+PrivateCanary');
  await expect(page.locator('.cc-table img')).toHaveCount(0);
  expect(await csv(page)).toBe(named.replace("'+PrivateCanary", 'Person 1'));
  await page.evaluate(() => { URL.createObjectURL = () => { throw Error(); }; });
  await page.click('[data-action=csv]');
  await expect(page.locator('#copy-fallback')).toBeFocused();
  await page.uncheck('[value=generic]');
  await expect(page.locator('#copy-fallback')).toHaveValue('');
  await page.click('[data-action=csv]');
  await expect(page.locator('#copy-fallback')).toHaveValue(named.slice(1).replaceAll('\r\n', '\n'));
  await page.selectOption('#f-horizonWeeks', '2');
  await expect(page.locator('#copy-fallback')).toHaveValue('');
  await page.waitForLoadState('networkidle');
  expect(await state()).toEqual(initial);
  expect(await context.cookies()).toEqual(cookies);
  for (const [url, method, body] of requests.slice(before)) {
    expect([method, body]).toEqual(['GET', null]);
    expect(decodeURIComponent(url)).not.toMatch(/PrivateCanary/);
    if (!url.startsWith('blob:')) {
      expect(url.startsWith(DEV)).toBeTruthy();
      expect(url.slice(DEV.length)).toMatch(/^\/(css|images)\/[^?]+$/);
    }
  }
  expect(requests.filter(([url]) => url.includes('/js/core/')).every(([url]) => url.includes('/household/'))).toBeTruthy();
  expect(errors).toEqual([]);
});

test('F13 · education and example available without JavaScript', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await open(page, URL);
  await expect(page.locator('#workspace')).toBeHidden();
  await expect(page.locator('.notice--noscript')).toContainText('JavaScript');
  await expect(page.locator('[data-region=example]')).toContainText('70 minutes');
  await open(page, guide);
  await expect(page.locator('.example')).toContainText('Leah');
  await page.close();
});

test('F15 · limits retain text for correction, duplicate names target the right field', async ({ page }) => {
  await open(page, URL);
  await page.click('[data-row-add]');
  await page.fill('#f-members-1-name', 'person 1');
  await submit(page);
  await page.click('#error-summary a');
  await expect(page.locator('#f-members-1-name')).toBeFocused();
  await page.fill('#f-members-1-name', 'X'.repeat(41));
  await submit(page);
  await expect(page.locator('#error-summary')).toContainText('40 characters');
  await page.fill('#f-members-1-name', 'X'.repeat(40));
  await page.click('#add-task');
  await page.check('[name=day][value="3"]');
  for (const [field, n] of [['title', 100], ['category', 60], ['room', 40]]) {
    const input = page.locator('#f-' + field);
    await input.fill('W'.repeat(n + 1));
    await page.click('#save-task');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveValue('W'.repeat(n + 1));
    await input.fill('W'.repeat(n));
  }
  await page.click('#save-task');
  await submit(page);
  await print(page);
  await expect(page.locator('.cc-sheet').first()).toContainText('W'.repeat(100));
  await expect(page.locator('.cc-key').first()).toContainText('X'.repeat(40));
});

test('F10 · keyboard through the editor, grid, result and controls', async ({ page }) => {
  await open(page, URL);
  await page.locator('#f-members-0-name').focus();
  await page.keyboard.type('Sasha');
  await expect(page.locator('#f-members-0-name')).toHaveValue('Sasha');
  await page.locator('[data-edit]').first().focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#f-title')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await expect(page.locator('[name=day]').first()).not.toBeChecked();
  await page.locator('#f-fixedMemberId').focus();
  await page.keyboard.press('ArrowDown');
  await page.locator('#save-task').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-edit]').first()).toBeFocused();
  await page.locator('[type=submit]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#result-title')).toBeFocused();
  await expect(page.locator('#grid-view')).toHaveAttribute('open', '');
  await page.locator('#grid-view summary').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#grid')).toBeHidden();
  await expect(page.locator('#agenda li')).toHaveCount(8);
});

for (const width of [320, 1280]) {
  test('F10 · axe at ' + width + 'px, draft, editor, validation, result, stale, reset and guide', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width, height: 820 });
    const scan = async state => expect(await axeViolations(page), state).toEqual([]);
    await open(page, URL);
    await scan('starter');
    await editFirst(page);
    await scan('editor');
    await page.fill('#f-estimatedMinutes', '0');
    await page.click('#save-task');
    await scan('editor validation');
    await page.click('#cancel');
    await page.fill('#f-members-1-name', '');
    await submit(page);
    await scan('form validation');
    await page.fill('#f-members-1-name', 'Ali');
    await submit(page);
    await scan('result');
    if (width === 320) await page.click('#grid-view summary');
    await scan('open chart');
    await page.fill('#f-members-1-name', 'Alia');
    await scan('stale');
    await page.click('[data-action=reset]');
    await scan('confirm');
    await confirm(page);
    await open(page, guide);
    await scan('guide');
  });
}

test('F10 · narrow, 400% equivalent and enlarged text, open table stays in scroll region', async ({ page }) => {
  await generate(page, { people: ['Namita', 'B'.repeat(40)], tasks: [{ title: 'W'.repeat(100), room: 'K'.repeat(40) }] });
  for (const [width, size] of [[320, 100], [375, 100], [320, 200], [768, 200], [1280, 200]]) {
    await page.setViewportSize({ width, height: 800 });
    await page.evaluate(size => { document.documentElement.style.fontSize = size + '%'; }, size);
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(await overflow(), width + 'px result').toBeLessThanOrEqual(1);
    await editFirst(page);
    expect(await overflow(), width + 'px edit').toBeLessThanOrEqual(1);
    await page.click('#cancel');
  }
});

for (const [fixture, pages, boxes] of [['mixed', 4, 60], ['long', 4, 72], ['maximum', 15, 100]]) {
  test('F11 · ' + fixture + ' landscape sheets on A4 and Letter, colour, ink and economy', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Chromium PDF output');
    test.setTimeout(60000);
    await generate(page, fixture);
    if (fixture === 'maximum') {
      await expect(page.locator('[data-row-add]')).toBeDisabled();
      await expect(page.locator('#add-task')).toBeDisabled();
      await expect(page.locator('#limit')).toBeVisible();
      await page.check('[value=generic]');
    }
    for (const mode of ['colour', 'ink', 'economy']) {
      await page.check(mode === 'ink' ? '[value=ink]' : '[value=colour]');
      if (mode === 'economy') await page.addStyleTag({ content: '* { print-color-adjust: economy !important; -webkit-print-color-adjust: economy !important; }' });
      for (const format of ['A4', 'Letter']) {
        const pdf = (await page.pdf({ format, printBackground: mode !== 'economy' })).toString('latin1');
        expect(pdf.match(/\/Type\s*\/Page\b/g), mode + ' ' + format).toHaveLength(pages);
        const [, width, height] = pdf.match(/\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)\]/);
        expect(Number(width)).toBeGreaterThan(Number(height));
      }
    }
    await page.setViewportSize({ width: 965, height: 740 });
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.cc-key')).toHaveCount(pages);
    await expect(page.locator('.cc-roomy')).toHaveCount(fixture === 'mixed' ? pages : 0);
    await expect(page.locator('.cc-symbols')).toHaveCount(pages);
    await expect(page.locator('.cc-table .p-cb')).toHaveCount(boxes);
    await expect(page.locator('.p-endnote').first()).toContainText('equalizeapp.com' + URL);
    await expect(page.locator('#main')).toBeHidden();
    const issues = await page.locator('.cc-sheet *').evaluateAll(nodes => nodes.filter(el =>
      el.checkVisibility() && el.clientWidth && (el.scrollWidth > el.clientWidth + 2 ||
        [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < 9.99))
      .map(el => el.className));
    expect(issues).toEqual([]);
    if (fixture === 'mixed') await expect(page.locator('.cc-key').first()).toContainText('Priya10 jobs · 85 min');
    if (fixture === 'maximum') await expect(page.locator('.print-root')).not.toContainText('Housemate');
  });
}
