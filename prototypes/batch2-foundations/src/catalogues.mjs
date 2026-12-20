import { textKey } from './contract.mjs';
import { apartmentCategories, apartmentEntries } from './apartment-catalogue.mjs';
import { mentalLoadCategories, mentalLoadResponsibilities } from './mental-load-catalogue.mjs';
import { shoppingCategories, shoppingItems, shoppingQuickAddIds, shoppingSource, shoppingStarters } from './shopping-catalogue.mjs';

const priorities = ['before_move_in', 'first_night', 'first_week', 'later'];
const householdProfiles = ['solo', 'shared', 'family'];
const furnishingProfiles = ['furnished', 'unfurnished'];

function requireData(condition, path) {
  if (!condition) throw new TypeError(`Invalid Batch 2 catalogue data at ${path}.`);
}

function label(value, max, path) {
  requireData(typeof value === 'string' && value === value.normalize('NFC').trim() &&
    value.length > 0 && [...value].length <= max && !/[\p{Cc}\p{Zl}\p{Zp}]/u.test(value), path);
  return textKey(value);
}

function unique(values, path) {
  const result = new Set(values);
  requireData(result.size === values.length, path);
  return result;
}

function ids(records, path) {
  return unique(records.map(row => {
    requireData(typeof row.id === 'string' && /^[a-z][a-z0-9-]{0,159}$/.test(row.id), `${path}.id`);
    return row.id;
  }), `${path}.id`);
}

function categoryIds(categories, name) {
  unique(categories.map(row => label(row.label, 60, `${name}.categories.label`)), `${name}.categories.label`);
  return ids(categories, `${name}.categories`);
}

function freeze(data) {
  if (!data || typeof data !== 'object') return data;
  for (const value of Object.values(data)) freeze(value);
  return Object.freeze(data);
}

function checkRecords(entries, categories, name, titleKey, acrossCategories) {
  const categorySet = categoryIds(categories, name);
  const entryIds = ids(entries, `${name}.entries`);
  unique(entries.map(row => {
    requireData(categorySet.has(row.categoryId), `${name}.${row.id}.categoryId`);
    const nameKey = label(row[titleKey], 100, `${name}.${row.id}.${titleKey}`);
    return acrossCategories ? nameKey : `${row.categoryId}:${nameKey}`;
  }), `${name}.entries.${titleKey}`);
  return entryIds;
}

function checkReferences(values, entries, path) {
  unique(values, path);
  requireData(values.length > 0 && values.every(id => entries.has(id)), path);
}

const shoppingIds = checkRecords(shoppingItems, shoppingCategories, 'shopping', 'label', false);
requireData(shoppingCategories.some(row => row.id === 'other'), 'shopping.categories.other');
const searchTerms = shoppingItems.flatMap(row => {
  const aliases = row.aliases ?? [];
  requireData(Array.isArray(aliases), `shopping.${row.id}.aliases`);
  return [row.label, ...aliases].map(term => row.categoryId + ':' + label(term, 100, `shopping.${row.id}`));
});
unique(searchTerms, 'shopping.categorySearchTerms');
checkReferences(shoppingSource.websiteItemIds, shoppingIds, 'shopping.websiteItemIds');
for (const [retired, current] of Object.entries(shoppingSource.mergedIds)) {
  requireData(!shoppingIds.has(retired) && shoppingIds.has(current), 'shopping.mergedIds');
}
ids(shoppingStarters, 'shopping.starters');
checkReferences(shoppingQuickAddIds, shoppingIds, 'shopping.quickAddIds');
for (const starter of shoppingStarters) {
  label(starter.label, 60, `shopping.${starter.id}.label`);
  checkReferences(starter.itemIds, shoppingIds, `shopping.${starter.id}.itemIds`);
}

checkRecords(mentalLoadResponsibilities, mentalLoadCategories, 'mentalLoad', 'title', true);
checkRecords(apartmentEntries, apartmentCategories, 'apartment', 'title', true);
for (const entry of [...mentalLoadResponsibilities, ...apartmentEntries]) {
  requireData(entry.starter === undefined || entry.starter === true, `${entry.id}.starter`);
}
for (const entry of apartmentEntries) {
  requireData(priorities.includes(entry.priority), `${entry.id}.priority`);
  requireData(['item', 'setup'].includes(entry.kind), `${entry.id}.kind`);
  requireData(typeof entry.essential === 'boolean', `${entry.id}.essential`);
  requireData(!entry.starter || entry.essential, `${entry.id}.starter`);
  requireData(entry.furnishing === undefined || furnishingProfiles.includes(entry.furnishing), `${entry.id}.furnishing`);
  if (entry.household !== undefined) checkReferences(entry.household, new Set(householdProfiles), `${entry.id}.household`);
}

export const shoppingCatalogue = freeze({
  categories: shoppingCategories, items: shoppingItems, quickAddIds: shoppingQuickAddIds,
  starters: shoppingStarters, source: shoppingSource,
});

export const mentalLoadCatalogue = freeze({
  categories: mentalLoadCategories, responsibilities: mentalLoadResponsibilities,
});

export const apartmentCatalogue = freeze({
  categories: apartmentCategories, entries: apartmentEntries, priorities, householdProfiles, furnishingProfiles,
});
