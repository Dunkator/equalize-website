import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import * as core from '../../../src/js/core/household/index.mjs';
import { value, invalid, task } from './helpers.mjs';

test('core source is framework independent and uses only local module imports', () => {
  const directory = new URL('../../../src/js/core/household/', import.meta.url);
  for (const name of readdirSync(directory).filter(name => name.endsWith('.mjs'))) {
    const source = readFileSync(new URL(name, directory), 'utf8');
    for (const match of source.matchAll(/(?:import|export)\s+[^\n;]*\sfrom\s+['"]([^'"]+)['"]/g)) assert.match(match[1], /^\.\/[a-z-]+\.mjs$/, name);
    assert.doesNotMatch(source, /\b(?:window|document|localStorage|sessionStorage|indexedDB|fetch|XMLHttpRequest|WebSocket|process)\b/, name);
    assert.doesNotMatch(source, /\bnew\s+Date\b|\bDate\.(?:now|UTC|parse)\b|\bMath\.random\b|\bimport\s*\(/, name);
  }
});

test('date and schedule outputs are identical under different process timezones', () => {
  const moduleUrl = new URL('../../../src/js/core/household/index.mjs', import.meta.url).href;
  const script = [
    'import * as core from ' + JSON.stringify(moduleUrl) + ';',
    'console.log(JSON.stringify([',
    "core.startOfWeek('2028-01-01'), core.addDays('2028-03-12', 1),",
    "core.generateCleaningSchedule({month:'2028-03',rooms:[{id:'r',name:'Room'}],",
    "tasks:[{id:'t',title:'Task',category:'Home',roomId:'r',recurrence:{frequency:'daily'}}]})",
    ']));',
  ].join('\n');
  const outputs = ['UTC', 'Europe/London', 'America/Los_Angeles', 'Pacific/Auckland'].map(TZ => {
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], { env: { ...process.env, TZ }, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  });
  assert.ok(outputs.every(output => output === outputs[0]));
});

test('checklist invariant: ticks survive reordering across all supported list sizes', () => {
  for (let size = 1; size <= 200; size++) {
    const tasks = Array.from({ length: size }, (_, i) => task('t' + i, { category: 'Category ' + (i % 5) }));
    const completedTaskIds = tasks.filter((_, i) => i % 3 === 0).map(task => task.id);
    const initial = value(core.createChecklist({ tasks, completedTaskIds }));
    const reordered = value(core.updateChecklist({ checklist: initial, tasks: [...tasks].reverse(), groupBy: 'room' }));
    assert.deepEqual(reordered.counts, { total: size, completed: completedTaskIds.length });
    assert.deepEqual(reordered.items.filter(item => item.completed).map(item => item.id).sort(), [...completedTaskIds].sort());
    assert.equal(reordered.groups.flatMap(group => group.items).length, size);
    assert.equal(value(core.resetChecklistCompletion(reordered)).counts.total, size);
  }
});

test('identity, roster and room limits fail without truncation', () => {
  invalid(core.allocateIdentity({ nextTask: 1000000, nextMember: 1, nextRoom: 1 }, 'task'), 'IDENTITY_LIMIT');
  invalid(core.validateMembers(Array.from({ length: 21 }, (_, i) => ({ id: 'm' + i, name: 'Member ' + i, creationIndex: i }))), 'INVALID_LIST');
  invalid(core.validateTasks({ tasks: [], rooms: Array.from({ length: 21 }, (_, i) => ({ id: 'r' + i, name: 'Room ' + i })) }), 'INVALID_LIST');
  invalid(core.validateTasks({ tasks: [], rooms: [{ id: 'r1', name: ' Room ' }, { id: 'r2', name: 'room' }] }), 'DUPLICATE_ROOM_NAME');
});
