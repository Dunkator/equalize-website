/* Privacy static scan and performance budgets (plan §13, §14.1, §15). The scan
   covers framework UI, adapters, Codex's cores and tool folders; budgets cover
   every built tool page. Both are proven on fixtures first. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const paths = require('../helpers/paths.cjs');
const fw = require('../helpers/framework.cjs');

const SRC = path.join(paths.root, 'src');
function sourceFiles(dir) {
  const abs = path.join(SRC, dir);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs, { withFileTypes: true, recursive: true })
    .filter(e => e.isFile() && /\.(m?js)$/.test(e.name))
    .map(e => path.relative(SRC, path.join(e.parentPath || e.path, e.name)).split(path.sep).join('/'));
}

test('scanner self-test: privacy', () => {
  assert.deepEqual(fw.privacyIssues('js/ui/x.js', 'el.textContent = label;'), []);
  assert.deepEqual(fw.privacyIssues('js/ui/x.js', 'localStorage.setItem("a", 1); fetch("/x")'), ['localStorage', 'fetch()']);
  assert.deepEqual(fw.privacyIssues('tools/rent/tool.js', 'node.innerHTML = s'), ['innerHTML']);
  assert.deepEqual(fw.privacyIssues('js/core/money/x.mjs', 'navigator.sendBeacon(u)'), ['sendBeacon']);
  assert.deepEqual(fw.privacyIssues('js/ui/x.js', 'navigator.clipboard.writeText(t)'), ['clipboard.writeText outside js/ui/copy.js']);
  assert.deepEqual(fw.privacyIssues('js/ui/copy.js', 'navigator.clipboard.writeText(t)'), []);
  assert.deepEqual(fw.privacyIssues('js/ui/x.js', 'const prefetch = 1; obj.fetch2 = 2;'), []);
});

test('privacy: no storage, network, clipboard reads or HTML injection in ui/, adapters/, core/ and tools/', () => {
  const found = [];
  for (const dir of fw.SCANNED_DIRS) {
    for (const f of sourceFiles(dir)) {
      const issues = fw.privacyIssues(f, fs.readFileSync(path.join(SRC, f), 'utf8'));
      if (issues.length) found.push(f + ': ' + issues.join(', '));
    }
  }
  assert.deepEqual(found, []);
});

test('budget helper self-test: module graph follows static imports and rejects bare or remote ones', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'eq-graph-'));
  try {
    const write = (f, s) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), s); };
    write('tools/t/tool.js', "import { a } from '/js/ui/a.js';\nimport * as m from '../../js/core/money/index.mjs';\n");
    write('js/ui/a.js', "export * from './b.js';\nexport const a = 1;\n");
    write('js/ui/b.js', 'export const b = 2;\n');
    write('js/core/money/index.mjs', "export { c } from './c.mjs';\n");
    write('js/core/money/c.mjs', 'export const c = 3;\n');
    assert.deepEqual(fw.moduleGraph(dir, '/tools/t/tool.js').sort(),
      ['js/core/money/c.mjs', 'js/core/money/index.mjs', 'js/ui/a.js', 'js/ui/b.js', 'tools/t/tool.js']);
    write('tools/u/tool.js', "import x from 'lodash';\n");
    assert.throws(() => fw.moduleGraph(dir, '/tools/u/tool.js'), /bare or remote import "lodash"/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('budgets: every built tool page within plan §13 (gzip)', () => {
  const out = paths.walk();
  const size = f => fw.gzipSize(fs.readFileSync(path.join(paths.SITE, f)));
  const screenCss = ['css/tokens.css', 'css/content.css'].filter(f => out.includes(f));
  assert.ok(screenCss.reduce((n, f) => n + size(f), 0) <= fw.BUDGETS.screenCss, 'tokens.css + content.css');
  for (const page of out.filter(f => /^tools\/[^/]+\/index\.html$/.test(f))) {
    const dir = path.posix.dirname(page);
    assert.ok(size(page) <= fw.BUDGETS.toolHtml, page + ' HTML');
    const printCss = ['css/print.css', dir + '/tool-print.css'].filter(f => out.includes(f));
    assert.ok(printCss.reduce((n, f) => n + size(f), 0) <= fw.BUDGETS.printCss, page + ' print CSS');
    if (!out.includes(dir + '/tool.js')) continue;
    const graph = fw.moduleGraph(paths.SITE, dir + '/tool.js');
    const all = graph.reduce((n, f) => n + size(f), 0);
    const own = graph.filter(f => !f.startsWith('js/core/')).reduce((n, f) => n + size(f), 0);
    assert.ok(own <= fw.BUDGETS.toolJs, `${page} JS excluding cores: ${own} B`);
    assert.ok(all <= fw.BUDGETS.toolJsWithCores, `${page} JS including cores: ${all} B`);
  }
});
