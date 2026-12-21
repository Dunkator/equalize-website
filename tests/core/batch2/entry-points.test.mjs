import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import framework from '../../helpers/framework.cjs';
import * as legacy from '../../../src/js/core/batch2/index.mjs';
import * as calculations from '../../../src/js/core/batch2/calculations.mjs';
import * as shopping from '../../../src/js/core/batch2/shopping.mjs';
import * as mentalLoad from '../../../src/js/core/batch2/mental-load.mjs';
import * as apartment from '../../../src/js/core/batch2/apartment.mjs';

const catalogues = [
  ['shopping', shopping, 'shoppingCatalogue'],
  ['mental-load', mentalLoad, 'mentalLoadCatalogue'],
  ['apartment', apartment, 'apartmentCatalogue'],
];

test('CR-5: the original public API re-exports the same functions and frozen data', () => {
  const names = ['VERSION', 'createBatch2Foundations', 'paymentCadences', 'roundMinorRatio'];
  assert.deepEqual(Object.keys(calculations), names);
  assert.deepEqual(Object.keys(legacy), [...names, ...catalogues.map(([, , key]) => key)].sort());
  for (const name of names) assert.equal(calculations[name], legacy[name]);
  for (const [, entry, key] of catalogues) {
    assert.deepEqual(Object.keys(entry), ['VERSION', key]);
    assert.equal(entry.VERSION, legacy.VERSION);
    assert.equal(entry[key], legacy[key]);
    assert.ok(Object.isFrozen(entry[key]));
  }
});

// Measure native module reachability, independent of compression or minifier changes.
const src = fileURLToPath(new URL('../../../src/', import.meta.url));
const graph = name => framework.moduleGraph(src, `/js/core/batch2/${name}.mjs`);

test('C-3: calculations load no catalogue modules', () => {
  const files = graph('calculations');
  for (const [slug] of catalogues) {
    const overlap = graph(slug).filter(file => files.includes(file));
    assert.deepEqual(overlap, ['js/core/batch2/contract.mjs']);
  }
});

for (const [slug] of catalogues) {
  test(`C-3: ${slug} loads only its own data and shared validation`, () => {
    const expected = [slug, `${slug}-catalogue`, 'catalogue-validation', 'contract'];
    assert.deepEqual(graph(slug).sort(), expected.map(name => `js/core/batch2/${name}.mjs`).sort());
  });
}
