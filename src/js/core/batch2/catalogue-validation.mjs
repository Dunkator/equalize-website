import { textKey } from './contract.mjs';

export function requireData(condition, path) {
  if (!condition) throw new TypeError(`Invalid Batch 2 catalogue data at ${path}.`);
}

export function label(value, max, path) {
  requireData(typeof value === 'string' && value === value.normalize('NFC').trim() &&
    value.length > 0 && [...value].length <= max && !/[\p{Cc}\p{Zl}\p{Zp}]/u.test(value), path);
  return textKey(value);
}

export function unique(values, path) {
  const result = new Set(values);
  requireData(result.size === values.length, path);
  return result;
}

export function ids(records, path) {
  return unique(records.map(row => {
    requireData(typeof row.id === 'string' && /^[a-z][a-z0-9-]{0,159}$/.test(row.id), `${path}.id`);
    return row.id;
  }), `${path}.id`);
}

function categoryIds(categories, name) {
  unique(categories.map(row => label(row.label, 60, `${name}.categories.label`)), `${name}.categories.label`);
  return ids(categories, `${name}.categories`);
}

export function freeze(data) {
  if (!data || typeof data !== 'object') return data;
  for (const value of Object.values(data)) freeze(value);
  return Object.freeze(data);
}

export function checkRecords(entries, categories, name, titleKey, acrossCategories) {
  const categorySet = categoryIds(categories, name);
  const entryIds = ids(entries, `${name}.entries`);
  unique(entries.map(row => {
    requireData(categorySet.has(row.categoryId), `${name}.${row.id}.categoryId`);
    const nameKey = label(row[titleKey], 100, `${name}.${row.id}.${titleKey}`);
    return acrossCategories ? nameKey : `${row.categoryId}:${nameKey}`;
  }), `${name}.entries.${titleKey}`);
  return entryIds;
}

export function checkReferences(values, entries, path) {
  unique(values, path);
  requireData(values.length > 0 && values.every(id => entries.has(id)), path);
}

export function checkStarters(entries) {
  for (const entry of entries) {
    requireData(entry.starter === undefined || entry.starter === true, `${entry.id}.starter`);
  }
}
