/* Contextual app promotion (D-9, 21 Dec 2026): each household tool shows its
   approved bridge and app-section copy, and every tool and guide shows the
   genuine app screen that matches its purpose. Rehearsal build (preview pages
   built as released). The copy itself is data (src/_data/bridge.js, nav.js);
   these checks pin the wiring, not the wording. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const paths = require('../helpers/paths.cjs');
const { buildSite } = require('../helpers/builds.cjs');

const bridge = require(path.join(paths.root, 'src/_data/bridge.js'));
const nav = require(path.join(paths.root, 'src/_data/nav.js'));

let site;
test.before(() => { site = buildSite({ EQUALIZE_REHEARSE: '1' }, 'promo'); });
test.after(() => site && site.cleanup());

// Nunjucks escapes apostrophes and ampersands; compare on decoded text.
const text = html => html.replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"');
const appHeading = html => text(html.match(/id="get-equalize-title">([^<]+)</)[1]);
const phone = html => html.match(/class="appsec__phone"><img src="\/images\/([^"]+)"/)[1];

const HOUSEHOLD = {
  'cleaning-schedule-generator': 'cleaning-schedule',
  'chore-chart-generator': 'chore-chart',
  'first-apartment-checklist': 'first-apartment',
  'printable-shopping-list': 'shopping-list',
  'mental-load-checklist': 'mental-load'
};

test('D-9: the five household tools carry their own approved bridge and app-section copy', () => {
  for (const [slug, key] of Object.entries(HOUSEHOLD)) {
    const html = site.read(`tools/${slug}/index.html`);
    assert.ok(bridge[key], `bridge entry ${key}`);
    assert.ok(text(html).includes(bridge[key].heading), `${slug}: bridge heading`);
    assert.ok(text(html).includes(bridge[key].explanation), `${slug}: bridge explanation`);
    assert.equal(appHeading(html), nav.appSection[key].heading, `${slug}: app-section heading`);
    for (const point of nav.appSection[key].points) assert.ok(text(html).includes(point), `${slug}: ${point}`);
    // The subscription disclosure and free-tool reassurance stay.
    assert.ok(text(html).includes(nav.appSection.fine), `${slug}: subscription disclosure`);
    assert.ok(text(html).includes(bridge[key].reassurance), `${slug}: reassurance`);
  }
  // The generic entry stays for the wave 1 checklist, whose page is unchanged.
  assert.ok(text(site.read('tools/household-chores-checklist/index.html')).includes(bridge['chores-checklist'].heading));
  assert.equal(appHeading(site.read('tools/household-chores-checklist/index.html')), nav.appSection.household.heading);
});

test('D-9: household guides keep the approved household default; money pages keep the money copy', () => {
  for (const g of ['how-to-plan-a-cleaning-routine', 'how-to-rotate-household-chores', 'what-to-buy-first-for-a-new-flat', 'how-to-organise-a-grocery-list', 'how-to-share-the-mental-load']) {
    assert.equal(appHeading(site.read(`guides/${g}/index.html`)), nav.appSection.household.heading, g);
  }
  for (const slug of ['rent-split-calculator', 'split-bills-by-income', 'shared-expense-splitter', 'household-bills-calculator', 'grocery-budget-calculator', 'monthly-bill-tracker']) {
    assert.equal(appHeading(site.read(`tools/${slug}/index.html`)), nav.appSection.money.heading, slug);
  }
});

test('app screens match each page\'s purpose and exist (genuine screens only)', () => {
  const expected = {
    'tools/rent-split-calculator/': 'money.jpeg',
    'tools/split-bills-by-income/': 'money.jpeg',
    'tools/household-bills-calculator/': 'money.jpeg',
    'tools/monthly-bill-tracker/': 'money.jpeg',
    'tools/shared-expense-splitter/': 'monthly-report.jpeg',
    'tools/grocery-budget-calculator/': 'shopping.jpeg',
    'tools/printable-shopping-list/': 'shopping.jpeg',
    'tools/first-apartment-checklist/': 'shopping.jpeg',
    'tools/household-chores-checklist/': 'chores.jpeg',
    'tools/chore-chart-generator/': 'chores.jpeg',
    'tools/cleaning-schedule-generator/': 'chores.jpeg',
    'tools/mental-load-checklist/': 'chores.jpeg',
    'guides/how-to-set-a-grocery-budget/': 'shopping.jpeg',
    'guides/how-to-organise-a-grocery-list/': 'shopping.jpeg',
    'guides/what-to-buy-first-for-a-new-flat/': 'shopping.jpeg',
    'guides/how-to-share-the-mental-load/': 'chores.jpeg',
    'guides/how-to-split-shared-expenses/': 'monthly-report.jpeg',
    'guides/how-to-split-rent/': 'money.jpeg'
  };
  for (const [url, file] of Object.entries(expected)) assert.equal(phone(site.read(url + 'index.html')), file, url);
  for (const [file] of Object.values(nav.appPhones.images)) assert.ok(site.exists('images/' + file), file);
  // Every registered override names a known screen.
  for (const key of [...Object.values(nav.appPhones.tools), ...Object.values(nav.appPhones.categories)]) assert.ok(nav.appPhones.images[key], key);
});
