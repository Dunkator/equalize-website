'use strict';
const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const { gzipSync } = require('node:zlib');
const { DEV, open, submit } = require('../helpers/site.cjs');
const { axeViolations } = require('../helpers/axe.cjs');
const { URL: tool, guide, SCENARIOS: S, fill } = require('./first-apartment-checklist.scenarios.cjs');

const print = page => page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
const status = (page, name) => page.locator('#checklist [data-source="apartment-' + name + '"]');
const confirm = '[data-confirm=yes]';
const selected = '#checklist select';
const build = '#workspace button[type=submit]';

async function edit(page, title) {
  const button = page.locator('#selection').getByRole('button', { name: 'Edit ' + title, exact: true, includeHidden: true });
  if (!await button.isVisible()) await button.locator('xpath=ancestor::details/summary').click();
  await button.click();
}
async function csv(page) {
  const pending = page.waitForEvent('download');
  await page.click('[data-action=csv]');
  const file = await pending;
  expect(file.suggestedFilename()).toBe('first-apartment-checklist.csv');
  return readFileSync(await file.path(), 'utf8');
}

test('A01, A03, F14: one canonical UK/US preview and guide, absent from production', async ({ page, request }) => {
  for (const url of [tool, guide]) {
    await open(page, url);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://equalizeapp.com' + url);
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
    await expect(page.locator('main a[href="' + (url === tool ? guide : tool) + '"]')).toHaveCount(0);
    expect((await request.get(url)).status()).toBe(404);
    expect(await (await request.get('/sitemap.xml')).text()).not.toContain(url);
    // D-9: the tool shows its own approved app-section variant; the guide keeps the household default.
    await expect(page.locator('#get-equalize')).toContainText(url === tool ? 'Get ready for moving day together' : 'Share the chores');
  }
  await open(page, tool);
  await expect(page.locator('h1')).toHaveText('First apartment checklist');
  await expect(page).toHaveTitle('First Apartment Checklist: First Home Essentials | Equalize');
  await expect(page.locator('#f-count')).toHaveText('15 entries selected');
  await submit(page);
  await expect(page.locator('#result-status')).toContainText('10 items and 5 setup tasks grouped by priority');
  await expect(page.locator('#checklist h3')).toHaveText(['Before move-in', 'First night', 'First week']);
  await expect(page.locator('#checklist')).toContainText('Washing-up liquid or dish soap');
  await expect(page.locator('#checklist')).toContainText('Rubbish bags or trash bags');
  await expect(page.locator('#total-unreviewed')).toHaveText('15');
  await expect(page.locator('#result-export')).toContainText('include notes');
  await expect(page.locator('[value=unmarked]')).not.toBeChecked();
});

test('A02: the visible Essentials shortcut respects profiles, edits and status', async ({ page }) => {
  await open(page, tool);
  const shortcut = page.locator('#quick-essentials');
  await expect(shortcut).toBeVisible();
  await expect(page.locator('#extras')).not.toHaveAttribute('open', '');
  await expect(shortcut).toHaveAccessibleDescription(/Adds 23 entries from the set of 38/);
  await page.click('#extras summary');
  await page.selectOption('#f-household', 'solo');
  await page.click('#extras summary');
  await expect(shortcut).toHaveAccessibleDescription(/Adds 22 entries from the set of 37/);
  await submit(page);
  await status(page, 'towels').selectOption('buy');
  await edit(page, 'Towels');
  await page.fill('#f-title', 'Two bath towels');
  await page.click('#save');
  await shortcut.press('Enter');
  await expect(shortcut).toBeFocused();
  await expect(shortcut).toHaveAccessibleDescription(/All 37 Essentials/);
  await expect(page.locator('#f-count')).toHaveText('37 entries selected');
  await submit(page);
  await shortcut.press('Enter');
  await expect(status(page, 'towels')).toHaveAccessibleName('Status for Two bath towels');
  await expect(status(page, 'towels')).toHaveValue('buy');
  await expect(page.locator('[data-action=csv]')).toBeEnabled();
});

for (const width of [320, 375]) {
  test('Compact summary and status cues at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page, tool);
    await fill(page, S.moving);
    const summary = page.locator('#totals');
    await expect(summary.locator('li')).toHaveCount(6);
    const height = await summary.evaluate(el => el.parentElement.getBoundingClientRect().height);
    expect(height).toBeLessThan(270);
    const marker = name => status(page, name).locator('xpath=ancestor::li').locator('[data-marker]');
    await expect(marker('bedding')).toHaveText('✓');
    await expect(marker('pan')).toHaveText('✓');
    await expect(marker('towels')).toHaveText('→');
    await expect(marker('keys')).toHaveText('→');
    await expect(marker('toilet-paper')).toHaveText('○');
    await status(page, 'towels').selectOption('arranged');
    await expect(marker('towels')).toHaveText('✓');
    await page.click('#reset-statuses');
    await page.click(confirm);
    await expect(marker('towels')).toHaveText('○');
  });
}

test('A01–02: source union, profile subsets and status survive filtering and repeated presets', async ({ page }) => {
  await open(page, tool);
  await page.click('#extras summary');
  await expect(page.locator('#f-household')).toHaveValue('');
  await expect(page.locator('#f-furnishing')).toHaveValue('');
  await page.click('#essentials');
  await page.click('#essentials');
  await expect(page.locator('#f-count')).toHaveText('38 entries selected');
  await page.selectOption('#f-furnishing', 'unfurnished');
  await page.fill('#f-search', 'Microwave');
  await page.check('#suggestions input');
  await submit(page);
  await status(page, 'microwave').selectOption('owned');
  await page.selectOption('#f-furnishing', 'furnished');
  await expect(page.locator('#suggestions input')).toHaveCount(0);
  await expect(status(page, 'microwave')).toHaveValue('owned');
  await expect(page.locator('[data-action=csv]')).toBeEnabled();
  for (const [profile, query, matches] of [
    ['solo', 'check-in', 1], ['shared', 'check-in', 0], ['shared', 'shared storage', 1],
    ['solo', 'shared storage', 0], ['shared', 'childcare on moving day', 0], ['family', 'childcare on moving day', 1]
  ]) {
    await page.selectOption('#f-household', profile);
    await page.fill('#f-search', query);
    await expect(page.locator('#suggestions input')).toHaveCount(matches);
  }
  await page.click('#comprehensive');
  await page.click('#comprehensive');
  await expect(page.locator('#f-count')).toHaveText('99 entries selected');
  await submit(page);
  await expect(status(page, 'microwave')).toHaveValue('owned');
  await page.selectOption('#f-furnishing', '');
  await page.selectOption('#f-household', '');
  await page.click('#comprehensive');
  await submit(page);
  await expect(page.locator(selected)).toHaveCount(106);
  expect(await page.locator(selected).evaluateAll(nodes => new Set(nodes.map(n => n.dataset.source)).size)).toBe(106);
});

for (const name of ['solo', 'shared', 'family']) {
  test('A02: filtered set for ' + name, async ({ page }) => {
    await open(page, tool);
    await fill(page, S[name]);
    await submit(page);
    await expect(page.locator(selected)).toHaveCount(S[name].total);
  });
}

test('A03, F5–6: edits, status lifecycle, regrouping and accurate exports', async ({ page }) => {
  await open(page, tool);
  await fill(page, S.moving);
  await expect(page.locator('#totals .tile__value')).toHaveText(['1', '1', '1', '2', '10', '15']);
  await expect(status(page, 'bedding').locator('option')).toHaveText(['Not reviewed', 'Already owned', 'Need to buy', 'Arranged']);
  await expect(status(page, 'keys').locator('option')).toHaveText(['Not reviewed', 'To arrange', 'Arranged']);
  const original = await status(page, 'bedding').getAttribute('id');
  await edit(page, 'Bedding');
  await page.fill('#f-title', 'Double sheet');
  await page.fill('#f-note', 'Measure mattress');
  await page.selectOption('#f-priority', 'later');
  await print(page);
  await expect(page.locator('.print-root')).toContainText('out of date');
  await page.click('#save');
  await expect(page.locator('#result-stale')).toBeVisible();
  for (const action of ['print', 'csv']) await expect(page.locator('[data-action=' + action + ']')).toBeDisabled();
  await expect(status(page, 'bedding')).toBeDisabled();
  await print(page);
  await expect(page.locator('.move-row')).toHaveCount(0);
  await page.click('#extras summary');
  await page.click('#essentials');
  await submit(page);
  await page.check('[value=category]');
  await expect(status(page, 'bedding')).toHaveAttribute('id', original);
  await expect(status(page, 'bedding')).toHaveValue('owned');
  await expect(status(page, 'bedding')).toHaveAccessibleName('Status for Double sheet');
  await expect(page.locator('#result-status')).toContainText('grouped by category');
  await page.click('#essentials');
  await edit(page, 'Double sheet');
  await page.click('#save');
  await expect(page.locator('[data-action=csv]')).toBeEnabled();
  const text = await csv(page);
  expect(text).toContain('Later,First night,Double sheet,Item,Measure mattress,Already owned');
  expect(text).toContain('Towels,Item,,Need to buy');
  expect(text).toContain('A pan,Item,,Arranged');
  expect(text).toContain('Arrange access and key collection,Setup task,,To arrange');
  await print(page);
  await expect(page.locator('.move-row').filter({ hasText: 'Double sheet' })).toContainText('Already owned');
  await expect(page.locator('.move-row').filter({ hasText: 'Towels' }).first()).toContainText('Need to buy');
  await expect(page.locator('.move-row').filter({ hasText: 'A pan' }).first()).toContainText('Arranged');
  await expect(page.locator('.p-cb--done')).toHaveCount(3);
  await page.check('[value=unmarked]');
  await print(page);
  await expect(page.locator('.p-cb--done')).toHaveCount(0);
  await expect(page.locator('.print-root')).not.toContainText('Already owned');
  await expect(page.locator('.print-root')).toContainText('Measure mattress');
  expect(await csv(page)).toBe(text);
  await page.fill('#f-search', 'Bedding');
  await page.click('#suggestions input[value=apartment-bedding]');
  await page.keyboard.press('Escape');
  await expect(page.locator('#suggestions input[value=apartment-bedding]')).toBeChecked();
  await page.click('#suggestions input[value=apartment-bedding]');
  await page.click(confirm);
  await page.click('#essentials');
  await submit(page);
  await expect(status(page, 'bedding')).not.toHaveAttribute('id', original);
  await expect(status(page, 'bedding')).toHaveValue('unreviewed');
  await expect(status(page, 'towels')).toHaveValue('buy');
  await page.click('#reset-statuses');
  await page.click(confirm);
  await expect(page.locator('#total-unreviewed')).toHaveText('38');
  await expect(page.locator(selected)).toHaveCount(38);
  await page.click('[data-action=reset]');
  await page.click(confirm);
  await expect(page.locator('#result')).toBeHidden();
  await expect(page.locator('#f-count')).toHaveText('15 entries selected');
  await expect(page.locator('[value=priority]')).toBeChecked();
  await expect(page.locator('[value=unmarked]')).not.toBeChecked();
});

test('A03: a kind change needs confirmation only for an incompatible status', async ({ page }) => {
  await open(page, tool);
  await submit(page);
  await status(page, 'pan').selectOption('owned');
  await edit(page, 'A pan');
  await page.selectOption('#f-kind', 'setup');
  await page.click('#save');
  await page.click('[data-confirm=no]');
  await expect(page.locator('#editor')).toBeVisible();
  await page.click('#save');
  await page.click(confirm);
  await submit(page);
  await expect(status(page, 'pan')).toHaveValue('unreviewed');
  await expect(page.locator('#result-status')).toContainText('9 items and 6 setup tasks');
  await status(page, 'pan').selectOption('arranged');
  await edit(page, 'A pan');
  await page.selectOption('#f-kind', 'item');
  await page.click('#save');
  await submit(page);
  await expect(status(page, 'pan')).toHaveValue('arranged');
});

test('F15: limits are atomic, including cross-category duplicate titles and preset collisions', async ({ page }) => {
  await open(page, tool);
  await page.click('#add');
  for (const [key, value] of [['title', 'W'.repeat(101)], ['title', '  a  PAN  '], ['category', 'X'.repeat(61)], ['note', 'Y'.repeat(241)]]) {
    await page.fill('#f-title', 'Microwave, if useful');
    await page.fill('#f-category', 'Spare room');
    await page.fill('#f-' + key, value);
    await page.click('#save');
    await expect(page.locator('#editor #error-summary')).toBeFocused();
    await page.click('#error-summary a');
    await expect(page.locator('#f-' + key)).toBeFocused();
    await expect(page.locator('#f-' + key)).toHaveValue(value);
  }
  await page.fill('#f-note', 'Y'.repeat(240));
  await page.click('#save');
  await page.click('#extras summary');
  await page.click('#comprehensive');
  await expect(page.locator('#error-summary')).toContainText('Microwave, if useful');
  await expect(page.locator('#f-count')).toHaveText('16 entries selected');
  await edit(page, 'Microwave, if useful');
  await page.click('#remove');
  await page.click(confirm);
  await expect(page.locator('#f-count')).toBeFocused();
  await page.click('#comprehensive');
  await expect(page.locator('#f-count')).toHaveText('106 entries selected');
});

test('F15: 200 entries allowed and the 201st stays editable', async ({ page }) => {
  await open(page, tool);
  await fill(page, S.maximum);
  await page.click('#add');
  await page.fill('#f-title', 'Over the limit');
  await page.click('#save');
  await expect(page.locator('#editor #error-summary')).toContainText('200');
  await expect(page.locator('#f-title')).toHaveValue('Over the limit');
  await page.click('#cancel');
  await submit(page);
  await expect(page.locator(selected)).toHaveCount(200);
  expect((await csv(page)).trimEnd().split('\r\n')).toHaveLength(201);
});

test('F7–9, F12: literal labels, isolated session, formula-safe CSV and fallback invalidation', async ({ page, context }) => {
  const requests = [];
  const logs = [];
  page.on('request', r => requests.push([r.url(), r.method(), r.postData()]));
  page.on('pageerror', e => logs.push(e.message));
  page.on('console', entry => logs.push(entry.text()));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'globalPrivacyControl', { value: true });
    Object.defineProperty(navigator, 'doNotTrack', { value: '1' });
  });
  await open(page, tool);
  await page.waitForLoadState('networkidle');
  const before = requests.length;
  const snapshot = () => page.evaluate(async () => ({
    local: { ...localStorage }, session: { ...sessionStorage }, cookie: document.cookie,
    db: indexedDB.databases ? await indexedDB.databases() : [], history: history.state,
    title: document.title, url: location.href, meta: [...document.querySelectorAll('meta, script[type="application/ld+json"]')].map(m => m.content ?? m.textContent)
  }));
  const initial = await snapshot();
  const cookies = await context.cookies();
  await fill(page, S.empty);
  await page.click('#add');
  await page.fill('#f-title', '=PrivateCanary<img>');
  await page.fill('#f-category', '@Packing');
  await page.fill('#f-note', '  +Cafe\u0301, "late"\nsecond');
  await page.click('#save');
  await submit(page);
  await page.selectOption(selected, 'buy');
  await expect(page.locator('#checklist')).toContainText('=PrivateCanary<img>');
  await expect(page.locator('#checklist img')).toHaveCount(0);
  await print(page);
  await expect(page.locator('.move-row img')).toHaveCount(0);
  await expect(page.locator('.move-row')).toContainText('=PrivateCanary<img>');
  const text = await csv(page);
  expect(text).toBe("\uFEFFPriority,Category,Item,Kind,Note,Status\r\nFirst night,'@Packing,'=PrivateCanary<img>,Item,\"'+Café, \"\"late\"\"\nsecond\",Need to buy\r\n");
  await page.evaluate(() => { URL.createObjectURL = () => { throw Error(); }; });
  await page.click('[data-action=csv]');
  await expect(page.locator('#copy-fallback')).toHaveValue(text.slice(1).replaceAll('\r\n', '\n'));
  await page.selectOption(selected, 'arranged');
  await expect(page.locator('#copy-fallback')).toHaveValue('');
  await page.click('[data-action=csv]');
  await page.click('#extras summary');
  await page.fill('#f-search', 'PrivateCanary');
  await page.click('#essentials');
  await expect(page.locator('#copy-fallback')).toHaveValue('');
  await page.waitForLoadState('networkidle');
  expect(await snapshot()).toEqual(initial);
  expect(await context.cookies()).toEqual(cookies);
  expect(logs.join(' ')).not.toContain('PrivateCanary');
  expect(requests.filter(r => /PrivateCanary/.test(decodeURIComponent(r.join(' '))))).toEqual([]);
  for (const [url, method] of requests.slice(before)) {
    expect(method).toBe('GET');
    if (!url.startsWith('blob:')) {
      expect(new URL(url).origin).toBe(DEV);
      expect(url.slice(DEV.length)).toMatch(/^\/(css|images)\/[^?]+$/);
    }
  }
});

test('X01: only apartment Batch 2 catalogue on the wire, within both gzip budgets', async ({ page }) => {
  const scripts = [];
  page.on('response', response => {
    if (response.request().resourceType() === 'script') scripts.push(response);
  });
  await open(page, tool);
  await submit(page);
  await print(page);
  await page.waitForLoadState('networkidle');
  let all = 0;
  let ui = 0;
  const names = [];
  for (const response of scripts) {
    const name = new URL(response.url()).pathname;
    names.push(name);
    const size = gzipSync(await response.body()).length;
    all += size;
    if (!name.startsWith('/js/core/')) ui += size;
  }
  expect(names).toContain('/js/core/batch2/apartment.mjs');
  expect(names.filter(name => /batch2\/(index|shopping|mental-load|calculations)|financial|adapters\/batch2/.test(name))).toEqual([]);
  console.log('First apartment requests (gzip)', ui, all, names.length);
  expect(ui).toBeLessThanOrEqual(40960);
  expect(all).toBeLessThanOrEqual(71680);
});

for (const width of [320, 1280]) {
  test('X01: axe through the journey and guide at ' + width, async ({ page }) => {
    test.setTimeout(60000);
    const scan = async state => expect(await axeViolations(page), state).toEqual([]);
    await page.setViewportSize({ width, height: 900 });
    await open(page, guide);
    await scan('guide');
    await open(page, tool);
    await expect(page.locator('#workspace')).toBeVisible();
    await scan('starter');
    await page.click('#extras summary');
    await scan('profiles');
    await page.click('#extras summary');
    await fill(page, S.empty);
    await scan('empty');
    await submit(page);
    await scan('error');
    await page.click('#add');
    await scan('editor');
    await page.click('#save');
    await scan('editor error');
    await page.fill('#f-title', 'Spare charger');
    await page.click('#save');
    await submit(page);
    await page.selectOption(selected, 'owned');
    await scan('result');
    await edit(page, 'Spare charger');
    await page.fill('#f-note', 'In my bag');
    await page.click('#save');
    await scan('stale');
    await page.click('[data-action=reset]');
    await scan('confirmation');
  });
}

test('X01, F10: keyboard-only recovery, focus after editing and resetting', async ({ page }) => {
  await open(page, tool);
  await page.locator('#clear').press('Enter');
  await expect(page.locator('[data-confirm=no]')).toBeFocused();
  await page.locator(confirm).press('Enter');
  await expect(page.locator('#add')).toBeFocused();
  await page.locator(build).press('Enter');
  await expect(page.locator('#error-summary')).toBeFocused();
  await page.locator('#error-summary a').press('Enter');
  await expect(page.locator('#f-count')).toBeFocused();
  await page.locator('#add').press('Enter');
  await expect(page.locator('#f-title')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#editor #error-summary')).toBeFocused();
  await page.locator('#error-summary a').press('Enter');
  await expect(page.locator('#f-title')).toBeFocused();
  await page.keyboard.type('Take spare keys');
  await page.keyboard.press('Enter');
  await expect(page.locator('#add')).toBeFocused();
  await page.locator(build).press('Enter');
  await expect(page.locator('#result-title')).toBeFocused();
  await expect(page.locator(selected)).toHaveAccessibleName('Status for Take spare keys');
  await page.locator(selected).press('ArrowDown');
  await expect(page.locator(selected)).toHaveValue('owned');
  await expect(page.locator(selected)).toBeFocused();
  await page.locator('#reset-statuses').press('Enter');
  await page.keyboard.press('Escape');
  await expect(page.locator('#reset-statuses')).toBeFocused();
  await expect(page.locator(selected)).toHaveValue('owned');
  await page.locator('[data-action=edit-entries]').press('Enter');
  await expect(page.locator('[value=priority]')).toBeFocused();
});

for (const url of [tool, guide]) {
  test('F10: reflow, 400% equivalent and 200% text ' + url, async ({ page }) => {
    await open(page, url);
    if (url === tool) {
      await fill(page, S.long);
      await submit(page);
      await page.click('#extras summary');
      await page.locator('#selection summary').last().click();
    }
    const check = async width => {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForFunction(w => innerWidth === w, width);
      const issues = await page.evaluate(() => {
        const root = document.documentElement;
        const found = root.scrollWidth > root.clientWidth + 1 ? ['page'] : [];
        for (const el of document.querySelectorAll('main .btn, main .check, .rcard, .tile, .row-card, .more, dialog[open]')) {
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
    if (url === tool) {
      await page.click('#add');
      await check(320);
    }
  });
}

test.describe('F13', () => {
  test.use({ javaScriptEnabled: false });
  test('static education and guide are usable without scripts', async ({ page }) => {
    await open(page, tool);
    await expect(page.locator('.notice--noscript')).toContainText('JavaScript');
    await expect(page.locator('#workspace')).toBeHidden();
    await expect(page.locator('#result')).toBeHidden();
    for (const region of ['method', 'example', 'faqs']) await expect(page.locator('[data-region=' + region + '] h2')).toBeVisible();
    await open(page, guide);
    await expect(page.locator('[data-region=keypoints]')).toBeVisible();
    await expect(page.locator('[data-region=body] h2').first()).toBeVisible();
  });
});

for (const [name, ceiling] of Object.entries({ starter: 1, moving: 1, essentials: 2, comprehensive: 5, long: 3, maximum: 8 })) {
  test('F11: A4 and Letter, colour, ink and backgrounds off for ' + name, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Playwright PDF output requires Chromium');
    await open(page, tool);
    await fill(page, S[name]);
    await submit(page);
    if (name === 'starter') await page.check('[value=unmarked]');
    for (const mode of ['colour', 'ink', 'economy']) {
      await page.check(mode === 'ink' ? '[value=ink]' : '[value=colour]');
      if (mode === 'economy') await page.addStyleTag({ content: '* { print-color-adjust: economy !important; -webkit-print-color-adjust: economy !important; }' });
      for (const format of ['A4', 'Letter']) {
        const pdf = await page.pdf({ format, printBackground: mode !== 'economy' });
        const pages = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g).length;
        console.log('Apartment sheets', name, format, mode, pages);
        expect(pages).toBeGreaterThan(0);
        expect(pages).toBeLessThanOrEqual(ceiling);
      }
    }
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.move-row')).toHaveCount(S[name].total);
    if (name === 'starter' || name === 'moving') {
      await expect(page.locator('.p-meta')).toContainText('Moving day');
      await expect(page.locator('.move-extra .move-line')).toHaveCount(10);
      const bedding = page.locator('.move-row').filter({ hasText: 'Bedding' });
      await expect(bedding).not.toContainText('First night');
      if (name === 'moving') await expect(bedding.locator('small')).toHaveText('Already owned');
      else await expect(bedding.locator('small')).toHaveCount(0);
      await expect(page.locator('.move-row').filter({ hasText: 'Arrange access' })).not.toContainText('Before move-in');
      await expect(page.locator('.move-row').filter({ hasText: 'A pan' })).toContainText('Kitchen basics');
    }
    await expect(page.locator('.p-endnote')).toContainText('equalizeapp.com' + tool);
    await expect(page.locator('.p-endnote')).toContainText('Entries were processed in your browser.');
    await expect(page.locator('#main')).toBeHidden();
    expect(await page.locator('body').innerText()).not.toMatch(/App Store|Google Play|free trial|Download CSV/);
    if (name === 'long') await expect(page.locator('.move-groups')).toContainText('N'.repeat(240));
    if (name === 'maximum') await expect(page.locator('.move-groups')).toContainText('continued');
    const overflow = await page.locator('.print-root *').evaluateAll(nodes => nodes.filter(el =>
      el.clientWidth > 0 && (el.scrollWidth > el.clientWidth + 1 ||
      [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < 9.99)
    ).map(el => el.className));
    expect(overflow).toEqual([]);
  });
}
