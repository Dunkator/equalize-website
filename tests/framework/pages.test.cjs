/* Framework page safety (plan §6, §14.1): CSP-clean markup, JSON-LD, internal
   links, release gating in the output. Applied to every framework page in the
   build (none before Phase 2); each scanner is first proven on fixtures. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const paths = require('../helpers/paths.cjs');
const fw = require('../helpers/framework.cjs');

const pages = fw.frameworkPages(paths.walk());
const html = f => fs.readFileSync(path.join(paths.SITE, f), 'utf8');
const exists = url => {
  const p = decodeURI(url).replace(/^\//, '');
  const candidates = p === '' || p.endsWith('/') ? [p + 'index.html'] : [p, p + '/index.html'];
  return candidates.some(c => fs.existsSync(path.join(paths.SITE, c)) && fs.statSync(path.join(paths.SITE, c)).isFile());
};

test('scanner self-test: CSP', () => {
  assert.deepEqual(fw.cspIssues('<script type="module" src="/tools/x/tool.js"></script><script type="application/ld+json">{}</script>'), []);
  assert.deepEqual(fw.cspIssues('<script>alert(1)</script>'), ['inline <script>', 'script element with inline content']);
  assert.deepEqual(fw.cspIssues('<script src="https://cdn.example/x.js"></script>'), ['script from another origin: https://cdn.example/x.js']);
  assert.deepEqual(fw.cspIssues('<button onclick="x()">Go</button>'), ['inline handler onclick']);
  assert.deepEqual(fw.cspIssues('<a href="javascript:void(0)">x</a>'), ['javascript: URL']);
});

test('scanner self-test: JSON-LD', () => {
  assert.deepEqual(fw.jsonLdIssues('<script type="application/ld+json">{"@type":"WebApplication","name":"A \\u003c B"}</script>'), []);
  assert.deepEqual(fw.jsonLdIssues('<script type="application/ld+json">{"@type":"FAQPage"}</script>'), ['JSON-LD @type not allowed: FAQPage']);
  assert.deepEqual(fw.jsonLdIssues('<script type="application/ld+json">{"@type":"Article","x":"a & b"}</script>'), ['JSON-LD contains an unescaped <, >, & or line separator']);
  assert.deepEqual(fw.jsonLdIssues('<script type="application/ld+json">{bad</script>'), ['JSON-LD does not parse']);
});

test('scanner self-test: links', () => {
  const ok = u => u === '/tools/' || u === '/privacy.html';
  assert.deepEqual(fw.linkIssues('<a href="/tools/">Free tools</a> <a href="/privacy.html#x">Privacy Policy</a> <a href="https://x.test">X</a>', ok), []);
  assert.deepEqual(fw.linkIssues('<a href="/missing/">Rent split calculator</a>', ok), ['broken internal link /missing/']);
  assert.deepEqual(fw.linkIssues('<a href="/tools/"> Read <b>more</b> </a>', ok), ['vague link text "Read more"']);
});

test('framework pages: CSP-clean (no inline script or handlers; JSON-LD allowed)', () => {
  for (const f of pages) assert.deepEqual(fw.cspIssues(html(f)), [], f);
});

test('framework pages: JSON-LD parses, is allowlisted and escaped', () => {
  for (const f of pages) assert.deepEqual(fw.jsonLdIssues(html(f)), [], f);
});

test('framework pages: internal links resolve and link text is descriptive', () => {
  for (const f of pages) assert.deepEqual(fw.linkIssues(html(f), exists), [], f);
});

test('this build has no preview or draft page and no noindex framework page (production mode)', () => {
  // npm test builds in production mode: only released pages may exist, and they are indexable.
  for (const f of pages) assert.doesNotMatch(html(f), /<meta name="robots" content="noindex">/, f);
});
