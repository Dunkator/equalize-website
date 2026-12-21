/* Path ownership (contract §3; scripts/check-ownership.cjs, scripts/ownership.json). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { globToRegExp, ownerOf } = require('../../scripts/check-ownership.cjs');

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
    'src/tools/rent-split-calculator/tool.js': 'claude', 'tests/e2e/tools/rent-split-calculator.spec.cjs': 'claude',
    'src/js/ui/controller.js': 'claude', 'src/js/adapters/run-core.js': 'claude', 'src/js/package.json': 'claude',
    'eleventy.config.cjs': 'claude', 'package.json': 'claude', 'docs/w05-phase1-build-log.md': 'claude', 'tests/framework/ui.test.cjs': 'claude'
  };
  for (const [file, owner] of Object.entries(cases)) assert.equal(ownerOf(file), owner, file);
});
