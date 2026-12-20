import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apartmentCatalogue, mentalLoadCatalogue, shoppingCatalogue } from '../src/index.mjs';

test('S01: shopping data carries provenance, stable category/item IDs, and reusable suggestions', () => {
  const { categories, items, quickAddIds, starters, source } = shoppingCatalogue;
  assert.equal(categories.length, 9);
  assert.equal(items.length, 183);
  assert.equal(new Set(items.map(item => item.id)).size, items.length);
  assert.equal(items.filter(item => item.aliases?.length).length, 55);
  assert.equal(quickAddIds.length, 9);
  assert.deepEqual(starters.map(starter => [starter.id, starter.itemIds.length]), [['fresh-essentials', 8], ['pantry-basics', 8]]);
  assert.equal(items.find(item => item.aliases?.includes('courgette')).id, 'shop-produce-zucchini');
  assert.match(source.catalogueFile, /shopping\/data\/category_mock_data\.dart$/);
  assert.match(source.commit, /^[a-f0-9]{40}$/);
  const itemIds = new Set(items.map(item => item.id));
  const categoryIds = new Set(categories.map(category => category.id));
  assert.ok([...quickAddIds, ...starters.flatMap(starter => starter.itemIds)].every(id => itemIds.has(id)));
  assert.ok(items.every(item => categoryIds.has(item.categoryId)));
  assert.throws(() => { items[0].label = 'Different'; }, TypeError);
  assert.throws(() => { starters[0].itemIds.push('custom'); }, TypeError);
});

test('M01: ten optional topics include the original six simple starter responsibilities', () => {
  const { categories, responsibilities } = mentalLoadCatalogue;
  assert.equal(categories.length, 10);
  assert.equal(responsibilities.length, 50);
  assert.equal(new Set(responsibilities.map(task => task.id)).size, 50);
  assert.deepEqual(new Set(responsibilities.filter(task => task.starter).map(task => task.title)), new Set([
    'Meal planning', 'Keeping household supplies stocked', 'Laundry', 'Arranging appointments', 'Reviewing bills', 'Arranging repairs',
  ]));
  for (const { id } of categories) assert.equal(responsibilities.filter(task => task.categoryId === id).length, 5);
  assert.ok(responsibilities.every(task => !Object.hasOwn(task, 'assignee')));
});

test('A01: move-in catalogue keeps its starter and supports all proposed profile intersections', () => {
  const { entries, categories, priorities, furnishingProfiles, householdProfiles } = apartmentCatalogue;
  assert.equal(entries.length, 100);
  assert.equal(categories.length, 8);
  assert.equal(new Set(entries.map(entry => entry.id)).size, 100);
  assert.equal(entries.filter(entry => entry.essential).length, 33);
  const starter = entries.filter(entry => entry.starter);
  assert.equal(starter.length, 15);
  assert.ok(starter.every(entry => entry.essential && !entry.furnishing && !entry.household));
  assert.ok(starter.some(entry => entry.id === 'apartment-keys' && entry.kind === 'setup'));
  for (const priority of priorities) assert.ok(entries.some(entry => entry.priority === priority));
  for (const furnishing of furnishingProfiles) {
    assert.ok(entries.some(entry => entry.furnishing === furnishing));
    for (const household of householdProfiles) {
      const applicable = entries.filter(entry => (!entry.furnishing || entry.furnishing === furnishing) &&
        (!entry.household || entry.household.includes(household)));
      const essentials = applicable.filter(entry => entry.essential);
      assert.ok(essentials.length >= starter.length && essentials.length < applicable.length);
      assert.ok(starter.every(entry => applicable.includes(entry)));
    }
  }
});
