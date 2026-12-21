'use strict';

const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const { DEV, open, submit } = require('../helpers/site.cjs');
const { axeViolations } = require('../helpers/axe.cjs');
const { URL: tool, GUIDE, SCENARIOS, fill, add } = require('./printable-shopping-list.scenarios.cjs');

const boxes = '#shopping input';
const yes = '[data-confirm="yes"]';
const print = page => page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
async function edit(page, id) {
  const button = page.locator('#edit-' + id);
  if (!await button.isVisible()) await button.locator('xpath=ancestor::details/summary').click();
  await button.click();
}
async function manage(page, id = '') {
  await page.click('#manage');
  if (id) await page.selectOption('#f-group', id);
}
async function csv(page) {
  const download = page.waitForEvent('download');
  await page.click('[data-action=csv]');
  const result = await download;
  expect(result.suggestedFilename()).toBe('shopping-list.csv');
  return readFileSync(await result.path(), 'utf8');
}

test('S01, X01: narrow catalogue, quick choices, alias and page controls', async ({ page }) => {
  const scripts = [];
  page.on('request', r => { if (r.resourceType() === 'script') scripts.push(new URL(r.url()).pathname); });
  await open(page, tool);
  await expect(page.locator('#count')).toHaveText('0 items');
  await expect(page.locator('h1')).toHaveText('Printable shopping list');
  await expect(page).toHaveTitle('Printable Shopping List Generator | Equalize');
  expect(scripts.filter(path => path.startsWith('/js/core/batch2/')).sort()).toEqual(
    ['catalogue-validation', 'contract', 'shopping-catalogue', 'shopping'].map(name => '/js/core/batch2/' + name + '.mjs'));
  expect(scripts.some(path => path.includes('/money/'))).toBe(false);
  await expect(page.locator('#quick button')).toHaveCount(9);
  const discovery = page.locator('#browse summary');
  await expect(discovery).toBeVisible();
  await expect(discovery).toContainText('Search 207 items');
  await expect(discovery).toContainText('starter list');
  await expect(page.locator('#f-search')).toBeHidden();
  expect(await discovery.evaluate(el => el.getBoundingClientRect().bottom <=
    document.querySelector('#quick').getBoundingClientRect().top)).toBe(true);
  await discovery.press('Enter');
  for (const id of ['f-search', 'fresh-essentials', 'pantry-basics']) {
    await expect(page.locator('#' + id)).toBeVisible();
  }
  await expect(page.locator('#matches')).toContainText('207');
  await page.click('#next');
  await expect(page.locator('#suggestions button').first()).toBeFocused();
  await expect(page.locator('#matches')).toContainText('9–16');
  await page.click('#previous');
  for (const [alias, found] of [['DIAPER', 'Nappies'], ['  dog   food ', 'Pet food']]) {
    await page.fill('#f-search', alias);
    await expect(page.locator('#suggestions')).toContainText(found + ' · Household');
  }
  await page.fill('#f-search', 'no-result-for-this');
  await expect(page.locator('#matches')).toContainText('No matches');
  await expect(page.locator('#count')).toHaveText('0 items');
});

test('weekly shop: compact rows, balanced desktop columns and one continuous mobile reading order', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, tool);
  await fill(page, SCENARIOS.weekly);
  await submit(page);
  const shopping = page.locator('#shopping');
  await expect(shopping.locator('h3')).toHaveText([
    'Produce', 'Bakery', 'Dairy, eggs and alternatives', 'Pantry', 'Frozen', 'Household'
  ]);
  const dairy = shopping.locator('section').filter({ hasText: 'Dairy, eggs and alternatives' });
  await expect(dairy.getByRole('checkbox').first()).toHaveAccessibleName(/Eggs/);
  await expect(dairy.getByRole('checkbox').last()).toHaveAccessibleName(/Milk/);
  await expect(shopping.getByRole('checkbox', { name: /Fish fingers.*1 box.*Frozen/ })).toHaveCount(1);
  const order = await shopping.locator('input').evaluateAll(nodes => nodes.map(node => node.value));
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const groups = await shopping.locator('section').evaluateAll(sections => sections.map(section => {
      const { x, top, bottom } = section.getBoundingClientRect();
      const list = section.querySelector('ul');
      const gap = parseFloat(getComputedStyle(list).rowGap);
      const boxes = [...list.querySelectorAll('label')].map(el => el.getBoundingClientRect());
      return { x, top, bottom, gap, spaces: boxes.slice(1).map((box, i) => box.top - boxes[i].bottom) };
    }));
    // In particular, Eggs and Milk must be separated by the list gap
    // alone, even with an eight-item category in the neighbouring column.
    expect(groups[2].spaces).toHaveLength(1);
    for (const group of groups) {
      for (const space of group.spaces) {
        expect(space).toBeLessThanOrEqual(12);
        expect(Math.abs(space - group.gap)).toBeLessThanOrEqual(1);
      }
    }
    if (width === 1280) {
      expect(groups[3].x).toBeGreaterThan(groups[0].x);
      expect(groups[3].top).toBeCloseTo(groups[0].top);
      expect(Math.abs(groups[2].bottom - groups[5].bottom)).toBeLessThan(150);
    } else {
      for (const [i, group] of groups.entries()) {
        expect(group.x).toBeCloseTo(groups[0].x);
        // Firefox can report a shared edge a fraction of a device pixel apart.
        if (i) expect(group.top).toBeGreaterThanOrEqual(groups[i - 1].bottom - 0.01);
      }
    }
    expect(await shopping.locator('input').evaluateAll(nodes => nodes.map(node => node.value))).toEqual(order);
  }
});

test('S02, F5–6: applying a starter again after moving and renaming keeps identity, quantity and tick', async ({ page }) => {
  const scenario = SCENARIOS.S02;
  await open(page, tool);
  await fill(page, scenario);
  await submit(page);
  await page.check('#shopping [value=task-2]');
  await edit(page, 'task-2');
  await page.fill('#f-edit-title', 'Ravioli');
  await page.fill('#f-edit-quantity', '2 × 250 g');
  await page.selectOption('#f-edit-category', 'chilled');
  await page.click('#save');
  await expect(page.locator('#edit-task-2')).toBeFocused();
  for (const selector of ['[data-action=print]', '[data-action=csv]', '#shopping [value=task-2]']) {
    await expect(page.locator(selector)).toBeDisabled();
  }
  await print(page);
  await expect(page.locator('.print-root')).toContainText('out of date');
  await submit(page);
  await page.click('#browse summary');
  await page.fill('#f-search', scenario.alias);
  await expect(page.locator('#suggestions')).toContainText(scenario.match + ' · Produce');
  await page.click('#pantry-basics');
  await page.click('#pantry-basics');
  await expect(page.locator('#count')).toHaveText(scenario.total + ' items');
  await expect(page.locator('#shopping [value=task-2]')).toBeChecked();
  await expect(page.locator('#shopping section').first()).toContainText('Ravioli');
  await expect(page.locator('#shopping')).not.toContainText('Pasta');
  await expect(page.locator('#progress')).toHaveText('1 of 8');
  expect(await csv(page)).toContain('Chilled foods,Ravioli,2 × 250 g,Yes');
  await page.locator('#suggestions button').first().press('Enter');
  await expect(page.locator('#count')).toHaveText('9 items');
  await expect(page.locator('#result-stale')).toBeVisible();
});

test('S03: blank template before building and after edits excludes items, even with current ticks selected', async ({ page }) => {
  await open(page, tool);
  await page.evaluate(() => {
    window.print = () => {
      window.dispatchEvent(new Event('beforeprint'));
      window.dispatchEvent(new Event('afterprint'));
    };
  });
  await page.click('#paper summary');
  await page.click('#blank');
  await expect(page.locator('.shop-card')).toHaveCount(11);
  await expect(page.locator('.shop-line')).toHaveCount(38);
  await expect(page.locator('[data-action=csv]')).toBeDisabled();
  await expect(page.locator('#result')).toBeHidden();
  await fill(page, SCENARIOS.S03);
  await submit(page);
  await page.check('#shopping [value=task-1]');
  await print(page);
  await expect(page.locator('.shop-row')).toHaveCount(3);
  await expect(page.locator('.p-cb--done')).toHaveCount(0);
  await expect(page.locator('.print-root')).toContainText('2 loaves');
  await page.check('[value=ticks]');
  await page.click('[data-action=print]');
  await expect(page.locator('.p-cb--done')).toHaveCount(1);
  // A delayed beforeprint must not silently substitute the private list.
  await page.evaluate(() => { window.print = () => {}; });
  await page.click('#blank');
  await print(page);
  await expect(page.locator('.shop-row')).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  expect(await csv(page)).toBe('\uFEFFCategory,Item,Quantity,Completed\r\nProduce,Pears,4 ripe,No\r\nBakery,Bread,2 loaves,Yes\r\nOther,Bread,1 gluten-free,No\r\n');
  await manage(page, 'bakery');
  await page.fill('#f-name', 'Bread counter');
  await page.click('#save');
  await page.check('#blank-ink');
  await page.click('#blank');
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await expect(page.locator('.shop-card')).toHaveCount(11);
  await expect(page.locator('.print-root')).toContainText('Bread counter');
  await expect(page.locator('.print-root')).not.toContainText(/Pears|loaves|gluten-free/);
  await expect(page.locator('.shop-row, .p-cb--done')).toHaveCount(0);
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'ink');
  await print(page);
  await expect(page.locator('.print-root')).toContainText('out of date');
  await submit(page);
  await expect(page.locator('#shopping [value=task-1]')).toBeChecked();
});

test('S03: collision repair, explicit move, cancelled removal, permanent Other and future suggestions', async ({ page }) => {
  await open(page, tool);
  await fill(page, SCENARIOS.S03);
  await submit(page);
  await page.check('#shopping [value=task-1]');
  await manage(page, 'bakery');
  await expect(page.locator('#f-group option[value=other]')).toHaveCount(0);
  await page.click('#remove');
  await expect(page.locator('#editor #error-summary')).toContainText('Other already contains “Bread”');
  await page.click('#cancel');
  await edit(page, 'task-3');
  await page.fill('#f-edit-title', 'Rye bread');
  await page.click('#save');
  await manage(page, 'bakery');
  await page.click('#remove');
  await expect(page.locator('#confirm-body')).toContainText('Move 1 item to Other');
  await page.keyboard.press('Escape');
  await expect(page.locator('#remove')).toBeFocused();
  await page.click('#remove');
  await page.click(yes);
  await expect(page.locator('#f-category option[value=bakery]')).toHaveCount(0);
  await submit(page);
  expect(await csv(page)).toContain('Other,Bread,2 loaves,Yes\r\nOther,Rye bread,1 gluten-free,No');
  await page.click('#browse summary');
  await page.fill('#f-search', 'Bread');
  await expect(page.locator('#suggestions [data-source=shop-bakery-bread]')).toContainText('Other');
});

test('F5, F6: custom matches, NFC, duplicates and resetting ticks or the entire list', async ({ page }) => {
  await open(page, tool);
  await add(page, ['  pasta  ', 'pantry', '3 packs']);
  await submit(page);
  await page.check(boxes);
  await fill(page, SCENARIOS.S02);
  await submit(page);
  await expect(page.locator('#progress')).toHaveText('1 of 8');
  await expect(page.locator('#shopping')).toContainText('3 packs');
  await add(page, ['Pasta', 'pantry']);
  await expect(page.locator('#error-summary')).toContainText('already in this category');
  await page.fill('#f-title', 'Cafe\u0301');
  await submit(page);
  await expect(page.locator('#shopping')).toContainText('Café');
  await page.click('#untick');
  await page.click(yes);
  await expect(page.locator('#progress')).toHaveText('0 of 9');
  await page.check('#shopping [value=task-1]');
  await edit(page, 'task-1');
  await page.click('#remove');
  await page.click(yes);
  await page.click('#quick [data-source=shop-pantry-pasta]');
  await submit(page);
  await expect(page.locator('#shopping [value=task-1]')).toHaveCount(0);
  await expect(page.locator('#progress')).toHaveText('0 of 9');
  await page.check('[value=ticks]');
  await page.click('[data-action=reset]');
  await page.click(yes);
  await expect(page.locator('#count')).toHaveText('0 items');
  await expect(page.locator('#f-title')).toBeFocused();
  await expect(page.locator('body')).not.toContainText('Café');
  await expect(page.locator('[value=ticks]')).not.toBeChecked();
});

test('F7–9, F12, X01: no household data in requests, logs, metadata or storage, literal output and safe fallback', async ({ page, context }) => {
  const requests = [], logs = [];
  page.on('request', request => requests.push([request.url(), request.method(), request.postData()]));
  page.on('console', message => logs.push(message.text()));
  await page.addInitScript(() => {
    for (const [key, value] of [['globalPrivacyControl', true], ['doNotTrack', '1']]) {
      Object.defineProperty(navigator, key, { value, configurable: true });
    }
  });
  await open(page, tool);
  await page.waitForLoadState('networkidle');
  const before = requests.length;
  const state = () => page.evaluate(async () => ({
    local: { ...localStorage }, session: { ...sessionStorage }, db: indexedDB.databases ? await indexedDB.databases() : [],
    url: location.href, history: history.state, title: document.title, meta: [...document.querySelectorAll('meta,script[type="application/ld+json"]')].map(node => node.content || node.textContent)
  }));
  const initial = await state();
  const cookies = await context.cookies();
  await manage(page);
  await page.fill('#f-name', '@Canary');
  await page.click('#save');
  await page.fill('#f-title', '=Canary<img>');
  await page.fill('#f-quantity', '+2, "large"');
  await submit(page);
  await page.check(boxes);
  await print(page);
  await expect(page.locator('.shop-row')).toContainText('=Canary<img>');
  await expect(page.locator('.shop-row img, #shopping img')).toHaveCount(0);
  const text = await csv(page);
  expect(text).toBe(`\uFEFFCategory,Item,Quantity,Completed\r\n'@Canary,'=Canary<img>,"'+2, ""large""",Yes\r\n`);
  await page.evaluate(() => { URL.createObjectURL = () => { throw Error(); }; });
  await page.click('[data-action=csv]');
  await expect(page.locator('#copy-fallback')).toHaveValue(text.slice(1).replaceAll('\r\n', '\n'));
  await page.uncheck(boxes);
  await expect(page.locator('#copy-fallback')).toHaveValue('');
  await page.click('[data-action=csv]');
  await page.fill('#f-quantity', 'Canary');
  await expect(page.locator('#copy-fallback')).toHaveValue('');
  await expect(page.locator('[data-action=csv]')).toBeDisabled();
  await page.waitForLoadState('networkidle');
  expect(await state()).toEqual(initial);
  expect(await context.cookies()).toEqual(cookies);
  expect(decodeURIComponent(requests.join(' ')) + logs.join(' ')).not.toContain('Canary');
  for (const [url, method] of requests.slice(before)) {
    expect(method).toBe('GET');
    if (!url.startsWith('blob:')) {
      expect(new URL(url).origin).toBe(DEV);
      expect(url.slice(DEV.length)).toMatch(/^\/(css|images)\/[^?]+$/);
    }
  }
});

test('F15: quantity alone, oversized fields, unknown and duplicate categories retain entries for correction', async ({ page }) => {
  await open(page, tool);
  await page.fill('#f-quantity', 'a box');
  await submit(page);
  await expect(page.locator('#f-title')).toHaveAttribute('aria-invalid', 'true');
  await page.fill('#f-title', 'W'.repeat(101));
  await submit(page);
  await expect(page.locator('#f-title')).toHaveValue('W'.repeat(101));
  await expect(page.locator('#error-summary')).toContainText('100 characters');
  await page.fill('#f-title', 'W'.repeat(100));
  await page.fill('#f-quantity', 'M'.repeat(41));
  await submit(page);
  await expect(page.locator('#f-quantity')).toHaveValue('M'.repeat(41));
  await expect(page.locator('#error-summary')).toContainText('40 characters');
  await page.fill('#f-quantity', 'M'.repeat(40));
  await page.locator('#f-category').evaluate(select => { select.selectedIndex = -1; });
  await submit(page);
  await expect(page.locator('#f-category')).toHaveAttribute('aria-invalid', 'true');
  await page.selectOption('#f-category', 'other');
  await submit(page);
  await manage(page);
  await page.fill('#f-name', 'W'.repeat(61));
  await page.click('#save');
  await expect(page.locator('#f-name')).toHaveValue('W'.repeat(61));
  await expect(page.locator('#error-summary')).toContainText('60 characters');
  await page.fill('#f-name', '  oTHer  ');
  await page.click('#save');
  await expect(page.locator('#error-summary')).toContainText('already exists');
  await page.click('#cancel');
  for (let n = 1; n <= 10; n++) {
    await manage(page);
    await page.fill('#f-name', 'Stop ' + n);
    await page.click('#save');
  }
  await expect(page.locator('#editor #error-summary')).toContainText('20 categories');
  await expect(page.locator('#f-category option')).toHaveCount(20);
});

test('F15: limit is atomic for a whole starter and a direct entry', async ({ page }) => {
  await open(page, tool);
  const rows = Array.from({ length: 198 }, (_, i) => ['Item ' + i, 'other', '']);
  await fill(page, { rows });
  await fill(page, SCENARIOS.S02);
  await expect(page.locator('#error-summary')).toContainText('200 items');
  await expect(page.locator('#count')).toHaveText('198 items');
  await add(page, ['199']);
  await add(page, ['200']);
  await add(page, ['201']);
  await expect(page.locator('#error-summary')).toContainText('200 items');
  await expect(page.locator('#count')).toHaveText('200 items');
  await expect(page.locator('#f-title')).toHaveValue('201');
});

for (const [fixture, ceiling] of [['empty', 1], ['weekly', 1], ['long', 2], ['maximum', 25]]) {
  test('F11, S03: A4 and Letter in colour, ink and economy · ' + fixture, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Chromium PDF only');
    test.setTimeout(60000);
    await open(page, tool);
    const scenario = SCENARIOS[fixture];
    if (scenario.total) {
      await fill(page, scenario);
      await submit(page);
      await expect(page.locator(boxes)).toHaveCount(scenario.total);
    } else {
      await page.click('#paper summary');
    }
    for (const mode of ['colour', 'ink', 'economy']) {
      if (scenario.total) await page.check(mode === 'ink' ? '[value=ink]' : '[value=colour]');
      else await page.locator('#blank-ink').setChecked(mode === 'ink');
      if (mode === 'economy') {
        await page.addStyleTag({ content: '* { print-color-adjust: economy !important; -webkit-print-color-adjust: economy !important; }' });
      }
      for (const format of ['A4', 'Letter']) {
        const path = process.env.EQUALIZE_SHOPPING_PROOFS ? '.local/shopping-proofs/' + fixture + '-' + format + '-' + mode + '.pdf' : undefined;
        const pdf = await page.pdf({ format, path, printBackground: mode !== 'economy' });
        const pages = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g).length;
        expect.soft(pages, mode + ' ' + format).toBeLessThanOrEqual(ceiling);
        expect(pages).toBeGreaterThan(0);
        await expect(page.locator('html')).toHaveAttribute('data-mode', mode === 'ink' ? 'ink' : 'colour');
      }
    }
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.shop-row')).toHaveCount(scenario.total);
    if (!scenario.total) await expect(page.locator('.shop-line')).toHaveCount(38);
    if (scenario.total > 50) await expect(page.locator('.print-root')).toContainText('continued');
    await expect(page.locator('.p-endnote')).toContainText('equalizeapp.com' + tool);
    await expect(page.locator('.p-endnote')).toContainText('Entries were processed in your browser.');
    await expect(page.locator('main')).toBeHidden();
    expect(await page.locator('body').innerText()).not.toMatch(/App Store|Google Play|Download CSV|free trial/);
    const small = await page.locator('.print-root *').evaluateAll(nodes => nodes.filter(el =>
      [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) &&
      el.checkVisibility() && parseFloat(getComputedStyle(el).fontSize) < 9.99).map(el => el.className));
    expect(small).toEqual([]);
  });
}

test('F10: keyboard error links, search, edit, tick and cancel', async ({ page }) => {
  await open(page, tool);
  const build = page.locator('#workspace button[type=submit]');
  await build.press('Enter');
  await expect(page.locator('#error-summary')).toBeFocused();
  await page.locator('#error-summary a').press('Enter');
  await expect(page.locator('#f-title')).toBeFocused();
  await page.keyboard.type('Butter');
  await page.keyboard.press('Enter');
  await expect(page.locator('#f-title')).toBeFocused();
  await page.locator('#browse summary').press('Enter');
  await page.fill('#f-search', 'courgette');
  await page.keyboard.press('Tab');
  await expect(page.locator('#suggestions button').first()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#count')).toHaveText('2 items');
  await page.locator('#selection summary').first().press('Enter');
  await page.locator('#edit-task-2').press('Enter');
  await page.fill('#f-edit-title', '');
  await page.keyboard.press('Enter');
  await expect(page.locator('#editor #error-summary')).toBeFocused();
  await page.locator('#error-summary a').press('Enter');
  await expect(page.locator('#f-edit-title')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#edit-task-2')).toBeFocused();
  await build.press('Enter');
  await expect(page.locator('#result-title')).toBeFocused();
  const first = page.locator(boxes).first();
  await expect(first).toHaveAccessibleName(/Zucchini.*Produce/);
  await first.press('Space');
  await expect(first).toBeChecked();
  await expect(first).toBeFocused();
  await expect(page.locator('#announcer')).toContainText('1 of 2');
  const reset = page.locator('[data-action=reset]');
  await reset.press('Enter');
  await expect(page.locator('[data-confirm=no]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(reset).toBeFocused();
  await expect(first).toBeChecked();
});

for (const width of [320, 1280]) {
  test('X01 axe: entry, catalogue, error and modal states at ' + width, async ({ page }) => {
    test.setTimeout(60000);
    const scan = async state => expect(await axeViolations(page), state).toEqual([]);
    await page.setViewportSize({ width, height: 900 });
    await open(page, tool);
    await scan('empty');
    await submit(page);
    await scan('error');
    await page.click('#browse summary');
    await page.click('#pantry-basics');
    await page.click('#paper summary');
    await scan('suggestions, selection and blank options');
    await manage(page);
    await scan('category editor');
    await page.click('#save');
    await scan('editor error');
    await page.click('#cancel');
    await edit(page, 'task-1');
    await scan('item editor');
  });
  test('X01 axe: guide, ticks, stale and confirmation at ' + width, async ({ page }) => {
    test.setTimeout(60000);
    const scan = async state => expect(await axeViolations(page), state).toEqual([]);
    await page.setViewportSize({ width, height: 900 });
    await open(page, GUIDE);
    await scan('guide');
    await open(page, tool);
    await fill(page, SCENARIOS.S03);
    await submit(page);
    await page.locator(boxes).first().check();
    await scan('result');
    await page.fill('#f-title', 'More');
    await scan('stale');
    await page.click('[data-action=reset]');
    await scan('confirmation');
  });
}

for (const url of [tool, GUIDE]) {
  test('F10, X01: 400% equivalent, enlarged text and spacing ' + url, async ({ page }) => {
    await open(page, url);
    if (url === tool) {
      await manage(page);
      await page.fill('#f-name', 'W'.repeat(60));
      await page.click('#save');
      await page.fill('#f-title', 'W'.repeat(100));
      await page.fill('#f-quantity', 'W'.repeat(40));
      await submit(page);
      await page.click('#selection summary');
      await page.click('#browse summary');
      await page.click('#paper summary');
    }
    async function check(width) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(() => {
        const root = document.documentElement;
        const found = root.scrollWidth > root.clientWidth + 1 ? ['page'] : [];
        for (const el of document.querySelectorAll('main .btn, main .check, main .hint, main .tile__value, dialog[open]')) {
          if (el.clientWidth && el.scrollWidth > el.clientWidth + 1) found.push(el.id || el.className);
        }
        const clearTicks = document.querySelector('#untick');
        if (clearTicks && [...document.querySelectorAll('#shopping .check')].some(row =>
          row.getBoundingClientRect().bottom > clearTicks.getBoundingClientRect().top)) found.push('overlapping action');
        return found;
      });
      expect(overflow, width + 'px').toEqual([]);
    }
    for (const width of [320, 375, 768, 1024, 1280]) await check(width);
    const resize = await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    for (const width of [768, 1280]) await check(width);
    await resize.evaluate(el => el.remove());
    await page.addStyleTag({ content: '* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; } p { margin-bottom: 2em !important; }' });
    for (const width of [320, 1280]) await check(width);
  });
}

test('F14: gated discovery, preview canonical, no unpublished links', async ({ page, request }) => {
  for (const url of [tool, GUIDE]) {
    await open(page, url);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://equalizeapp.com' + url);
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
    await expect(page.locator('main a[href="' + (url === tool ? GUIDE : tool) + '"]')).toHaveCount(0);
    expect((await request.get(url)).status()).toBe(404);
    expect(await (await request.get('/sitemap.xml')).text()).not.toContain(url);
  }
});

test.describe('F13', () => {
  test.use({ javaScriptEnabled: false });
  test('education and guide work without scripting', async ({ page }) => {
    await open(page, tool);
    await expect(page.locator('.notice--noscript')).toContainText('JavaScript');
    await expect(page.locator('#workspace')).toBeHidden();
    for (const region of ['method', 'example', 'faqs']) await expect(page.locator('[data-region=' + region + '] h2')).toBeVisible();
    await open(page, GUIDE);
    await expect(page.locator('[data-region=keypoints]')).toBeVisible();
    await expect(page.locator('[data-region=body] h2').first()).toBeVisible();
  });
});
