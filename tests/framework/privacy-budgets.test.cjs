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
const { minifyTree } = require('../../lib/build/minify.cjs');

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
    // Minified output (D-2): no spaces around braces, stars or `from`.
    write('tools/m/tool.js', 'const n=1;import{a as r}from"/js/ui/a.js";import"../../js/core/money/index.mjs";export*from"/js/ui/b.js";\n');
    assert.deepEqual(fw.moduleGraph(dir, '/tools/m/tool.js').sort(),
      ['js/core/money/c.mjs', 'js/core/money/index.mjs', 'js/ui/a.js', 'js/ui/b.js', 'tools/m/tool.js']);
    write('tools/u/tool.js', "import x from 'lodash';\n");
    assert.throws(() => fw.moduleGraph(dir, '/tools/u/tool.js'), /bare or remote import "lodash"/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('budgets: every built tool page within plan §13 (gzip)', () => {
  assert.deepEqual(fw.budgetIssues(paths.SITE, paths.walk()), []);
});

/* C-3 (decision B3): representative page graphs from the real shared modules.
   A Batch 2 money page needs both namespaces plus the Batch 2 index, which
   re-exports every catalogue; split entry points are due before wave 3 if the
   Batch 2 graph goes over its headroom. Numbers: docs/w05-phase1-build-log.md.

   Wave 1 (21 Dec 2026): unminified, the Batch 2 graph went over by about
   0.4 KB, so C-3 was triggered and requested from Codex as CR-5. Both fixes
   landed before Wave 2: D-2 measures graphs as served (minified), and CR-5
   split the Batch 2 core, so the adapter imports calculations.mjs and a money
   page loads no catalogue (44,561 B -> about 35,200 B with cores, against the
   59,392 B line). The graph guard keeps it that way. Numbers:
   docs/w06-cr5-handover.md, docs/w05-wave2-readiness.md. */

function representativeGraph(name, extra) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'eq-c3-'));
  try {
    fs.cpSync(path.join(SRC, 'js'), path.join(dir, 'js'), { recursive: true });
    const shared = ['site', 'controller', 'errors', 'dom', 'announce', 'confirm', 'unsaved-guard', 'repeatable-rows',
      'money-field', 'csv', 'copy', 'today', 'print']
      .filter(n => fs.existsSync(path.join(SRC, 'js/ui', n + '.js')))
      .map(n => `import '/js/ui/${n}.js';`).join('\n');
    const size = f => fw.gzipSize(fs.readFileSync(path.join(dir, f)));
    fs.mkdirSync(path.join(dir, 'tools', name), { recursive: true });
    fs.writeFileSync(path.join(dir, 'tools', name, 'tool.js'), shared + '\n' + extra + '\n');
    minifyTree(dir); // measured as served (D-2)
    const graph = fw.moduleGraph(dir, `/tools/${name}/tool.js`);
    return {
      graph,
      own: graph.filter(f => !f.startsWith('js/core/')).reduce((n, f) => n + size(f), 0),
      all: graph.reduce((n, f) => n + size(f), 0)
    };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// Headroom for the tool's own tool.js and messages.js on real pages.
const withinHeadroom = (name, { own, all }) => {
  assert.ok(own <= fw.BUDGETS.toolJs - 12 * 1024, `${name}: shared JS ${own} B`);
  assert.ok(all <= fw.BUDGETS.toolJsWithCores - 12 * 1024, `${name}: with cores ${all} B`);
};

test('C-3: representative money and household page graphs within the JS budgets, without Batch 2', () => {
  const pages = {
    money: "import '/js/adapters/money.js';",
    household: "import '/js/ui/identity.js';\nimport '/js/adapters/run-core.js';\nimport '/js/core/household/index.mjs';"
  };
  for (const [name, extra] of Object.entries(pages)) {
    const measured = representativeGraph(name, extra);
    withinHeadroom(name, measured);
    assert.ok(!measured.graph.some(f => f.startsWith('js/core/batch2/')), `${name} loads Batch 2`);
  }
});

test('C-3: representative Batch 2 page graph within the JS budgets (minified, D-2) and free of catalogues (CR-5)', () => {
  const measured = representativeGraph('batch2', "import '/js/adapters/money.js';\nimport '/js/adapters/batch2.js';");
  withinHeadroom('batch2', measured);
  assert.ok(measured.graph.includes('js/core/batch2/calculations.mjs'), 'the narrow calculations entry');
  assert.ok(!measured.graph.includes('js/core/batch2/index.mjs'), 'never the compatibility aggregate');
  assert.ok(!measured.graph.some(f => f.startsWith('js/core/batch2/') && f.includes('catalogue')), 'Batch 2 money loads catalogues');
});
