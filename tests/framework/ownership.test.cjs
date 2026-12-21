/* Path ownership (contract §3; scripts/check-ownership.cjs, scripts/ownership.json). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { globToRegExp, ownerOf, toolPaths, inTool } = require('../../scripts/check-ownership.cjs');

test('glob matching: ** spans folders (or none), * stays in one segment', () => {
  assert.ok(globToRegExp('src/js/core/money/**').test('src/js/core/money/index.mjs'));
  assert.ok(globToRegExp('tests/core/**').test('tests/core/batch2/x/y.test.mjs'));
  assert.ok(globToRegExp('docs/w06-*').test('docs/w06-core-integration.md'));
  assert.equal(globToRegExp('docs/w06-*').test('docs/sub/w06-x.md'), false);
  assert.ok(globToRegExp('**').test('anything/at/all.txt'));
});

test('owners follow the contract: cores, core tests, w06 docs and household tools are Codex; the rest is Claude', () => {
  const cases = {
    'src/js/core/money/rent.mjs': 'codex', 'src/js/core/household/index.mjs': 'codex', 'src/js/core/batch2/index.mjs': 'codex',
    'tests/core/money/money.test.mjs': 'codex', 'docs/w06-integration-contract.md': 'codex',
    'src/tools/chore-chart-generator/tool.js': 'codex', 'tests/e2e/tools/chore-chart-generator.spec.cjs': 'codex',
    // Tool teams own every tests/e2e/tools/<slug>.* file (scenarios included).
    'tests/e2e/tools/household-chores-checklist.scenarios.cjs': 'codex', 'tests/e2e/tools/split-bills-by-income.scenarios.cjs': 'claude',
    'src/tools/monthly-bill-tracker/tool.js': 'claude', 'docs/w07-monthly-bill-tracker.md': 'claude',
    'src/tools/rent-split-calculator/tool.js': 'claude', 'tests/e2e/tools/rent-split-calculator.spec.cjs': 'claude',
    'src/js/ui/controller.js': 'claude', 'src/js/adapters/run-core.js': 'claude', 'src/js/package.json': 'claude',
    'eleventy.config.cjs': 'claude', 'package.json': 'claude', 'docs/w05-phase1-build-log.md': 'claude', 'tests/framework/ui.test.cjs': 'claude'
  };
  for (const [file, owner] of Object.entries(cases)) assert.equal(ownerOf(file), owner, file);
});

test('--tool scope: a team owns its tool folder, its e2e files and docs naming its slug; nothing shared', () => {
  assert.deepEqual(toolPaths('split-bills-by-income'), ['src/tools/split-bills-by-income/**', 'tests/e2e/tools/split-bills-by-income.*', 'docs/*split-bills-by-income*.md']);
  for (const f of ['src/tools/split-bills-by-income/tool.js', 'src/tools/split-bills-by-income/guide.njk', 'tests/e2e/tools/split-bills-by-income.spec.cjs',
    'tests/e2e/tools/split-bills-by-income.scenarios.cjs', 'docs/w07-split-bills-by-income.md']) assert.ok(inTool(f, 'split-bills-by-income'), f);
  for (const f of ['src/js/ui/money-field.js', 'src/css/content.css', 'src/_data/nav.js', 'docs/w05-tool-playbook.md', 'package.json',
    'src/tools/shared-expense-splitter/tool.js', 'tests/e2e/framework/axe.spec.cjs', 'tests/e2e/tools/split-bills-by-income/x.cjs']) assert.equal(inTool(f, 'split-bills-by-income'), false, f);
  assert.throws(() => toolPaths('../src'), /invalid tool slug/);
});
