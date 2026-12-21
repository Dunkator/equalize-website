/* D-2 (approved 21 December 2026): build-time minification of the served ES
   modules (lib/build/minify.cjs). Proves that the build minifies them, that
   minifying never changes a page's module graph, and that nothing outside the
   module folders is touched. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const paths = require('../helpers/paths.cjs');
const fw = require('../helpers/framework.cjs');
const { minifySource, minifyTree, MODULE_DIRS } = require('../../lib/build/minify.cjs');

const SRC = path.join(paths.root, 'src');

test('minifySource keeps imports, exports and behaviour; a syntax error throws (fails the build)', async () => {
  const src = "// comment\nimport { a as b } from '/js/ui/a.js';\nexport const total = (values) => { const sum = values.reduce((n, v) => n + v, 0n); return sum; };\nexport * from './c.js';\n";
  const out = minifySource(src);
  assert.ok(out.length < src.length);
  assert.doesNotMatch(out, /comment/);
  assert.match(out, /from\s*"\/js\/ui\/a\.js"|import\s*"\/js\/ui\/a\.js"/);
  assert.match(out, /export\s*\*\s*from\s*"\.\/c\.js"/);
  assert.match(out, /\btotal\b/, 'export names survive');
  // Non-ASCII text stays as written (charset utf8), not \u escapes.
  assert.match(minifySource("export const s = '£1 – “ok”';"), /£1 – “ok”/);
  assert.throws(() => minifySource('export const = 1;', 'broken.js'), /broken\.js/);
});

test('the build minifies every served module and leaves every other file alone', () => {
  const built = paths.walk().filter(f => /\.m?js$/.test(f));
  const modules = built.filter(f => MODULE_DIRS.some(d => f.startsWith(d + '/')));
  assert.ok(modules.length > 20, 'modules found');
  let kept = 0;
  for (const f of modules) {
    const out = fs.readFileSync(path.join(paths.SITE, f), 'utf8');
    const source = fs.readFileSync(path.join(SRC, f), 'utf8');
    // A pure re-export index can come out larger; the source is kept then.
    if (out === source) { kept += 1; assert.ok(minifySource(source).length >= source.length, f + ' kept although minifying shrinks it'); continue; }
    assert.ok(out.length < source.length, f + ' is minified');
    assert.doesNotMatch(out, /^\s*\/[/*]/, f + ' starts with a comment');
  }
  assert.ok(kept <= 3, kept + ' modules kept unminified');
  // Legacy classic scripts (byte-identical W02 files among them) are copied untouched.
  for (const f of built.filter(f => !modules.includes(f))) {
    assert.ok(fs.readFileSync(path.join(paths.SITE, f)).equals(fs.readFileSync(path.join(SRC, f))), f + ' untouched');
  }
});

test('minifying never changes a page module graph (every tool folder and the site module)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'eq-min-'));
  try {
    fs.cpSync(path.join(SRC, 'js'), path.join(dir, 'js'), { recursive: true });
    fs.cpSync(path.join(SRC, 'tools'), path.join(dir, 'tools'), { recursive: true });
    const entries = ['/js/ui/site.js', ...fs.readdirSync(path.join(dir, 'tools'))
      .filter(t => fs.existsSync(path.join(dir, 'tools', t, 'tool.js'))).map(t => `/tools/${t}/tool.js`)];
    assert.ok(entries.length >= 3, 'site module, template and at least two tools');
    const before = entries.map(e => fw.moduleGraph(dir, e).sort());
    minifyTree(dir);
    assert.deepEqual(entries.map(e => fw.moduleGraph(dir, e).sort()), before);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
