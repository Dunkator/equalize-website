/* Plan step 9: the copy-me template, the dev-only gallery and the reference
   fixture tool. The template must validate and resolve as-is (so a copy is a
   working start) yet never be built; the gallery exists only in dev builds;
   the fixture page carries every wired part and stays within the tool budgets. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const matter = require('gray-matter');
const paths = require('../helpers/paths.cjs');
const fw = require('../helpers/framework.cjs');
const { buildSite, urlExists } = require('../helpers/builds.cjs');
const { validateContent } = require('../../lib/content/validate.cjs');

const SRC = path.join(paths.root, 'src');
const TEMPLATE = path.join(SRC, 'tools', '_template');
const dev = buildSite({ EQUALIZE_DEV: '1', EQUALIZE_PREVIEW: '1' }, 'reference');
test.after(() => dev.cleanup());

const blocks = src => [...src.matchAll(/{%-?\s*block\s+(\w+)/g)].map(m => m[1]);

test('template: front matter passes the real build validator as a draft, with the fixture\'s blocks', () => {
  const src = fs.readFileSync(path.join(TEMPLATE, 'index.njk'), 'utf8');
  const { data } = matter(src);
  assert.equal(data.type, 'tool');
  assert.equal(data.release.status, 'draft', 'a copy starts as a draft');
  const schema = require('../../src/_data/contentSchema.js');
  for (const field of schema.types.tool.required) {
    assert.notEqual(field.split('.').reduce((o, k) => (o == null ? undefined : o[k]), data), undefined, field);
  }
  const { errors } = validateContent([{ inputPath: './src/tools/your-tool-slug/index.njk', data }], {
    schema, categories: require('../../src/_data/categories.js'),
    bridgeKeys: new Set(Object.keys(require('../../src/_data/bridge.js'))),
    icons: new Set(Object.keys(require('../../src/_data/icons.js'))),
    today: new Date().toISOString().slice(0, 10)
  });
  assert.deepEqual(errors, []);
  const fixture = fs.readFileSync(path.join(SRC, 'dev/tools/fixture-split/index.njk'), 'utf8');
  assert.deepEqual(blocks(src), blocks(fixture));
  assert.match(src, /data-text="Person {n}"/);
  for (const f of ['tool.js', 'messages.js', 'print-model.js', 'README.md']) assert.ok(fs.existsSync(path.join(TEMPLATE, f)), f);
});

test('template: scripts import only site files that exist, and use the core through runCore', () => {
  // src/js/ is served at /js/, so the template's graph resolves against src/.
  const graph = fw.moduleGraph(SRC, 'tools/_template/tool.js');
  assert.ok(graph.includes('tools/_template/messages.js') && graph.includes('tools/_template/print-model.js'));
  assert.ok(graph.includes('js/core/money/index.mjs') && graph.includes('js/adapters/run-core.js'));
  const tool = fs.readFileSync(path.join(TEMPLATE, 'tool.js'), 'utf8');
  for (const fn of ['parseMoney', 'allocateEqual']) assert.match(tool, new RegExp(`runCore\\(${fn},`), fn + ' through runCore');
});

test('template: never built or copied, in production or dev', () => {
  for (const files of [paths.walk(), dev.files()]) {
    assert.deepEqual(files.filter(f => /_template|your-tool/.test(f)), []);
  }
});

test('gallery: dev only, noindex, no structured data, not in the sitemap; links resolve; ids unique', () => {
  assert.equal(fs.existsSync(path.join(paths.SITE, 'dev')), false, 'production has no /dev/');
  const html = dev.read('dev/index.html');
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.doesNotMatch(html, /application\/ld\+json/);
  assert.doesNotMatch(dev.read('sitemap.xml'), /\/dev\/<\/loc>/);
  assert.deepEqual(fw.cspIssues(html), []);
  assert.deepEqual(fw.linkIssues(html, url => urlExists(dev, url)), []);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
  // Every shared component and state is on show.
  for (const cls of ['notice', 'wstep', 'fgrid', 'money', 'rcards', 'checks', 'more', 'esum', 'field--error', 'ferr', 'row-card__fields', 'actions',
    'rstatus', 'stale', 'tiles', 'tile--person', 'data stack', 'transfers', 'agenda', 'callout--tip', 'callout--note', 'callout--warning',
    'export', 'bridge', 'keypoints', 'example', 'inline-tool', 'faqs', 'btn-primary', 'btn-secondary', 'btn-link', 'cards']) {
    assert.match(html, new RegExp(`class="[^"]*\\b${cls}\\b`), cls);
  }
  for (const url of ['/dev/tools/fixture-split/', '/dev/tools/fixture-rota/', '/dev/tools/', '/dev/guides/', '/dev/guides/fixture-split-guide/']) {
    assert.match(html, new RegExp(`href="${url}"`), url);
  }
});

test('fixture tool: the built page wires the form, exports and print; its scripts resolve and fit the budgets', () => {
  const html = dev.read('dev/tools/fixture-split/index.html');
  for (const s of ['id="f-total"', 'id="f-currency"', 'name="method" value="equal" checked', 'name="method" value="weighted"', 'data-rows="members"',
    'id="f-members-{i}-name"', 'id="f-members-{i}-weight"', 'data-filename="shared-cost.csv"', 'id="print-primitives"', 'data-print-root',
    'id="result-table"', 'id="result-method"', 'data-action="print"', 'data-action="csv"', 'data-action="copy"']) {
    assert.ok(html.includes(s), s);
  }
  assert.match(html, /<script type="module" src="\/dev\/tools\/fixture-split\/tool\.js"><\/script>/);
  const graph = fw.moduleGraph(dev.dir, 'dev/tools/fixture-split/tool.js');
  for (const f of ['dev/tools/fixture-split/messages.js', 'dev/tools/fixture-split/print-model.js', 'js/core/money/index.mjs', 'js/ui/print.js', 'js/ui/csv.js', 'js/ui/copy.js']) {
    assert.ok(graph.includes(f), f);
  }
  // Identity comes from the household core's public index (js/ui/identity.js); Batch 2 never loads (C-3).
  assert.ok(!graph.some(f => f.startsWith('js/core/batch2/')), 'a money tool never loads Batch 2');
  const size = f => fw.gzipSize(fs.readFileSync(path.join(dev.dir, f)));
  assert.ok(size('dev/tools/fixture-split/index.html') <= fw.BUDGETS.toolHtml);
  assert.ok(graph.filter(f => !f.startsWith('js/core/')).reduce((n, f) => n + size(f), 0) <= fw.BUDGETS.toolJs);
  assert.ok(graph.reduce((n, f) => n + size(f), 0) <= fw.BUDGETS.toolJsWithCores);
});
