/* End-to-end release gating and framework pages (plan §2.2, §5, §6, §14.1),
   on the dev fixtures in src/dev/ (W05 handover §6 step 4):

   - a dev + Preview build (EQUALIZE_DEV=1 EQUALIZE_PREVIEW=1) writes released
     and preview fixtures, never drafts; preview pages are noindex and absent
     from the hub, related lists, the footer and the sitemap; released fixtures
     appear in all of them;
   - a Vercel Preview build ignores EQUALIZE_DEV, so /dev/ never exists there;
   - the production build (npm test's _site/) has no /dev/ and no framework page.
   Every framework page in the dev build also passes the CSP, JSON-LD, link and
   region scanners, and its canonical, og:url, sitemap loc and last breadcrumb
   item agree. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const paths = require('../helpers/paths.cjs');
const fw = require('../helpers/framework.cjs');
const { regionIssues, regionHtml } = require('../../lib/content/regions.cjs');
const { buildSite, urlExists } = require('../helpers/builds.cjs');

const dev = buildSite({ EQUALIZE_DEV: '1', EQUALIZE_PREVIEW: '1' }, 'dev');
const vercelPreview = buildSite({ VERCEL: '1', VERCEL_ENV: 'preview', EQUALIZE_DEV: '1' }, 'vercel-preview');
test.after(() => { dev.cleanup(); vercelPreview.cleanup(); });

const pages = dev.files().filter(f => /^dev\/(tools|guides)\/.*index\.html$/.test(f));
const html = f => dev.read(f);

test('dev + Preview build: released and preview fixtures are written; drafts never are', () => {
  for (const f of ['dev/tools/index.html', 'dev/tools/fixture-split/index.html', 'dev/tools/fixture-rota/index.html', 'dev/tools/fixture-preview/index.html']) {
    assert.ok(dev.exists(f), f);
  }
  assert.equal(dev.exists('dev/tools/fixture-draft/index.html'), false);
  assert.equal(dev.files().some(f => f.includes('fixture-draft')), false);
});

test('preview pages are noindex and carry no JSON-LD; released fixture pages carry both blocks', () => {
  const preview = html('dev/tools/fixture-preview/index.html');
  assert.match(preview, /<meta name="robots" content="noindex">/);
  assert.doesNotMatch(preview, /application\/ld\+json/);
  const released = html('dev/tools/fixture-split/index.html');
  const types = [...released.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1])['@type']);
  assert.deepEqual(types, ['BreadcrumbList', 'WebApplication']);
});

test('discovery lists released items only: hub, related, footer and sitemap', () => {
  const hub = html('dev/tools/index.html');
  assert.match(hub, /href="\/dev\/tools\/fixture-split\/"/);
  assert.match(hub, /href="\/dev\/tools\/fixture-rota\/"/);
  const sitemap = dev.read('sitemap.xml');
  for (const f of pages) {
    const url = '/' + f.replace(/index\.html$/, '');
    const isPreview = /data-release="preview"/.test(html(f));
    for (const other of pages) {
      const linked = html(other).includes(`href="${url}"`);
      if (isPreview && other !== f) assert.equal(linked, false, `${url} is linked from ${other}`);
    }
    assert.equal(sitemap.includes(`<loc>https://equalizeapp.com${url}</loc>`), !isPreview, `${url} in sitemap`);
  }
  // Footer columns are generated from released categories only (no Shopping: its only fixture is a draft).
  assert.match(hub, /<a href="\/dev\/tools\/#money">Money &amp; bills<\/a>/);
  assert.match(hub, /<a href="\/dev\/tools\/#chores">Chores &amp; cleaning<\/a>/);
  assert.doesNotMatch(hub, /#shopping/);
  // The Guides footer column lists released guides only (the preview guide never appears).
  assert.match(hub, /<h2 class="site-footer__heading">Guides<\/h2>/);
  assert.match(hub, /href="\/dev\/guides\/fixture-split-guide\/"/);
  assert.doesNotMatch(hub, /fixture-rota-guide/);
});

test('hub: categories in order with counts; only categories with a released tool render', () => {
  const hub = html('dev/tools/index.html');
  const sections = [...hub.matchAll(/<section class="cat acc-([a-z]+)" id="([a-z]+)"/g)].map(m => m[1]);
  assert.deepEqual(sections, ['money', 'chores']);
  assert.match(hub, /Money &amp; bills <span class="chips__count">1<span class="sr-only"> tool<\/span>/);
});

test('related tools: editorial order filtered to released, topped up deterministically', () => {
  const related = f => [...(regionHtml(html(f), 'related') || '').matchAll(/class="tcard__title"><a href="([^"]+)"/g)].map(m => m[1]);
  // fixture-split lists [fixture-rota, fixture-preview]; the preview one is dropped. Its guide follows the tools.
  assert.deepEqual(related('dev/tools/fixture-split/index.html'), ['/dev/tools/fixture-rota/', '/dev/guides/fixture-split-guide/']);
  assert.deepEqual(related('dev/tools/fixture-rota/index.html'), ['/dev/tools/fixture-split/']);
});

test('every dev framework page passes the CSP, JSON-LD, link and region scanners', () => {
  for (const f of pages) {
    const page = html(f);
    assert.deepEqual(fw.cspIssues(page), [], f + ' CSP');
    assert.deepEqual(fw.jsonLdIssues(page), [], f + ' JSON-LD');
    assert.deepEqual(fw.linkIssues(page, url => urlExists(dev, url)), [], f + ' links');
    if (page.includes('data-layout="tool"')) {
      assert.deepEqual(regionIssues(page, { released: /data-release="released"/.test(page), hasExport: page.includes('data-region="export"') }), [], f + ' regions');
    }
  }
});

test('canonical = og:url = sitemap loc = last BreadcrumbList item (released pages)', () => {
  const sitemap = dev.read('sitemap.xml');
  for (const f of pages) {
    const page = html(f);
    if (!/data-release="released"/.test(page)) continue;
    const canonical = page.match(/<link rel="canonical" href="([^"]+)">/)[1];
    assert.equal(page.match(/<meta property="og:url" content="([^"]+)">/)[1], canonical, f);
    assert.ok(sitemap.includes(`<loc>${canonical}</loc>`), f);
    const crumbs = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(crumbs.itemListElement.at(-1).item, canonical, f);
  }
});

test('JSON-LD name equals the H1; dateModified equals the visible Last reviewed date and the sitemap lastmod (released tools)', () => {
  const sitemap = dev.read('sitemap.xml');
  for (const f of pages) {
    const page = html(f);
    if (!/data-release="released"/.test(page) || !page.includes('data-layout="tool"')) continue;
    const app = [...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1])).find(b => b['@type'] === 'WebApplication');
    const h1 = page.match(/<h1 class="page-title">([^<]+)<\/h1>/)[1];
    assert.equal(app.name, h1);
    const visible = page.match(/<p class="edu__reviewed">Last reviewed <time datetime="([^"]+)">([^<]+)<\/time><\/p>/);
    assert.ok(visible, f + ': visible Last reviewed date');
    assert.equal(visible[1], app.dateModified);
    const loc = sitemap.indexOf(`<loc>${app.url}</loc>`);
    assert.equal(sitemap.slice(loc).match(/<lastmod>([^<]+)<\/lastmod>/)[1], app.dateModified);
  }
});

test('tool pages: workspace and result hidden in the static HTML; store badges open in a new tab with a hidden notice', () => {
  const page = html('dev/tools/fixture-split/index.html');
  assert.match(page, /<form class="workspace"[^>]*\bhidden>/);
  assert.match(page, /<section class="result"[^>]*\bhidden>/);
  for (const m of page.matchAll(/<a class="store-badge[^"]*"([^>]*)>([\s\S]*?)<\/a>/g)) {
    assert.match(m[1], /target="_blank" rel="noopener"/);
    assert.match(m[2], /<span class="sr-only"> \(opens in a new tab\)<\/span>/);
  }
  // The hub keeps same-tab store links.
  assert.doesNotMatch(html('dev/tools/index.html'), /target="_blank"/);
});

test('a Vercel Preview build ignores EQUALIZE_DEV: no /dev/ output at all', () => {
  assert.deepEqual(vercelPreview.files().filter(f => f.startsWith('dev/')), []);
  assert.equal(vercelPreview.read('sitemap.xml'), fs.readFileSync(path.join(paths.SITE, 'sitemap.xml'), 'utf8'));
});

test('the production build has no /dev/ and no framework page yet (nothing released)', () => {
  const out = paths.walk();
  assert.deepEqual(out.filter(f => f.startsWith('dev/')), []);
  assert.deepEqual(fw.frameworkPages(out), []);
});
