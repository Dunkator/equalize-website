/* Discovery rules and structured data (plan §5, §6) and the tool region check
   (W04 proposal §7.1), on fixture items. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const categories = require('../../src/_data/categories.js');
const d = require('../../lib/content/discovery.cjs');
const { regionIssues, regionHtml } = require('../../lib/content/regions.cjs');

const site = { url: 'https://equalizeapp.com' };
const tool = (id, category, order, over = {}) => ({
  url: `/tools/${id}/`,
  data: { type: 'tool', release: { status: 'released' }, editorial: { reviewed: '2027-01-15' },
    seo: { h1: id.toUpperCase(), description: 'd' }, tool: { id, category, related: [], guides: [], ...over }, hub: { order } }
});
const T = {
  rent: tool('rent', 'money', 10, { related: ['bills', 'nope'] }),
  bills: tool('bills', 'money', 20),
  settle: tool('settle', 'money', 30),
  chart: tool('chart', 'chores', 10),
  list: tool('list', 'chores', 20),
  shop: tool('shop', 'shopping', 10),
  draft: { ...tool('draft', 'money', 1), data: { ...tool('draft', 'money', 1).data, release: { status: 'preview' } } }
};

test('released tools are ordered by category, then hub order; preview items are excluded', () => {
  const out = d.releasedTools(Object.values(T), categories).map(t => t.data.tool.id);
  assert.deepEqual(out, ['rent', 'bills', 'settle', 'chart', 'list', 'shop']);
});

test('toolsByCategory keeps only categories with a released tool', () => {
  const groups = d.toolsByCategory(d.releasedTools([T.rent, T.chart], categories), categories);
  assert.deepEqual(groups.map(g => [g.category.id, g.tools.length]), [['money', 1], ['chores', 1]]);
  assert.deepEqual(d.toolsByCategory([], categories), []);
});

test('related: editorial order first, filtered to released; top-up to min(2, released - 1)', () => {
  const all = d.releasedTools(Object.values(T), categories);
  const ids = item => d.relatedTools(item, all, categories).map(t => t.data.tool.id);
  // rent lists bills (released) and nope (unknown): bills, then top up from the same category by hub order.
  assert.deepEqual(ids(T.rent), ['bills', 'settle']);
  // chart: no editorial list; same category first, then the nearest category (money before shopping).
  assert.deepEqual(ids(T.chart), ['list', 'rent']);
  // shop: nothing in its category; the nearest category (chores, distance 10) before money (distance 20).
  assert.deepEqual(ids(T.shop), ['chart', 'list']);
  // Only one other released tool: target is 1.
  assert.deepEqual(d.relatedTools(T.rent, [T.rent, T.chart], categories).map(t => t.data.tool.id), ['chart']);
  // Alone: nothing.
  assert.deepEqual(d.relatedTools(T.rent, [T.rent], categories), []);
  // Editorial lists longer than two are kept in full.
  const three = tool('three', 'money', 5, { related: ['shop', 'chart', 'bills'] });
  assert.deepEqual(d.relatedTools(three, all, categories).map(t => t.data.tool.id), ['shop', 'chart', 'bills']);
});

test('hubFor and inSpace: real pages and /dev/ fixtures never discover each other (Wave 1)', () => {
  const real = { url: '/tools/', data: { type: 'hub', hub: { id: 'tools', lists: 'tools' } } };
  const fixture = { url: '/dev/tools/', data: { type: 'hub', hub: { id: 'dev-tools', lists: 'tools' } } };
  assert.equal(d.hubFor([fixture, real], 'tools', '/tools/rent-split-calculator/'), real);
  assert.equal(d.hubFor([fixture, real], 'tools', '/dev/tools/fixture-split/'), fixture);
  assert.equal(d.hubFor([fixture], 'tools', '/tools/rent-split-calculator/'), undefined);
  assert.equal(d.hubFor([real], 'tools', '/dev/tools/fixture-split/'), undefined);
  assert.equal(d.hubFor([fixture], 'guides', '/dev/'), undefined);
  assert.deepEqual(d.inSpace([fixture, real], '/guides/x/'), [real]);
  assert.deepEqual(d.inSpace([fixture, real], '/dev/guides/'), [fixture]);
});

test('breadcrumbs: middle crumb links only when its hub is built', () => {
  const hubs = { tools: { url: '/tools/' } };
  assert.deepEqual(d.breadcrumbs(T.rent.data, '/tools/rent/', hubs), [
    { name: 'Home', url: '/' }, { name: 'Free tools', url: '/tools/' }, { name: 'RENT', url: '/tools/rent/', current: true }]);
  assert.equal(d.breadcrumbs(T.rent.data, '/tools/rent/', {})[1].url, null);
  const hubData = { type: 'hub', seo: { h1: 'Free tools for shared households' }, hub: { lists: 'tools' } };
  assert.deepEqual(d.breadcrumbs(hubData, '/tools/', hubs), [{ name: 'Home', url: '/' }, { name: 'Free tools', url: '/tools/', current: true }]);
});

test('JSON-LD: escaped so content can never close <script>; released pages only; allowlisted types', () => {
  const text = d.jsonLdText({ name: 'A </script><b>&\u2028\u2029' });
  assert.doesNotMatch(text, /[<>&\u2028\u2029]/);
  assert.deepEqual(JSON.parse(text), { name: 'A </script><b>&\u2028\u2029' });
  const hubs = { tools: { url: '/tools/' } };
  const blocks = d.jsonLdBlocks(T.rent.data, '/tools/rent/', { site, hubs });
  assert.deepEqual(blocks.map(b => b['@type']), ['BreadcrumbList', 'WebApplication']);
  const app = blocks[1];
  assert.equal(app.name, 'RENT');
  assert.equal(app.applicationCategory, 'FinanceApplication');
  assert.equal(app.dateModified, '2027-01-15');
  assert.equal(app.isAccessibleForFree, true);
  for (const banned of ['offers', 'aggregateRating', 'review']) assert.equal(app[banned], undefined);
  assert.equal(d.jsonLdBlocks(T.chart.data, '/tools/chart/', { site, hubs })[1].applicationCategory, 'LifestyleApplication');
  assert.deepEqual(d.jsonLdBlocks(T.draft.data, '/tools/draft/', { site, hubs }), []);
  const guide = { type: 'guide', release: { status: 'released' }, editorial: { published: '2027-01-10', reviewed: '2027-01-15' },
    seo: { h1: 'How to split rent fairly', description: 'g' }, guide: { id: 'g', tools: [] } };
  const article = d.jsonLdBlocks(guide, '/guides/g/', { site, hubs: {} })[1];
  assert.deepEqual([article['@type'], article.headline, article.datePublished, article.dateModified, article.author.name],
    ['Article', 'How to split rent fairly', '2027-01-10', '2027-01-15', 'Equalize']);
});

test('sitemap entries come from released content only, with the reviewed date', () => {
  const entries = d.contentSitemapEntries(Object.values(T), site);
  assert.equal(entries.length, 6);
  assert.deepEqual(entries[0], { loc: 'https://equalizeapp.com/tools/bills/', lastmod: '2027-01-15' });
  assert.equal(entries.some(e => e.loc.includes('draft')), false);
});

test('displayDate is en-GB and never shifts a day', () => {
  assert.equal(d.displayDate('2027-01-15'), '15 January 2027');
  assert.equal(d.displayDate(new Date('2027-03-01T00:00:00Z')), '1 March 2027');
  assert.equal(d.displayDate('nope'), '');
});

const REGIONS = released => `<nav data-region="breadcrumb"></nav><div data-region="header"></div>
<form data-region="workspace" hidden></form><section data-region="result" hidden><div data-region="export"></div>
<aside data-region="bridge"></aside></section><div data-region="education"><section data-region="method">${released ? '<p>M</p>' : ''}</section>
<section data-region="example">${released ? '<p>E</p>' : ''}</section><section data-region="faqs">${released ? '<details><summary>Q</summary></details>' : ''}</section></div>
<section data-region="app"></section>`;

test('regions: order, required regions, hidden workspace, education required to release', () => {
  assert.deepEqual(regionIssues(REGIONS(true), { released: true }), []);
  assert.deepEqual(regionIssues(REGIONS(false), { released: false }), []);
  assert.deepEqual(regionIssues(REGIONS(false), { released: true }).length, 3);
  assert.deepEqual(regionIssues(REGIONS(true).replace('data-region="bridge"', ''), { released: true }), ['missing region "bridge"']);
  assert.deepEqual(regionIssues(REGIONS(true).replace('<form data-region="workspace" hidden>', '<form data-region="workspace">'), { released: true }),
    ['the workspace form must be hidden in the static HTML (no-JS)']);
  const swapped = REGIONS(true).replace('<nav data-region="breadcrumb"></nav><div data-region="header"></div>', '<div data-region="header"></div><nav data-region="breadcrumb"></nav>');
  assert.deepEqual(regionIssues(swapped, { released: true }), ['region "header" comes before "breadcrumb"']);
  assert.equal(regionHtml('<section data-region="x"><section>a</section>b</section>c', 'x'), '<section>a</section>b');
});
