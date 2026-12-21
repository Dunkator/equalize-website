import { validateTasks, validateMembers } from '../../js/core/household/index.mjs';
import { runCore, CORE_VERSIONS } from '/js/adapters/run-core.js';
import { stages, statuses } from './text.js';
import { limit, problem, stageProblem, taskIssues, memberIssues } from './messages.js';

const core = (fn, value) => runCore(fn, [value], { version: CORE_VERSIONS.household });

export function checkTasks(tasks, target) {
  if (tasks.length > 100) return problem(target || 'title', limit);
  const result = core(validateTasks, { tasks });
  return result.ok ? result : { ok: false, issues: taskIssues(result, target) };
}

// A partial choice is neither unreviewed nor ready for the map. Use the
// same test for the draft progress and final stage validation.
export function validStage({ status, ids }, membersById) {
  const validSize = status === 'shared' ? ids.length >= 2 : ids.length === (status === 'one_owner' ? 1 : 0);
  return Object.hasOwn(statuses, status) && validSize && new Set(ids).size === ids.length &&
    ids.every(id => membersById.has(id));
}

export function buildModel(members, tasks, readStage) {
  const checked = core(validateMembers, members);
  if (!checked.ok) {
    // The core reports duplicate names at list level. Find the first failing
    // prefix for field focus, using precisely the same normalisation rules.
    let duplicate = 0;
    if (checked.errors[0].code === 'DUPLICATE_MEMBER_NAME') {
      duplicate = members.findIndex((_, i) => !core(validateMembers, members.slice(0, i + 1)).ok);
    }
    return { ok: false, issues: memberIssues(checked, members, duplicate) };
  }
  if (!tasks.length) return problem('search', 'Choose a suggestion or add a responsibility first.');
  const selected = checkTasks(tasks, 'search');
  if (!selected.ok) return selected;

  // validateMembers returns creation order. Generic labels never depend on
  // a person's current name, the order of clicks or the visible map filter.
  const people = checked.value.map((member, i) => ({
    ...member, generic: 'Person ' + (i + 1), code: 'P' + (i + 1),
    counts: Object.fromEntries(stages.map(stage => [stage, { one_owner: 0, shared: 0 }]))
  }));
  const byId = new Map(people.map(person => [person.id, person]));
  const totals = Object.fromEntries(Object.keys(statuses).map(status => [
    status, { ...Object.fromEntries(stages.map(stage => [stage, 0])), total: 0 }
  ]));
  let reviewed = 0;
  const rows = [];
  for (const task of selected.value) {
    const cells = [];
    for (const stage of stages) {
      const { status, ids } = readStage(task, stage);
      if (!validStage({ status, ids }, byId)) {
        return stageProblem(task, stage, status === 'shared');
      }
      const owners = ids.map(id => byId.get(id));
      totals[status][stage]++;
      totals[status].total++;
      for (const owner of owners) owner.counts[stage][status]++;
      if (status !== 'unreviewed') reviewed++;
      cells.push({ stage, status, owners });
    }
    rows.push({ ...task, cells });
  }
  if (!reviewed) return problem(rows[0].id + '-notice', 'Review at least one stage. Choose N/A if it doesn’t apply.');
  const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return { ok: true, model: { rows, people, totals, reviewed, date } };
}
