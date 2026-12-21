import { runCore, CORE_VERSIONS, warningsFrom } from '/js/adapters/run-core.js';
import { createChecklist, updateChecklist, groupTasks } from '/js/core/household/index.mjs';
import { createIdentity } from '/js/ui/identity.js';
import { apartmentCatalogue as catalogue, VERSION } from '/js/core/batch2/apartment.mjs';

export const ready = VERSION === CORE_VERSIONS.batch2;
export const { entries, categories, furnishingProfiles, householdProfiles } = catalogue;
export const starters = entries.filter(entry => entry.starter);
export const priorities = {
  before_move_in: 'Before move-in', first_night: 'First night', first_week: 'First week', later: 'Later'
};
export const kinds = { item: 'Item', setup: 'Setup task' };
export const statuses = {
  unreviewed: 'Not reviewed', owned: 'Already owned', buy: 'Need to buy', arrange: 'To arrange', arranged: 'Arranged'
};
export const choices = {
  item: ['unreviewed', 'owned', 'buy', 'arranged'],
  setup: ['unreviewed', 'arrange', 'arranged']
};
export const count = n => n + (n === 1 ? ' entry' : ' entries');
const identity = createIdentity();
const core = (fn, input) => runCore(fn, [input], { version: CORE_VERSIONS.household });

export function applicable(furnishing, household) {
  return entries.filter(entry =>
    (!furnishing || !entry.furnishing || furnishing === entry.furnishing)
    && (!household || !entry.household || entry.household.includes(household)));
}

export function newEntry(source) {
  return {
    ...identity.next('task'), sourceId: source?.id ?? null,
    title: source?.title ?? '', note: '', category: categories.find(c => c.id === source?.categoryId)?.label ?? 'Other',
    priority: source?.priority ?? 'first_night', kind: source?.kind ?? 'item', status: 'unreviewed'
  };
}

// Keep the core's canonical category checklist, including its global title
// uniqueness rule. For the priority view only, project phases onto categories
// and join the core groups back to the same validated items by instance ID.
export function snapshot(rows, groupBy, previous) {
  const result = previous
    ? core(updateChecklist, { checklist: previous.checklist, tasks: rows })
    : core(createChecklist, { tasks: rows });
  if (!result.ok) return result;
  const checklist = result.value;
  const byId = new Map(rows.map(row => [row.id, row]));
  const items = checklist.items.map(item => ({ ...byId.get(item.id), ...item }));
  const warnings = warningsFrom(result);
  for (const item of items) {
    if (!Object.hasOwn(priorities, item.priority) || !choices[item.kind]?.includes(item.status)) {
      return { ok: false, errors: [{ code: 'INVALID_CHOICE', path: 'priority' }] };
    }
    byId.set(item.id, item);
  }
  let groups = checklist.groups;
  if (groupBy === 'priority') {
    const grouped = core(groupTasks, { tasks: items.map(item => ({ ...item, category: priorities[item.priority] })) });
    if (!grouped.ok) return grouped;
    warnings.push(...warningsFrom(grouped));
    const order = catalogue.priorities.map(key => priorities[key]);
    groups = grouped.value.sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label));
  }
  const model = {
    checklist, items, warnings, groupBy,
    groups: groups.map(group => ({ ...group, items: group.items.map(item => byId.get(item.id)) }))
  };
  return { ok: true, model: withCounts(model) };
}

function withCounts(model) {
  const counts = { item: 0, setup: 0, unreviewed: 0, owned: 0, buy: 0, arrange: 0, arranged: 0 };
  for (const item of model.items) {
    counts[item.kind]++;
    counts[item.status]++;
  }
  return { ...model, counts };
}

// A status changes neither the validated text nor the layout. Keep the
// native status field mounted so keyboard focus survives the refresh.
export function mark(model, id, status) {
  const items = model.items.map(item =>
    (id === null || item.id === id) && choices[item.kind].includes(status) ? { ...item, status } : item);
  const byId = new Map(items.map(item => [item.id, item]));
  const groups = model.groups.map(group => ({ ...group, items: group.items.map(item => byId.get(item.id)) }));
  return withCounts({ ...model, items, groups });
}
