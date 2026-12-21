import { runCore, CORE_VERSIONS } from '/js/adapters/run-core.js';
import { createChecklist, setChecklistCompletion, resetChecklistCompletion } from '/js/core/household/index.mjs';
import { errors, issues } from './messages.js';

export const clean = text => text.normalize('NFC').trim();
export const key = text => clean(text).replace(/\s+/gu, ' ').toLowerCase();
export const invalid = (text, max) => [...text].length > max || /[\u0000-\u001f\u007f]/u.test(text);
export const count = n => n + (n === 1 ? ' item' : ' items');
export const issue = (path, message) => ({ ok: false, issues: [{ path, message }] });
const core = (fn, ...args) => runCore(fn, args, { version: CORE_VERSIONS.household });

// Household tasks are unique within a room. Give each active category
// its own identity scope, using the ID (not the 60-character caption)
// as the internal room name. Group by the actual category text.
export function prepare(items, categories, prefix = '') {
  if (!items.length) return issue('title', errors.empty);
  const labels = new Map(categories.map(c => [c.id, c.label]));
  const tasks = [];
  for (const item of items) {
    if (!labels.has(item.categoryId)) return issue(prefix + 'category', errors.category);
    if (invalid(item.quantity, 40)) return issue(prefix + 'quantity', errors.quantity);
    tasks.push({ ...item, roomId: item.categoryId, category: labels.get(item.categoryId) });
  }
  const result = core(createChecklist, {
    tasks, rooms: categories.map(({ id }) => ({ id, name: id })),
    completedTaskIds: items.filter(item => item.completed).map(item => item.id)
  });
  return snapshot(result, items, categories, prefix);
}

export function tick(model, id, value, categories) {
  const result = id ? core(setChecklistCompletion, model, id, value) : core(resetChecklistCompletion, model);
  return snapshot(result, model.items, categories);
}

function snapshot(result, source, categories, prefix) {
  if (!result.ok) return { ok: false, issues: issues(result, prefix) };
  const extras = new Map(source.map(row => [row.id, row]));
  const items = result.value.items.map(item => {
    const { quantity, creationIndex } = extras.get(item.id);
    return { ...item, categoryId: item.roomId, quantity, creationIndex };
  });
  const byId = new Map(items.map(item => [item.id, item]));
  const byCategory = new Map(result.value.groups.map(group => [group.items[0].roomId, group]));
  const groups = categories.filter(c => byCategory.has(c.id)).map(c => ({
    ...c, items: byCategory.get(c.id).items.map(item => byId.get(item.id))
  }));
  return { ok: true, model: { ...result.value, items, groups } };
}
