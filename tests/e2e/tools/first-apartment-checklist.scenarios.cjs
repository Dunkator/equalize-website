'use strict';

const URL = '/tools/first-apartment-checklist/';
const guide = '/guides/what-to-buy-first-for-a-new-flat/';
const SCENARIOS = {
  starter: { total: 15 },
  essentials: { preset: 'essentials', total: 38 },
  comprehensive: { preset: 'comprehensive', total: 106 },
  solo: { furnishing: 'furnished', household: 'solo', preset: 'essentials', total: 37 },
  shared: { furnishing: 'unfurnished', household: 'shared', preset: 'comprehensive', total: 100 },
  family: { furnishing: 'furnished', household: 'family', preset: 'comprehensive', total: 98 },
  moving: { total: 15, statuses: { bedding: 'owned', towels: 'buy', pan: 'arranged', keys: 'arrange', internet: 'arranged' } },
  empty: { empty: true, total: 0 },
  long: { preset: 'essentials', total: 39, long: true },
  maximum: { preset: 'comprehensive', total: 200, extra: 94 }
};

async function fill(page, scenario) {
  const { preset, furnishing, household, statuses, empty, long, extra } = scenario;
  if (preset) {
    await page.click('#extras > summary');
    if (furnishing) await page.selectOption('#f-furnishing', furnishing);
    if (household) await page.selectOption('#f-household', household);
    await page.click('#' + preset);
    await page.click('#extras > summary');
  }
  if (empty) {
    await page.click('#clear');
    await page.click('[data-confirm=yes]');
  }
  if (statuses) {
    await page.click('#workspace button[type=submit]');
    for (const [id, value] of Object.entries(statuses)) {
      await page.selectOption('#checklist [data-source="apartment-' + id + '"]', value);
    }
  }
  if (long) {
    await page.click('#add');
    await page.fill('#f-title', 'W'.repeat(100));
    await page.fill('#f-category', 'M'.repeat(60));
    await page.fill('#f-note', 'N'.repeat(240));
    await page.click('#save');
    await page.check('input[value=category]');
  }
  // Exercise the same native editor for the remaining 94 rows without
  // waiting for a browser animation frame per field on each engine.
  if (extra) await page.evaluate(count => {
    const byId = id => document.getElementById(id);
    for (let i = 1; i <= count; i++) {
      byId('add').click();
      byId('f-title').value = 'Moving box ' + i;
      byId('f-category').value = 'Packing';
      byId('save').click();
    }
  }, extra);
}

const example = (name, what, options = []) => ({ name, scenario: SCENARIOS[name], what, options });
const EVIDENCE = {
  pages: [{ name: 'starter', url: URL }, { name: 'guide', url: guide }, { name: 'hub', url: '/tools/' }],
  results: [example('moving', 'Five reviews across the starter list'), example('solo', 'Furnished, solo Essentials')],
  errors: [example('empty', 'No entries selected')],
  print: [
    example('starter', '15 starter entries, unmarked', ['unmarked']),
    example('moving', 'First move with current statuses'),
    example('essentials', '38 Essentials'),
    example('comprehensive', 'All 106 suggestions'),
    example('long', 'Category view with maximum length title, category and note'),
    example('maximum', '200 selected entries')
  ]
};
module.exports = { URL, guide, SCENARIOS, fill, EVIDENCE };
