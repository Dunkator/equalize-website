/* Guide layout (W04 §8; plan §7, step 8b): body processing, substance rules
   and the built dev fixtures. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const paths = require('../helpers/paths.cjs');
const { buildSite } = require('../helpers/builds.cjs');
const { guideBody, guideIssues, slugify } = require(path.join(paths.root, 'lib/content/guide.cjs'));

test('guideBody: H2 ids from their text, unique and never a layout id; contents in order; reading time', () => {
  const out = guideBody('<h2>Equal shares</h2><p>a</p><h2 class="x">Équal <em>shares</em></h2><h2>Sources</h2><h2 id="kept">Mine</h2><h3>Not listed</h3>');
  assert.deepEqual(out.toc, [
    { id: 'equal-shares', text: 'Equal shares' },
    { id: 'equal-shares-2', text: 'Équal shares' },
    { id: 'sources-2', text: 'Sources' },
    { id: 'kept', text: 'Mine' }
  ]);
  assert.match(out.html, /<h2 class="x" id="equal-shares-2">Équal <em>shares<\/em><\/h2>/);
  assert.match(out.html, /<h2 id="kept">Mine<\/h2>/);
  assert.equal(out.minutes, 1);
  assert.equal(guideBody('<p>' + 'word '.repeat(401) + '</p>').minutes, 3);
  assert.equal(slugify('Rent &amp; bills: who pays?'), 'rent-bills-who-pays');
  assert.equal(slugify('£££'), 'section');
});

const page = ({ points = 3, example = true, cards = 1, order = null, released = true } = {}) => {
  const regions = order || ['breadcrumb', 'header', 'keypoints', 'body', 'faqs', 'related', 'app'];
  const parts = {
    breadcrumb: '<nav data-region="breadcrumb"></nav>',
    header: '<div data-region="header"><p class="guide-meta" id="guide-meta">By the Equalize team · Last reviewed <time datetime="2026-12-21">21 December 2026</time> · 2 min read</p></div>',
    keypoints: `<section data-region="keypoints"><ul>${'<li>x</li>'.repeat(points)}</ul></section>`,
    body: `<div data-region="body"><div><p>nested</p></div>${example ? '<div class="example">e</div>' : ''}${'<aside class="inline-tool acc-money">t</aside>'.repeat(cards)}</div>`,
    faqs: '<section data-region="faqs"></section>',
    related: '<section data-region="related"></section>',
    app: '<section data-region="app"></section>'
  };
  return `<main data-layout="guide" data-release="${released ? 'released' : 'preview'}">${regions.map(r => parts[r]).join('')}</main>`;
};

test('guideIssues: key points 3 to 5, worked example or table when released, at most two inline cards, region order', () => {
  assert.deepEqual(guideIssues(page(), { released: true }), []);
  assert.deepEqual(guideIssues(page({ points: 2 }), { released: true }), ['key points: 2 (needs 3 to 5)']);
  assert.deepEqual(guideIssues(page({ points: 6 }), { released: true }), ['key points: 6 (needs 3 to 5)']);
  assert.deepEqual(guideIssues(page({ example: false }), { released: true }), ['a released guide needs a worked example or a comparison table in the body']);
  assert.deepEqual(guideIssues(page({ example: false }), { released: false }), [], 'previews may be unfinished');
  assert.deepEqual(guideIssues(page({ cards: 3 }), { released: true }), ['inline tool cards: 3 (at most 2)']);
  assert.match(guideIssues(page({ order: ['breadcrumb', 'header', 'body', 'keypoints', 'app'] }), { released: true }).join(), /out of order/);
  assert.match(guideIssues(page({ order: ['breadcrumb', 'header', 'body', 'app'] }), { released: true }).join(), /missing region "keypoints"/);
  // A table counts as the comparison.
  assert.deepEqual(guideIssues(page({ example: false }).replace('<p>nested</p>', '<table><tr><td>1</td></tr></table>'), { released: true }), []);
});

test('built guide fixtures: layout, contents, dates, structured data and gating', () => {
  const dev = buildSite({ EQUALIZE_DEV: '1', EQUALIZE_PREVIEW: '1' }, 'guides');
  try {
    const html = dev.read('dev/guides/fixture-split-guide/index.html');
    // Anatomy order.
    const order = ['data-region="breadcrumb"', 'class="eyebrow"', 'class="page-title"', 'class="lede"', 'class="guide-meta"', 'class="toc-mobile"',
      'data-region="keypoints"', 'data-region="body"', 'data-region="faqs"', 'data-region="sources"', 'class="guide-rail"', 'data-region="related"', 'data-region="app"'];
    const at = order.map(s => html.indexOf(s));
    assert.ok(at.every(i => i > -1), order.filter((s, i) => at[i] === -1).join());
    assert.deepEqual([...at].sort((a, b) => a - b), at);
    // Every contents link resolves to an id on the page; the rail and the mobile list match.
    const rail = [...html.slice(html.indexOf('class="guide-rail"')).matchAll(/<li><a href="#([^"]+)">/g)].map(m => m[1]);
    const mobile = [...html.slice(html.indexOf('class="toc-mobile"'), html.indexOf('data-region="keypoints"')).matchAll(/<li><a href="#([^"]+)">/g)].map(m => m[1]);
    assert.deepEqual(rail, ['equal-shares', 'agreed-weights', 'comparing-the-two', 'equal-shares-2', 'faqs', 'sources']);
    assert.deepEqual(mobile, rail);
    for (const id of rail) assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, id);
    // Dates: visible = Article dateModified = sitemap lastmod.
    const visible = html.match(/class="guide-meta"[^>]*>By the Equalize team · Last reviewed <time datetime="([^"]+)">21 December 2026<\/time> · (\d+) min read/);
    assert.ok(visible);
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
    const article = blocks.find(b => b['@type'] === 'Article');
    assert.equal(article.headline, html.match(/<h1 class="page-title">([^<]+)<\/h1>/)[1]);
    assert.equal(article.dateModified, visible[1]);
    assert.equal(article.datePublished, '2026-12-20');
    const sitemap = dev.read('sitemap.xml');
    const loc = sitemap.indexOf('<loc>https://equalizeapp.com/dev/guides/fixture-split-guide/</loc>');
    assert.ok(loc > -1);
    assert.equal(sitemap.slice(loc).match(/<lastmod>([^<]+)<\/lastmod>/)[1], visible[1]);
    // Inline cards: only released tools render.
    assert.equal((html.match(/class="inline-tool\b/g) || []).length, 1);
    assert.doesNotMatch(html, /fixture-preview/);
    // Related: the tool first; the preview guide is never linked.
    assert.match(html, /<h2 id="related-title">Try the tool<\/h2>/);
    assert.doesNotMatch(html, /fixture-rota-guide/);
    // App section: same tab on guides.
    assert.match(html, /data-placement="guide-end"/);
    assert.doesNotMatch(html.slice(html.indexOf('id="get-equalize"')), /target="_blank"/);
    // Sources are plain links, never tracked.
    assert.match(html, /<li><a href="https:\/\/example\.com\/rounding">Rounding money amounts fairly<\/a>, Equalize fixture source\.<\/li>/);

    const preview = dev.read('dev/guides/fixture-rota-guide/index.html');
    assert.match(preview, /<meta name="robots" content="noindex">/);
    assert.doesNotMatch(preview, /application\/ld\+json/);
    assert.doesNotMatch(preview, /data-region="faqs"/, 'no Questions section without FAQs');
    assert.doesNotMatch(preview, /class="toc-mobile"/, 'no contents list for a single section');
    assert.equal(sitemap.includes('fixture-rota-guide'), false);

    const hub = dev.read('dev/guides/index.html');
    assert.match(hub, /href="\/dev\/guides\/fixture-split-guide\/"/);
    assert.doesNotMatch(hub, /href="\/dev\/guides\/fixture-rota-guide\/"/);
    // The tool links back to its guide.
    assert.match(dev.read('dev/tools/fixture-split/index.html'), /class="tcard__kind">Guide<\/span>\s*<h3 class="tcard__title"><a href="\/dev\/guides\/fixture-split-guide\/">/);

    // CR-6: app section variant. Default money for money pages, household for
    // every other category; front matter appVariant overrides it.
    const nav = require(path.join(paths.root, 'src/_data/nav.js'));
    const appHeading = rel => dev.read(rel).match(/id="get-equalize-title">([^<]+)</)[1].replace(/&#39;/g, "'");
    assert.equal(appHeading('dev/tools/fixture-split/index.html'), nav.appSection.money.heading);
    assert.equal(appHeading('dev/guides/fixture-split-guide/index.html'), nav.appSection.money.heading);
    assert.equal(appHeading('dev/tools/fixture-rota/index.html'), nav.appSection.household.heading);
    assert.equal(appHeading('dev/guides/fixture-rota-guide/index.html'), nav.appSection.general.heading, 'appVariant: general');
    assert.match(dev.read('dev/tools/fixture-rota/index.html'), /<span>Assign chores to people in your household<\/span>/);
    // CR-6: contextual inline card wording, escaped, with the tool's H1 kept in the accessible name.
    assert.match(preview, /<aside class="inline-tool acc-chores" aria-label="Try the Chore rota fixture">/);
    assert.match(preview, /<p class="inline-tool__text">Try it with your weekly jobs<small>Pick the jobs under “Food &amp; shopping” first\.<\/small><\/p>/);
    assert.match(preview, /href="\/dev\/tools\/fixture-rota\/">Build your rota<span class="sr-only">: Chore rota fixture<\/span><\/a>/);
    // Without wording the card keeps its defaults (H1, question, CR-3 action).
    assert.match(html, /<p class="inline-tool__text">Shared cost splitter fixture<small>How should we share one cost, equally or by agreed weights\?<\/small><\/p><a class="btn btn-outline btn-sm" href="\/dev\/tools\/fixture-split\/">Try it with your numbers</);
  } finally {
    dev.cleanup();
  }
});

/* WCAG 1.4.10: a table in a tool or guide page always sits in a labelled, focusable scroll
   region, so a wide table scrolls inside it instead of widening the page at 320 px and 200% text. */
test('tables in tool and guide pages are wrapped in a labelled scroll region', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const dir = path.join(__dirname, '..', '..', 'src', 'tools');
  const bare = [];
  for (const slug of fs.readdirSync(dir)) {
    for (const file of ['index.njk', 'guide.njk']) {
      const p = path.join(dir, slug, file);
      if (!fs.existsSync(p)) continue;
      const src = fs.readFileSync(p, 'utf8');
      for (const m of src.matchAll(/<table\b/g)) {
        const before = src.slice(Math.max(0, m.index - 200), m.index);
        if (!/<div class="table-wrap" role="region" aria-labelledby="[^"]+" tabindex="0">\s*$/.test(before)) bare.push(`${slug}/${file}`);
      }
    }
  }
  assert.deepEqual(bare, []);
});
