'use strict';
const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const { DEV, open, submit } = require('../helpers/site.cjs');

const tool = '/tools/household-chores-checklist/';
const guide = '/guides/how-to-make-a-household-chores-list/';
const print = page => page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
const ticks = '#checklist input';
const confirm = '[data-confirm="yes"]';

async function add(page, title, category = 'Other', note = '') {
  await page.click('#add-task');
  await page.fill('#f-title', title);
  await page.fill('#f-category', category);
  await page.fill('#f-note', note);
  await page.click('#save-task');
}

async function edit(page, id) {
  const button = page.locator('#edit-' + id);
  if (!await button.isVisible()) await button.locator('xpath=ancestor::details/summary').click();
  await button.click();
}

test('preview is noindex, uses canonical URLs and stays out of production discovery', async ({ page, request }) => {
  for (const url of [tool, guide]) {
    await open(page, url);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://equalizeapp.com' + url);
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
    const counterpart = url === tool ? guide : tool;
    await expect(page.locator('main a[href="' + counterpart + '"]')).toHaveCount(0);
    expect((await request.get(url)).status()).toBe(404);
    expect(await (await request.get('/sitemap.xml')).text()).not.toContain(url);
  }
});

test('the starter is prominent and both app sections lead with household benefits', async ({ page }) => {
  for (const url of [tool, guide]) {
    await open(page, url);
    const app = page.locator('#get-equalize');
    await expect(app.getByRole('heading')).toContainText('Share the chores');
    await expect(app.getByRole('listitem').first()).toContainText('Assign chores');
    await expect(app.locator('.appsec__fine')).toContainText('separate subscription');
    await expect(app.locator('[data-store]')).toHaveCount(2);
    if (url === tool) {
      await expect(page.locator('#essentials')).toHaveClass(/\bbtn-primary\b/);
      await expect(page.locator('#add-task')).not.toHaveClass(/\bbtn-primary\b/);
      await expect(page.locator('#workspace button[type=submit]')).toHaveText('Build checklist');
      await expect(page.locator('[data-region=bridge]')).toBeHidden();
    }
  }
  await open(page, '/dev/tools/fixture-split/');
  await expect(page.locator('#get-equalize')).not.toContainText('Share the chores');
});

test('K1, F5: essentials union keeps edits, no-op saves and unchanged presets keep ticks', async ({ page }) => {
  await open(page, tool);
  await page.click('#essentials');
  await page.click('#essentials');
  await expect(page.locator('#selected-count')).toHaveText('12 tasks');
  await submit(page);
  await expect(page.locator(ticks)).toHaveCount(12);
  await expect(page.locator('#checklist')).toContainText('Clean bathroom');
  await page.check('#checklist [value=catalogue-kitchen-1]');
  await edit(page, 'catalogue-kitchen-1');
  await page.fill('#f-title', 'Empty dishwasher');
  await page.fill('#f-category', 'After dinner');
  await page.click('#save-task');
  await expect(page.locator('#result-stale')).toBeVisible();
  await expect(page.locator('[data-action=csv]')).toBeDisabled();
  await expect(page.locator('[data-action=print]')).toBeDisabled();
  await expect(page.locator(ticks).first()).toBeDisabled();
  await print(page);
  await expect(page.locator('.print-root')).toContainText('out of date');
  await expect(page.locator('.p-task')).toHaveCount(0);
  await page.click('#essentials');
  await submit(page);
  await expect(page.locator('#checklist')).toContainText('After dinner');
  await expect(page.getByRole('checkbox', { name: 'Empty dishwasher' })).toBeChecked();
  await page.click('#essentials');
  await edit(page, 'catalogue-kitchen-1');
  await page.click('#save-task');
  await expect(page.locator('[data-action=print]')).toBeEnabled();
  await expect(page.locator('#progress')).toHaveText('1 of 12');
  await page.click('#reset-ticks');
  await page.click('#suggestions [value=catalogue-kitchen-1]');
  await page.keyboard.press('Escape');
  await expect(page.locator('#suggestions [value=catalogue-kitchen-1]')).toBeChecked();
});

test('K2, K5–8: full selection, hidden matches, regroup, print preferences and both resets', async ({ page }) => {
  await open(page, tool);
  await submit(page);
  await expect(page.locator('#error-summary')).toContainText('at least one task');
  await page.check('#suggestions [value=catalogue-kitchen-1]');
  await page.fill('#f-search', 'review household bills');
  await page.check('#suggestions input');
  await add(page, 'Water the herbs', 'Garden', 'Mint and thyme');
  await submit(page);
  await expect(page.locator(ticks)).toHaveCount(3);
  await page.check('#checklist [value=catalogue-admin-1]');
  await page.fill('#f-search', 'missing');
  await expect(page.locator('#suggestions input')).toHaveCount(0);
  await page.check('[value=room]');
  await expect(page.locator('#progress')).toHaveText('1 of 3');
  await expect(page.locator('#checklist [value=catalogue-admin-1]')).toBeChecked();
  await expect(page.locator('#checklist h3')).toHaveText('No room');
  await print(page);
  await expect(page.locator('.p-task .p-cb')).toHaveCount(3);
  await expect(page.locator('.p-cb--done')).toHaveCount(0);
  await expect(page.locator('.p-extra .p-blank')).toHaveCount(6);
  await expect(page.locator('.print-root')).toContainText('Mint and thyme');
  await page.check('[value=ticks]');
  await page.uncheck('[value=lines]');
  await page.evaluate(() => { window.print = () => { window.printRequested = true; }; });
  await page.click('[data-action=print]');
  expect(await page.evaluate(() => window.printRequested)).toBe(true);
  await expect(page.locator('.p-cb--done')).toHaveCount(1);
  await expect(page.locator('.p-blank')).toHaveCount(0);
  await page.click('#reset-ticks');
  await expect(page.locator('#progress')).toHaveText('0 of 3');
  await expect(page.locator(ticks)).toHaveCount(3);
  await page.click('[data-action=reset]');
  await page.click(confirm);
  await expect(page.locator('#selected-count')).toHaveText('0 tasks');
  await expect(page.locator('#result')).toBeHidden();
  await expect(page.locator('[value=ticks]')).not.toBeChecked();
  await expect(page.locator('[value=lines]')).toBeChecked();
  await expect(page.locator('body')).not.toContainText('Mint and thyme');
  await print(page);
  await expect(page.locator('.p-task')).toHaveCount(0);
});

test('K3–4: normalised duplicate, two bathrooms, rename, copy lineage and group deletion', async ({ page }) => {
  await open(page, tool);
  await page.fill('#f-search', 'mirror');
  await page.check('#suggestions input');
  await add(page, ' clean   MIRROR ');
  await expect(page.locator('#editor #error-summary')).toBeFocused();
  await page.click('#error-summary a');
  await expect(page.locator('#f-title')).toBeFocused();
  await page.click('#cancel');
  await edit(page, 'catalogue-bathroom-4');
  await page.selectOption('#f-room', 'new');
  await page.fill('#f-roomName', 'Upstairs');
  await page.click('#save-task');
  await edit(page, 'catalogue-bathroom-4');
  await page.click('#copy-task');
  await page.fill('#f-roomName', 'UPSTAIRS');
  await page.click('#save-task');
  await expect(page.locator('#f-roomName')).toHaveAttribute('aria-invalid', 'true');
  await page.fill('#f-roomName', 'Downstairs');
  await page.click('#save-task');
  await page.check('[value=room]');
  await submit(page);
  await expect(page.locator(ticks)).toHaveCount(2);
  await page.getByRole('checkbox', { name: /Clean mirror.*Downstairs/ }).check();
  const copy = await page.locator(ticks + ':checked').inputValue();
  await edit(page, copy);
  await page.fill('#f-roomName', 'Guest bathroom');
  await page.click('#save-task');
  await submit(page);
  await expect(page.getByRole('checkbox', { name: /Clean mirror.*Guest bathroom/ })).toBeChecked();
  await edit(page, 'catalogue-bathroom-4');
  await page.click('#remove-task');
  await page.click(confirm);
  await edit(page, copy);
  await page.selectOption('#f-room', '');
  await page.click('#save-task');
  await expect(page.locator('#suggestions input')).toBeChecked();
  await page.click('#all');
  await submit(page);
  await expect(page.locator('#progress')).toHaveText('1 of 49');
  await page.check('[value=category]');
  const bathroom = page.locator('#preview details').filter({ hasText: 'Clean mirror' });
  if (!await bathroom.locator('button').first().isVisible()) await bathroom.locator('summary').click();
  await bathroom.getByText('Remove group').click();
  await page.click(confirm);
  await submit(page);
  await expect(page.locator('#progress')).toHaveText('0 of 43');
});

test('F7–9, F12: private session, literal text, complete safe CSV and fallback', async ({ page, context }) => {
  const requests = [];
  const errors = [];
  page.on('request', r => requests.push([r.url(), r.method(), r.postData()]));
  page.on('pageerror', err => errors.push(err.message));
  await open(page, tool);
  await page.waitForLoadState('networkidle');
  const before = requests.length;
  const snapshot = () => page.evaluate(async () => ({
    local: { ...localStorage }, session: { ...sessionStorage }, cookie: document.cookie,
    db: indexedDB.databases ? await indexedDB.databases() : [], history: history.state,
    title: document.title, url: location.href, meta: [...document.querySelectorAll('meta')].map(m => m.content)
  }));
  const initial = await snapshot();
  const cookies = await context.cookies();
  await page.check('#suggestions input[value=catalogue-kitchen-1]');
  await page.fill('#f-search', 'PrivateCanary');
  await add(page, '=PrivateCanary<img>', '@PrivateCanary', '  +Café, "abc"\nsecond');
  await submit(page);
  await page.check('#checklist input[value^=task-]');
  await expect(page.locator('#checklist')).toContainText('=PrivateCanary<img>');
  await expect(page.locator('#checklist img')).toHaveCount(0);
  await print(page);
  await expect(page.locator('.p-task img')).toHaveCount(0);
  const download = page.waitForEvent('download');
  await page.click('[data-action=csv]');
  const csv = await download;
  expect(csv.suggestedFilename()).toBe('household-chores.csv');
  const text = readFileSync(await csv.path(), 'utf8');
  expect(text).toBe(`\uFEFFCategory,Room,Task,Note,Completed\r\nKitchen,,Wash dishes,,No\r\n'@PrivateCanary,,'=PrivateCanary<img>,"'+Café, ""abc""\nsecond",Yes\r\n`);
  await page.evaluate(() => { URL.createObjectURL = () => { throw Error(); }; });
  await page.click('[data-action=csv]');
  await expect(page.locator('#copy-fallback')).toHaveValue(text.slice(1).replaceAll('\r\n', '\n'));
  await page.click('#reset-ticks');
  await expect(page.locator('#copy-fallback')).toHaveValue('');
  await page.waitForLoadState('networkidle');
  expect(await snapshot()).toEqual(initial);
  expect(await context.cookies()).toEqual(cookies);
  expect(requests.filter(r => /PrivateCanary/.test(decodeURIComponent(r.join(' '))))).toEqual([]);
  for (const [url, method] of requests.slice(before)) {
    expect(method).toBe('GET');
    if (!url.startsWith('blob:')) {
      expect(new URL(url).origin).toBe(DEV);
      expect(url.slice(DEV.length)).toMatch(/^\/(css|images)\/[^?]+$/);
    }
  }
  expect(errors).toEqual([]);
});

test('F15: long input is retained for correction and never silently truncated', async ({ page }) => {
  await open(page, tool);
  await add(page, 'W'.repeat(101), 'C'.repeat(61), 'N'.repeat(241));
  for (const [field, n] of [['title', 100], ['category', 60], ['note', 240]]) {
    const input = page.locator('#f-' + field);
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    expect((await input.inputValue()).length).toBe(n + 1);
    await input.fill((await input.inputValue()).slice(1));
    await page.click('#save-task');
  }
  await submit(page);
  await print(page);
  await expect(page.locator('.p-task')).toContainText('N'.repeat(240));
});

for (const size of [15, 49]) {
  test('F11: Direction B, ' + size + ' tasks, both paper sizes and modes', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'page.pdf() requires Chromium');
    await open(page, tool);
    await page.click(size === 15 ? '#essentials' : '#all');
    if (size === 15) {
      await add(page, 'Descale the kettle', 'Kitchen', 'Once a month, with white vinegar');
      await add(page, 'Check smoke alarms', 'Household administration', 'Press the test button on each alarm');
      await add(page, 'Feed the sourdough starter', 'Food & shopping');
      await page.click('.more summary');
      await page.fill('#f-household', 'Maple Court, Flat 4');
    }
    await submit(page);
    for (const mode of ['colour', 'ink', 'economy']) {
      await page.check(mode === 'ink' ? '[value=ink]' : '[value=colour]');
      if (mode === 'economy') {
        await page.addStyleTag({ content: '* { print-color-adjust: economy !important; -webkit-print-color-adjust: economy !important; }' });
      }
      for (const format of ['A4', 'Letter']) {
        const pdf = await page.pdf({ format, printBackground: mode !== 'economy' });
        const pages = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g);
        expect(pages, mode + ' ' + format).toHaveLength(size === 15 ? 1 : 2);
      }
    }
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.p-task')).toHaveCount(size);
    await expect(page.locator('.p-extra .p-blank')).toHaveCount(size === 15 ? 6 : 20);
    await expect(page.locator('.p-endnote')).toContainText('equalizeapp.com' + tool);
    await expect(page.locator('.p-endnote')).toContainText('Entries were processed in your browser.');
    await expect(page.locator('#main')).toBeHidden();
    await expect(page.locator('header.site-header')).toBeHidden();
    const visible = await page.locator('body').innerText();
    expect(visible).not.toMatch(/App Store|Google Play|free trial|Download CSV/);
    if (size === 15) expect(visible).toContain('Maple Court, Flat 4');
    const tooSmall = await page.locator('.print-root *').evaluateAll(nodes => nodes
      .filter(el => [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
        && el.checkVisibility() && parseFloat(getComputedStyle(el).fontSize) < 9.99)
      .map(el => el.className));
    expect(tooSmall).toEqual([]);
  });
}

test.describe('Checklist accessibility', () => {
  const { axeViolations } = require('../helpers/axe.cjs');
  const tick = '#result-breakdown input[type="checkbox"]';
  const build = '#workspace button[type="submit"]';

  for (const width of [320, 1280]) {
    test(`axe at ${width}px through the checklist journey`, async ({ page }) => {
      test.setTimeout(60000);
      const scan = async state => expect(await axeViolations(page), state).toEqual([]);
      await page.setViewportSize({ width, height: 900 });
      await open(page, tool);
      await expect(page.locator('#workspace')).toBeVisible();
      await scan('empty');
      await submit(page);
      await expect(page.locator('#error-summary')).toBeFocused();
      await scan('error');
      await page.click('#essentials');
      await scan('editing');
      await submit(page);
      await expect(page.locator('#result-title')).toBeFocused();
      await scan('result');
      await page.click('#add-task');
      await expect(page.locator('#f-title')).toBeFocused();
      await scan('editor');
      await page.click('#save-task');
      await expect(page.locator('#editor #error-summary')).toBeFocused();
      await scan('editor error');
      await page.locator('#editor #error-summary a').first().press('Enter');
      await expect(page.locator('#f-title')).toBeFocused();
      await expect(page.locator('#f-title')).toHaveAttribute('aria-invalid', 'true');
      await page.fill('#f-title', 'Collect post');
      await page.click('#save-task');
      await expect(page.locator('#result-stale')).toBeVisible();
      await scan('stale');
      await page.click('[data-action="reset"]');
      await expect(page.locator('#confirm-dialog')).toBeVisible();
      await scan('confirmation');
    });

    test(`guide passes axe at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, guide);
      expect(await axeViolations(page)).toEqual([]);
    });
  }

  test('keyboard error recovery, add, tick and cancel reset keep focus', async ({ page }) => {
    await open(page, tool);
    await page.locator(build).press('Enter');
    await expect(page.locator('#error-summary')).toBeFocused();
    await page.locator('#error-summary a').first().press('Enter');
    await expect(page.locator('#f-search')).toBeFocused();
    await page.locator('#add-task').press('Enter');
    await expect(page.locator('#f-title')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('#add-task')).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.type('Feed cat');
    await page.locator('#save-task').press('Enter');
    await page.locator(build).press('Enter');
    await expect(page.locator('#result-title')).toBeFocused();
    const task = page.locator(tick);
    await expect(task).toHaveAccessibleName(/Feed cat/);
    await task.press('Space');
    await expect(task).toBeChecked();
    await expect(task).toBeFocused();
    await expect(page.locator('#announcer')).toContainText('1');
    const reset = page.locator('[data-action="reset"]');
    await reset.press('Enter');
    await expect(page.locator('#confirm-dialog [data-confirm="no"]')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(reset).toBeFocused();
    await expect(task).toBeChecked();
  });

  for (const url of [tool, guide]) {
    test(`no horizontal overflow or clipping on ${url}`, async ({ page }) => {
      await open(page, url);
      if (url === tool) {
        await page.click('#essentials');
        await page.click('#add-task');
        await page.fill('#f-title', 'W'.repeat(100));
        await page.fill('#f-category', 'W'.repeat(60));
        await page.fill('#f-note', 'W'.repeat(240));
        await page.click('#save-task');
        await submit(page);
        await expect(page.locator(tick)).toHaveCount(13);
      }
      const check = async width => {
        await page.setViewportSize({ width, height: 900 });
        await page.waitForFunction(w => innerWidth === w, width);
        const issues = await page.evaluate(() => {
          const root = document.documentElement;
          const found = root.scrollWidth > root.clientWidth + 1 ? ['page'] : [];
          for (const el of document.querySelectorAll('main .btn, main .check, main .rcard, main .tile__value, dialog[open]')) {
            if (el.clientWidth && el.scrollWidth > el.clientWidth + 1) found.push(el.id || el.className);
          }
          return found;
        });
        expect(issues, width + 'px').toEqual([]);
      };
      for (const width of [320, 375, 768, 1024, 1280]) await check(width);
      const resize = await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
      for (const width of [768, 1280]) await check(width);
      await resize.evaluate(el => el.remove());
      await page.addStyleTag({ content: '* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; } p { margin-bottom: 2em !important; }' });
      for (const width of [320, 1280]) await check(width);
    });
  }

  test.describe('No JavaScript', () => {
    test.use({ javaScriptEnabled: false });
    test('static education and guide work without exposing inactive controls', async ({ page }) => {
      await open(page, tool);
      await expect(page.locator('.notice--noscript')).toContainText('JavaScript');
      await expect(page.locator('#workspace')).toBeHidden();
      await expect(page.locator('#result')).toBeHidden();
      for (const region of ['method', 'example', 'faqs']) {
        await expect(page.locator(`[data-region="${region}"] h2`)).toBeVisible();
      }
      const faq = page.locator('[data-region="faqs"] details').first();
      await faq.locator('summary').click();
      await expect(faq).toHaveAttribute('open', '');
      await open(page, guide);
      await expect(page.locator('[data-region="keypoints"]')).toBeVisible();
      await expect(page.locator('[data-region="body"] h2').first()).toBeVisible();
    });
  });
});
