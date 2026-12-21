'use strict';
const { test, expect } = require('@playwright/test');
const { readFileSync } = require('node:fs');
const { DEV, open, submit } = require('../helpers/site.cjs');
const { axeViolations } = require('../helpers/axe.cjs');
const { URL: tool, GUIDE, SCENARIOS: cases, fill, choose, reveal } = require('./mental-load-checklist.scenarios.cjs');

const print = page => page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
const names = '[name=print-option][value=names]';
const yes = '[data-confirm=yes]';
const reset = '[data-action=reset]';

for (const width of [320, 1280]) {
  test('X01 axe and focus through editing, errors and results at ' + width, async ({ page }) => {
    test.setTimeout(60000);
    const scan = async state => expect(await axeViolations(page), state).toEqual([]);
    await page.setViewportSize({ width, height: 900 });
    await open(page, tool);
    await scan('initial');
    await fill(page, cases.incomplete);
    await submit(page);
    await expect(page.locator('#error-summary')).toBeFocused();
    await scan('invalid stage');
    await page.locator('#tasks input').last().check();
    await submit(page);
    await expect(page.locator('#result-title')).toBeFocused();
    await scan('result');
    await page.click('#add-task');
    await scan('editor');
    await page.click('#save-task');
    await expect(page.locator('#editor #error-summary')).toBeFocused();
    await scan('editor error');
    await page.locator('#editor #error-summary a').press('Enter');
    await expect(page.locator('#f-title')).toBeFocused();
    await page.fill('#f-title', 'Plan a visit');
    await page.click('#save-task');
    await expect(page.locator('#result-stale')).toBeVisible();
    await scan('stale');
    await page.click('#catalogue summary');
    await page.fill('#f-search', 'pet');
    await scan('catalogue');
    await page.locator('[data-row-remove]').first().click();
    await scan('repair confirmation');
  });

  test('X01 guide axe ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page, GUIDE);
    expect(await axeViolations(page)).toEqual([]);
  });
}

for (const url of [tool, GUIDE]) {
  test('X01 reflow through 400% equivalent width, 200% type and text spacing ' + url, async ({ page }) => {
    await open(page, url);
    if (url === tool) {
      await page.fill('#f-members-0-name', 'W'.repeat(40));
      await add(page, 'W'.repeat(100), 'W'.repeat(60));
      await choose(page, 6, 'plan', [0, 1]);
      await submit(page);
      await expect(page.locator('#result')).toBeVisible();
    }
    const check = async width => {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForFunction(w => innerWidth === w, width);
      const issues = await page.evaluate(() => {
        const root = document.documentElement;
        const found = root.scrollWidth > root.clientWidth + 1 ? ['page'] : [];
        for (const el of document.querySelectorAll('main .btn, main .check, main .tile__value, main .row-card, dialog[open]')) {
          if (el.clientWidth && el.scrollWidth > el.clientWidth + 1) found.push(el.id || el.className);
        }
        return found;
      });
      expect(issues, width + 'px').toEqual([]);
    };
    for (const width of [320, 375, 640, 768, 1024, 1280]) await check(width);
    const resize = await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    for (const width of [768, 1280]) await check(width);
    await resize.evaluate(el => el.remove());
    await page.addStyleTag({ content: '* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; } p { margin-bottom: 2em !important; }' });
    for (const width of [320, 1280]) await check(width);
  });
}


test('X01, F14: canonical preview and production isolation, household copy and narrow module requests', async ({ page, request }) => {
  const modules = [];
  page.on('request', req => { if (req.resourceType() === 'script') modules.push(new URL(req.url()).pathname); });
  for (const url of [tool, GUIDE]) {
    await open(page, url);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://equalizeapp.com' + url);
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
    // D-9: the tool shows its own approved app-section variant; the guide keeps the household default.
    await expect(page.locator('#get-equalize')).toContainText(url === tool ? 'Share the planning as well as the doing' : 'Share the chores');
    await expect(page.locator('main a[href="' + (url === tool ? GUIDE : tool) + '"]')).toHaveCount(0);
    expect((await request.get(url)).status()).toBe(404);
    expect(await (await request.get('/sitemap.xml')).text()).not.toContain(url);
  }
  expect(modules).toContain('/js/core/batch2/mental-load.mjs');
  expect(modules.join(' ')).not.toMatch(/core\/(money|batch2\/(index|shopping|apartment|calculations))|adapters\/batch2/);
});

test('X01, F5, F7–9 and F12: literal entries, privacy, CSV fallback, inactive old exports', async ({ page, context }) => {
  const requests = [];
  const events = [];
  page.on('request', r => requests.push([r.url(), r.method(), r.postData()]));
  page.on('pageerror', err => events.push(err.message));
  page.on('console', e => { if (e.text().includes('PrivateCanary')) events.push(e.text()); });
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
    title: document.title, url: location.href, meta: [...document.querySelectorAll('meta,script[type="application/ld+json"]')].map(m => m.content || m.textContent)
  }));
  const initial = await snapshot();
  const cookies = await context.cookies();
  await page.fill('#f-members-0-name', '  @PrivateCanary  ');
  await add(page, '=PrivateCanary<img>', '+Cafe\u0301, "abc"');
  await choose(page, 6, 'notice', 0);
  await submit(page);
  await expect(page.locator('#map')).toContainText('=PrivateCanary<img>');
  await expect(page.locator('#map img')).toHaveCount(0);
  await print(page);
  await expect(page.locator('.p-ml-map')).toContainText('=PrivateCanary<img>');
  await expect(page.locator('.p-ml-map img')).toHaveCount(0);
  const generic = await download(page);
  expect(generic).not.toContain('@PrivateCanary');
  expect(generic).toContain(`'=PrivateCanary<img>,"'+Café, ""abc""",Notice,One owner,Person 1\r\n`);
  await page.check(names);
  const named = await download(page);
  expect(named).toContain("One owner,'@PrivateCanary");
  await page.evaluate(() => { URL.createObjectURL = () => { throw Error(); }; });
  await page.click('[data-action=csv]');
  await expect(page.locator('#copy-fallback')).toHaveValue(named.slice(1).replaceAll('\r\n', '\n'));
  await page.uncheck(names);
  await expect(page.locator('#copy-fallback')).toHaveValue('');
  await page.click('[data-action=csv]');
  await page.click('#catalogue summary');
  await page.fill('#f-search', 'PrivateCanary');
  await expect(page.locator('#copy-fallback')).toHaveValue(generic.slice(1).replaceAll('\r\n', '\n'));
  await choose(page, 0, 'notice', 'not_applicable');
  await expect(page.locator('#copy-fallback')).toHaveValue('');
  await expect(page.locator('[data-action=csv]')).toBeDisabled();
  await expect(page.locator('[data-action=print]')).toBeDisabled();
  await print(page);
  await expect(page.locator('.print-root')).toContainText('out of date');
  await expect(page.locator('.p-doc')).toHaveCount(0);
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
  expect(events).toEqual([]);
});

test('F15: named errors, no truncation and duplicate prevention in the modal', async ({ page }) => {
  await open(page, tool);
  await page.fill('#f-members-0-name', 'X'.repeat(41));
  await submit(page);
  await expect(page.locator('#error-summary')).toContainText('person 1');
  await expect(page.locator('#f-members-0-name')).toHaveValue('X'.repeat(41));
  await add(page, 'W'.repeat(101), 'C'.repeat(61));
  for (const [field, n] of [['title', 100], ['category', 60]]) {
    const input = page.locator('#f-' + field);
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    expect((await input.inputValue()).length).toBe(n + 1);
    await input.fill((await input.inputValue()).slice(1));
    await page.click('#save-task');
  }
  await add(page, '  meal    PLANNING');
  await expect(page.locator('#editor #error-summary')).toContainText('already');
  await page.keyboard.press('Escape');
  await expect(page.locator('#tasks [data-task-title]')).toHaveCount(7);
});

test('Mobile responsibility summaries keep progress, focus, choices and a current result', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await open(page, tool);
  await expect(page.locator('h1')).toHaveText('Mental load checklist');
  await expect(page).toHaveTitle('Mental Load Checklist for Shared Homes | Equalize');
  await expect(page.locator('#tasks details[open]')).toHaveCount(1);
  await expect(page.locator('#tasks select:visible')).toHaveCount(3);
  const progress = page.locator('#selection');
  const card = page.locator('#tasks > li').nth(1);
  const summary = card.locator('summary');
  await expect(progress).toContainText('0 of 18 stages reviewed');
  await summary.press('Enter');
  await expect(summary).toBeFocused();
  await choose(page, 1, 'plan', [0]);
  await expect(summary).toContainText('Choose people for Plan');
  await expect(progress).toContainText('0 of 18 stages reviewed');
  await summary.press('Enter');
  await expect(card.locator('select').first()).toBeHidden();
  await submit(page);
  await expect(page.locator('#error-summary')).toBeFocused();
  await page.locator('#error-summary a').press('Enter');
  const plan = card.locator('[data-stage=plan]');
  await expect(plan.locator('select')).toBeFocused();
  await plan.locator('input').last().check();
  await expect(summary).toContainText('1 of 3 stages reviewed · Plan');
  await choose(page, 1, 'notice', 'no_owner_agreed');
  await choose(page, 1, 'complete', 'not_applicable');
  await expect(progress).toContainText('3 of 18 stages reviewed');
  await summary.press('Enter');
  await expect(summary).toContainText('3 of 3 stages reviewed');
  await submit(page);
  await expect(page.locator('#result-status')).toContainText('3 stages reviewed');
  const figures = page.locator('#result-tiles li');
  await expect(page.locator('#result-tiles .tile__value')).toHaveText(['15', '0', '1', '1', '1']);
  // Five labelled counts share rows on a narrow phone instead of five stacked panels.
  const lines = await figures.evaluateAll(nodes => new Set(nodes.map(n => n.offsetTop)).size);
  expect(lines).toBeLessThan(5);
  await summary.press('Enter');
  await expect(plan.locator('input:checked')).toHaveCount(2);
  await expect(page.locator('[data-action=print]')).toBeEnabled();
  await expect(page.locator('#result-stale')).toBeHidden();
  await card.getByRole('button', { name: /^Edit/ }).click();
  await page.fill('#f-title', 'Restock the cupboard');
  await page.click('#save-task');
  await expect(card.getByRole('button', { name: 'Edit Restock the cupboard' })).toBeFocused();
  await expect(summary).toContainText('3 of 3 stages reviewed');
  await expect(plan.locator('input:checked')).toHaveCount(2);
  await expect(page.locator('#result-stale')).toBeVisible();
});

test('F10: keyboard error recovery, editing, generation, reset and focus', async ({ page }) => {
  await open(page, tool);
  const build = page.locator('#workspace [type=submit]');
  await page.locator(reset).press('Enter');
  await expect(page.locator('#f-members-0-name')).toBeFocused();
  await build.press('Enter');
  await expect(page.locator('#error-summary')).toBeFocused();
  await page.locator('#error-summary a').press('Enter');
  const first = page.locator('#tasks select').first();
  await expect(first).toBeFocused();
  await expect(first).toHaveAccessibleName(/Notice for Meal planning/);
  await page.locator('#add-task').press('Enter');
  await expect(page.locator('#f-title')).toBeFocused();
  await page.keyboard.type('Check post');
  await page.keyboard.press('Enter');
  const stage = page.locator('#tasks > li').last().locator('select').first();
  await expect(stage).toBeFocused();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await expect(stage).toHaveValue('not_applicable');
  await build.press('Enter');
  await expect(page.locator('#result-title')).toBeFocused();
  await page.check(names);
  await page.locator(reset).press('Enter');
  await expect(page.locator('[data-confirm=no]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator(reset)).toBeFocused();
  await page.keyboard.press('Enter');
  await page.click(yes);
  await expect(page.locator('#tasks [data-task-title]')).toHaveText(cases.M01.starters);
  await expect(page.locator(names)).not.toBeChecked();
  await expect(page.locator('#f-members-0-name')).toBeFocused();
  await expect(page.locator('#result')).toBeHidden();
});

test.describe('F13: no JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('static method and example, FAQs, education and privacy links', async ({ page }) => {
    await open(page, tool);
    await expect(page.locator('.notice--noscript')).toContainText('JavaScript');
    await expect(page.locator('#workspace')).toBeHidden();
    await expect(page.locator('#result')).toBeHidden();
    for (const region of ['method', 'example', 'faqs']) {
      await expect(page.locator('[data-region=' + region + '] h2')).toBeVisible();
    }
    await expect(page.locator('a[href="/privacy.html"]').first()).toBeVisible();
    await open(page, GUIDE);
    await expect(page.locator('[data-region=keypoints]')).toBeVisible();
    await expect(page.locator('[data-region=body] .example')).toContainText('Kit');
  });
});

const add = async (page, title, category = 'Other') => {
  await page.click('#add-task');
  await page.fill('#f-title', title);
  await page.fill('#f-category', category);
  await page.click('#save-task');
};

async function download(page) {
  const pending = page.waitForEvent('download');
  await page.click('[data-action=csv]');
  const csv = await pending;
  expect(csv.suggestedFilename()).toBe('mental-load-checklist.csv');
  return readFileSync(await csv.path(), 'utf8');
}

test('M01: six starters, catalogue union, search, source identity and edited choices', async ({ page }) => {
  await open(page, tool);
  await expect(page.locator('#tasks [data-task-title]')).toHaveText(cases.M01.starters);
  await expect(page.locator('#tasks select')).toHaveCount(18);
  await expect(page.locator('#tasks select option:checked')).toHaveText(Array(18).fill('Unreviewed'));
  await choose(page, 0, 'notice', 1);
  await page.getByRole('button', { name: 'Edit Meal planning' }).click();
  await page.fill('#f-title', 'Sunday meals');
  await page.click('#save-task');
  await page.click('#catalogue summary');
  await expect(page.locator('#suggestions details')).toHaveCount(cases.M01.categories);
  const ids = await page.locator('#suggestions input').evaluateAll(nodes => nodes.map(n => n.value));
  expect(new Set(ids).size).toBe(cases.M01.total);
  await page.fill('#f-search', 'school');
  await page.check('#f-mental-school-travel');
  await page.fill('#f-search', 'missing term');
  await expect(page.locator('#tasks [data-task-title]').last()).toContainText('school');
  await page.click('#all');
  await page.click('#all');
  await expect(page.locator('#tasks [data-task-title]')).toHaveCount(cases.M01.total);
  await expect(page.locator('#tasks [data-task-title]').first()).toHaveText('Sunday meals');
  await submit(page);
  await expect(page.locator('#map tbody tr').first()).toContainText('Person 2');
});

test('M01, F5: empty selection, removal and re-adding a suggestion start with no assignments', async ({ page }) => {
  await open(page, tool);
  await choose(page, 0, 'plan', 1);
  await submit(page);
  await page.getByRole('button', { name: 'Remove Meal planning' }).click();
  await page.click(yes);
  await expect(page.locator('[data-action=print]')).toBeDisabled();
  for (const title of cases.M01.starters.slice(1)) {
    await expect(page.locator('#tasks summary').first()).toBeFocused();
    await reveal(page, 0);
    await page.getByRole('button', { name: 'Remove ' + title }).click();
  }
  await submit(page);
  await page.click('#error-summary a');
  await expect(page.locator('#f-search')).toBeFocused();
  await page.fill('#f-search', 'Meal planning');
  await page.check('#f-mental-meal-planning');
  await expect(page.locator('#tasks option:checked')).toHaveText(Array(3).fill('Unreviewed'));
  await submit(page);
  await expect(page.locator('#error-summary')).toContainText('Review at least one');
});

test('M02: count a shared plan once, one participation each, complete CSV and print despite filter', async ({ page }) => {
  await open(page, tool);
  await fill(page, cases.M02);
  await submit(page);
  await expect(page.locator('#result-title')).toBeFocused();
  await expect(page.locator('#result')).not.toContainText(/score|fairness/i);
  const people = await page.locator('#people tbody tr').evaluateAll(rows => rows.map(row =>
    [...row.querySelectorAll('th > span > span:first-child,b')].map(node => node.textContent)));
  expect(people).toEqual(cases.M02.expected);
  await expect(page.locator('#totals tr').filter({ hasText: 'Shared' }).locator('td')).toHaveText(['0', '1', '0']);
  await page.selectOption('#f-filter', 'shared');
  await expect(page.locator('#map tbody tr')).toHaveCount(1);
  await expect(page.locator('#map tbody')).toContainText('Maya');
  await expect(page.locator('#map tbody')).toContainText('Robin');
  const csv = await download(page);
  const lines = csv.trimEnd().split('\r\n');
  expect(lines[0]).toBe('\ufeffResponsibility,Category,Stage,Status,Assignee');
  expect(lines).toHaveLength(20);
  expect(lines.slice(4, 8)).toEqual(['Notice,One owner,Person 1', 'Plan,Shared,Person 1',
    'Plan,Shared,Person 2', 'Complete,One owner,Person 2'].map(t => 'Keeping household supplies stocked,Shopping and supplies,' + t));
  expect(csv).not.toMatch(/Maya|Robin/);
  await print(page);
  await expect(page.locator('.p-ml-map tbody tr')).toHaveCount(6);
  await expect(page.locator('.p-doc')).not.toContainText(/Maya|Robin/);
  await expect(page.locator('.p-doc')).toContainText('Person 1, Person 2');
  await page.check(names);
  expect(await download(page)).toContain('Plan,Shared,Maya');
  await print(page);
  await expect(page.locator('.p-doc')).toContainText('Maya, Robin');
  await page.uncheck(names);
  await expect(page.locator('.p-doc')).toHaveCount(0);
});

test('M03: unreviewed, no owner and not applicable, including all N/A and a sole member', async ({ page }) => {
  await open(page, tool);
  await page.locator('[data-row-remove]').last().click();
  await fill(page, { choices: cases.M03.choices });
  await submit(page);
  await expect(page.locator('#map tbody tr').first().locator('td')).toHaveText(cases.M03.expected);
  const csv = await download(page);
  for (const status of cases.M03.expected) expect(csv).toContain(',' + status + ',\r\n');
  await page.locator('#tasks select').evaluateAll(nodes => nodes.forEach(select => {
    select.value = 'not_applicable';
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }));
  await submit(page);
  await expect(page.locator('#result-status')).toContainText('18 stages reviewed');
  await expect(page.locator('#totals tr').last().locator('td')).toHaveText(['6', '6', '6']);
});

test('M03: incomplete, unknown and duplicate assignees are rejected at the correct stage', async ({ page }) => {
  await open(page, tool);
  await fill(page, cases.incomplete);
  await submit(page);
  await expect(page.locator('#error-summary')).toContainText('Meal planning” (Plan)');
  await page.click('#error-summary a');
  await expect(page.locator('#f-task-1-plan')).toBeFocused();
  const second = page.locator('#tasks input').last();
  await second.check();
  for (const id of ['member-1', 'unknown']) {
    await second.evaluate((node, value) => { node.value = value; }, id);
    await submit(page);
    await expect(page.locator('#result')).toBeHidden();
    await expect(page.locator('#error-summary')).toContainText('at least two');
  }
  await page.selectOption('#f-task-1-plan', 'one_owner');
  await submit(page);
  await expect(page.locator('#error-summary')).toContainText('Choose one person');
});

test('M03, F5–6: rename, cancel and repair only referenced stages before removal, then add', async ({ page }) => {
  await open(page, tool);
  await fill(page, cases.M02);
  await submit(page);
  await page.fill('#f-members-0-name', '  ROBIN ');
  await submit(page);
  await expect(page.locator('#f-members-1-name')).toHaveAttribute('aria-invalid', 'true');
  await page.fill('#f-members-0-name', 'Amina');
  await submit(page);
  await expect(page.locator('#map tbody tr').nth(1).locator('td').first()).toContainText('Amina');
  await page.getByRole('button', { name: 'Remove Amina' }).click();
  await expect(page.locator('#confirm-body')).toContainText('2 stages');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-action=csv]')).toBeEnabled();
  await page.getByRole('button', { name: 'Remove Amina' }).click();
  await page.click(yes);
  await expect(page.locator('#result-stale')).toBeVisible();
  await expect(page.locator('#f-members-0-name')).toBeFocused();
  await expect(page.locator('#selection')).toContainText('1 of 18 stages reviewed');
  await page.click('[data-row-add]');
  await page.fill('#f-members-1-name', 'Ash');
  await choose(page, 0, 'plan', 1);
  await submit(page);
  const cells = page.locator('#map tbody tr').nth(1).locator('td');
  await expect(page.locator('#people tbody th').first()).toContainText('Generic label · Person 1');
  await expect(cells.nth(0)).toHaveText('Unreviewed');
  await expect(cells.nth(1)).toHaveText('Unreviewed');
  await expect(cells.nth(2)).toContainText('Robin');
  const csv = await download(page);
  expect(csv).toContain('Complete,One owner,Person 1');
  expect(csv).toContain('Plan,One owner,Person 2');
  await print(page);
  await expect(page.locator('.p-ml-map tbody tr').nth(1)).toContainText('Person 1');
});

for (const [fixture, size, ceiling] of [['example', 6, 1], ['long', 53, 5], ['max', 100, 21]]) {
  test('F11: Direction B on A4 and Letter, colour, ink and backgrounds off, ' + fixture, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'PDF generation uses Chromium');
    test.setTimeout(60000);
    await open(page, tool);
    await fill(page, cases[fixture]);
    await submit(page);
    await expect(page.locator('#result-title')).toBeFocused();
    if (fixture === 'long') await page.check(names);
    for (const mode of ['colour', 'ink', 'economy']) {
      await page.check(mode === 'ink' ? '[value=ink]' : '[value=colour]');
      if (mode === 'economy') await page.addStyleTag({ content: '* { print-color-adjust: economy !important; -webkit-print-color-adjust: economy !important }' });
      for (const format of ['A4', 'Letter']) {
        const pdf = await page.pdf({ format, printBackground: mode !== 'economy' });
        const pages = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g).length;
        expect(pages, mode + ' ' + format).toBeLessThanOrEqual(ceiling);
      }
    }
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.p-ml-map tbody tr')).toHaveCount(size);
    await expect(page.locator('.p-endnote')).toContainText('equalizeapp.com' + tool);
    await expect(page.locator('.p-doc')).toContainText('A shared stage counts once overall');
    await expect(page.locator('.p-ml-key')).toContainText('N/A (not applicable)');
    const tooSmall = await page.locator('.p-doc *').evaluateAll(nodes => nodes.filter(el =>
      [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) &&
      el.checkVisibility() && parseFloat(getComputedStyle(el).fontSize) < 9.99).map(el => el.className));
    expect(tooSmall).toEqual([]);
    expect(await page.locator('body').innerText()).not.toMatch(/App Store|Google Play|free trial|Download CSV/);
    const clipped = await page.locator('.p-doc :is(th,td,.p-ml-stage)').evaluateAll(nodes =>
      nodes.filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.className));
    expect(clipped).toEqual([]);
    if (fixture === 'max') {
      await expect(page.locator('.p-ml-people tbody tr')).toHaveCount(20);
      await expect(page.locator('.p-ml-stage').last()).toContainText('P20');
      await page.emulateMedia({ media: null });
      await expect(page.locator('[data-row-add]')).toBeDisabled();
      await add(page, 'Overflow');
      await expect(page.locator('#editor #error-summary')).toContainText('100 responsibilities');
      await page.click('#cancel');
      expect((await download(page)).trimEnd().split('\r\n')).toHaveLength(6001);
    }
  });
}
