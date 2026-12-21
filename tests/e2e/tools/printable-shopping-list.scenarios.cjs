'use strict';

const URL = '/tools/printable-shopping-list/';
const GUIDE = '/guides/how-to-organise-a-grocery-list/';
const SCENARIOS = {
  S02: { starters: ['pantry-basics'], alias: '  COURGETTE ', match: 'Zucchini', total: 8 },
  S03: { rows: [['Bread', 'bakery', '2 loaves'], ['Pears', 'produce', '4 ripe'], ['Bread', 'other', '1 gluten-free']], total: 3 },
  weekly: {
    starters: ['fresh-essentials', 'pantry-basics'],
    rows: [['Lemons', 'produce', '3'], ['Fish fingers', 'frozen', '1 box'], ['Bin bags', 'household', '1 roll']],
    total: 19
  },
  long: {
    rows: Array.from({ length: 52 }, (_, i) => ['Loose vegetables for soup ' + (i + 1), 'produce', '2 large bunches']),
    total: 52
  },
  maximum: {
    rows: Array.from({ length: 200 }, (_, i) => ['Item ' + String(i + 1).padStart(3, '0') + 'W'.repeat(92), 'other', 'M'.repeat(40)]),
    total: 200
  },
  empty: { total: 0 }
};

async function add(page, [title, category = 'other', quantity = '']) {
  await page.fill('#f-title', title);
  await page.fill('#f-quantity', quantity);
  await page.selectOption('#f-category', category);
  await page.click('#add-item');
}

async function fill(page, scenario) {
  if (scenario.starters) {
    await page.click('#browse summary');
    for (const starter of scenario.starters) await page.click('#' + starter);
    await page.click('#browse summary');
  }
  // Large fixtures use the same DOM controls and click handlers without
  // hundreds of automation round trips and scrolls.
  if (scenario.rows?.length > 30) {
    await page.evaluate(rows => {
      const field = id => document.getElementById(id);
      for (const [title, category, quantity] of rows) {
        field('f-title').value = title;
        field('f-category').value = category;
        field('f-quantity').value = quantity;
        field('add-item').click();
      }
    }, scenario.rows);
  } else {
    for (const row of scenario.rows || []) await add(page, row);
  }
}

const weekly = { name: 'weekly', scenario: SCENARIOS.weekly, what: 'Two starters plus three personal items' };
const EVIDENCE = {
  pages: [{ name: 'tool', url: URL }, { name: 'guide', url: GUIDE }],
  results: [weekly, { name: 'small', scenario: SCENARIOS.S03, what: 'Matching titles in separate categories' }],
  errors: [{ name: 'empty', scenario: SCENARIOS.empty, what: 'Building without any items' }],
  print: [weekly, { name: 'long', scenario: SCENARIOS.long, what: 'Repeated category and longer labels' },
    { name: 'maximum', scenario: SCENARIOS.maximum, what: '200 items at both text limits' }]
};
module.exports = { URL, GUIDE, SCENARIOS, EVIDENCE, fill, add };
