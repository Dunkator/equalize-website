'use strict';
const URL = '/tools/mental-load-checklist/';
const GUIDE = '/guides/how-to-share-the-mental-load/';
const starters = ['Meal planning', 'Keeping household supplies stocked', 'Laundry', 'Reviewing bills',
  'Arranging repairs', 'Arranging appointments'];
const names = ['Maya', 'Robin'];
const SCENARIOS = {
  M01: { starters, total: 53, categories: 10 },
  M02: { names, choices: [[1, 'notice', 0], [1, 'plan', [0, 1]], [1, 'complete', 1]],
    expected: [['Maya', '1', '0', '0', '1', '0', '0'], ['Robin', '0', '0', '0', '1', '1', '0']] },
  M03: { names, choices: [[0, 'plan', 'no_owner_agreed'], [0, 'complete', 'not_applicable']],
    expected: ['Unreviewed', 'No owner agreed', 'N/A'] },
  incomplete: { names, choices: [[0, 'plan', [0]]] },
  example: { names, choices: [
    [0, 'notice', 1], [0, 'plan', 1], [0, 'complete', [0, 1]],
    [1, 'notice', 0], [1, 'plan', [0, 1]], [1, 'complete', 1],
    [2, 'notice', 1], [2, 'plan', 'not_applicable'], [2, 'complete', 0],
    [3, 'notice', 0], [3, 'plan', 'no_owner_agreed'], [4, 'notice', [0, 1]]
  ] },
  long: { names: ['A'.repeat(40), 'B'.repeat(40)], all: true, choices: [[0, 'notice', [0, 1]]] },
  max: { maximum: true }
};

async function reveal(page, index) {
  const card = page.locator('#tasks > li').nth(index);
  if (!await card.locator('details').evaluate(details => details.open)) await card.locator('summary').click();
  return card;
}

async function choose(page, index, stage, value) {
  const card = await reveal(page, index);
  const field = card.locator('[data-stage="' + stage + '"]');
  const status = Array.isArray(value) ? 'shared' : typeof value === 'number' ? 'one_owner' : value;
  await field.locator('select').selectOption(status);
  if (['one_owner', 'shared'].includes(status)) {
    for (const i of [value].flat()) await field.locator('input').nth(i).check();
  }
}

async function fill(page, scenario) {
  for (const [i, name] of (scenario.names || []).entries()) await page.fill('#f-members-' + i + '-name', name);
  for (const choice of scenario.choices || []) await choose(page, ...choice);
  if (scenario.all) {
    await page.click('#catalogue summary');
    await page.click('#all');
  }
  if (scenario.maximum) {
    // Exercise the real controls without thousands of browser round trips.
    await page.evaluate(() => {
      const click = s => document.querySelector(s).click();
      for (let i = 2; i < 20; i++) click('[data-row-add]');
      for (let i = 6; i < 100; i++) {
        click('#add-task');
        document.querySelector('#f-title').value = String(i) + 'W'.repeat(98);
        document.querySelector('#f-category').value = 'M'.repeat(60);
        click('#save-task');
      }
      for (const field of document.querySelectorAll('#tasks [data-stage]')) {
        const select = field.querySelector('select');
        select.value = 'shared';
        select.dispatchEvent(new Event('change', { bubbles: true }));
        for (const input of field.querySelectorAll('input')) input.click();
      }
    });
  }
}

const EVIDENCE = {
  pages: [{ name: 'tool', url: URL }, { name: 'guide', url: GUIDE }],
  results: [{ name: 'map', scenario: SCENARIOS.example, what: 'Six responsibilities, including a shared plan' }],
  errors: [{ name: 'shared', scenario: SCENARIOS.incomplete, what: 'Shared plan with one person selected' }],
  print: [
    { name: 'starter', scenario: SCENARIOS.example, what: 'Starter map with generic labels' },
    { name: 'named', scenario: SCENARIOS.example, options: ['names'], what: 'Entered names by choice' },
    { name: 'long', scenario: SCENARIOS.long, options: ['names'], what: 'Full catalogue and 40-character names' },
    { name: 'maximum', scenario: SCENARIOS.max, what: '100 responsibilities, 20 people sharing all 300 stages' }
  ]
};
module.exports = { URL, GUIDE, SCENARIOS, EVIDENCE, fill, choose, reveal };
