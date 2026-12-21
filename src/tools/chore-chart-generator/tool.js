import '/js/ui/site.js';
import { $, $$, h, focusElement } from '/js/ui/dom.js';
import { createController } from '/js/ui/controller.js';
import { createIdentity } from '/js/ui/identity.js';
import { createRows, isDefault } from '/js/ui/repeatable-rows.js';
import { showErrors, clearErrors } from '/js/ui/errors.js';
import { confirmAction } from '/js/ui/confirm.js';
import { announce } from '/js/ui/announce.js';
import { arm, disarm } from '/js/ui/unsaved-guard.js';
import { hideFallback } from '/js/ui/copy.js';
import { createPrint } from '/js/ui/print.js';
import { weekdayNames, longDate } from '/js/ui/calendar.js';
import { today } from '/js/ui/today.js';
import {
  createChoreStarterTasks, generateChoreChart, startOfWeek, validateMembers, validateTasks
} from '../../js/core/household/index.mjs';
import { core, detail, jobs, toModel } from './model.js';
import { issues } from './messages.js';
import { render, showWeek, label } from './result.js';
import { exportChart } from './csv.js';
import { buildPrint } from './print-model.js';

const form = $('#workspace');
const editor = $('#editor');
const summary = $('#error-summary');
const date = $('#f-startDate');
const boundary = $('#f-weekStartsOn');
const length = $('#f-horizonWeeks');
const generic = $('[name=print-option][value=generic]');
const identity = createIdentity();
const starters = core(createChoreStarterTasks);
const mode = () => $('[name=mode]:checked').value;
const defaultStart = /^en-US\b/i.test(navigator.language) ? 6 : 0;
const start = () => core(startOfWeek, date.value, Number(boundary.value));
const days = () => weekdayNames(Number(boundary.value));
const roomName = id => rooms.find(room => room.id === id)?.name || '';
const people = () => roster.entries().map(({ id, creationIndex, el }) => ({ id, creationIndex, name: $('input', el).value.trim() }));
const checked = name => $$('input[name=' + name + ']:checked').map(box => box.value);

let tasks, rooms, nextIndex, edited, firstDate, controller;
let draft = null;
const hasWork = () => edited || roster.rows().length !== 2 || roster.rows().some(row => !isDefault($('input', row))) ||
  Number(boundary.value) !== defaultStart || date.value !== firstDate || length.value !== '4' || mode() !== 'rotating';

function clearOutput() {
  hideFallback();
  $('#export-status').textContent = '';
  $('[data-print-root]').replaceChildren();
}

function invalidate() {
  clearErrors(form);
  clearOutput();
  controller.invalidate();
  for (const field of $$('#filters select')) field.disabled = true;
}

function references(row) {
  const id = row.dataset.rowId;
  const affected = tasks.filter(t => t.fixedMemberId === id || t.eligibleMemberIds?.includes(id));
  if (!affected.length) return null;
  return 'This takes them off ' + affected.length + (affected.length === 1 ? ' chore, “' : ' chores, including “') + affected[0].title +
    '”. You’ll need to review any chore left without an owner or someone to do it.';
}

const roster = createRows({
  group: $('[data-rows=members]'), allocate: identity.allocator('member'), initial: 2,
  defaults: { field: 'input', pattern: 'Person {n}' }, references,
  onChange() {
    const ids = new Set(people().map(p => p.id));
    tasks = tasks.map(task => {
      const eligibleMemberIds = task.eligibleMemberIds?.filter(id => ids.has(id));
      const removed = task.fixedMemberId && !ids.has(task.fixedMemberId);
      return { ...task, eligibleMemberIds, fixedMemberId: removed ? null : task.fixedMemberId,
        review: task.review || removed || eligibleMemberIds?.length === 0 };
    });
    invalidate();
    taskList();
  }
});

function taskList() {
  const members = people();
  const name = id => members.find(p => p.id === id)?.name || 'Unnamed person';
  $('#tasks').replaceChildren(...tasks.map((task, i) => {
    const schedule = days().filter(day => task.weekdays.includes(day.index)).map(day => day.short);
    const when = schedule.length === 7 ? 'Daily' : schedule.join(', ');
    const owner = task.review ? 'Review who can do this chore' :
      task.fixedMemberId ? 'Fixed · ' + name(task.fixedMemberId) :
        task.eligibleMemberIds ? task.eligibleMemberIds.map(name).join(', ') : 'Everyone eligible';
    const room = roomName(task.roomId);
    const title = [task.title, room].filter(Boolean).join(' · ');
    return h('li', { class: 'row-card' },
      h('div', { class: 'field' }, h('strong', {}, label(task.title)),
        h('span', { class: 'hint' }, label(when + ' · ' + detail({ ...task, room }))),
        h('span', { class: 'hint' }, label(owner))),
      h('div', { class: 'field' },
        h('div', { class: 'rnav' },
          h('button', { type: 'button', id: 'f-tasks-' + i, class: 'btn btn-secondary btn-sm', 'data-edit': true,
            'aria-label': 'Edit ' + title, text: 'Edit', onClick: () => edit(task) }),
          h('button', { type: 'button', hidden: tasks.length === 1, class: 'btn btn-link btn-sm', 'data-remove': true,
            'aria-label': 'Remove ' + title, text: 'Remove', onClick: () => remove(task) }))));
  }));
  $('#limit').hidden = tasks.length < 100;
  $('#add-task').disabled = tasks.length >= 100;
}

function commit(next, nextRooms, focusIndex) {
  tasks = next;
  rooms = nextRooms.filter(room => tasks.some(t => t.roomId === room.id));
  edited = true;
  invalidate();
  taskList();
  $('#f-tasks-' + Math.min(tasks.length - 1, focusIndex)).focus();
  announce(tasks.length + (tasks.length === 1 ? ' chore.' : ' chores.') +
    (controller.state === 'stale' ? ' Generate again to update the chart.' : ''));
}

async function remove(task) {
  if (tasks.length < 2) return;
  if (await confirmAction({ title: 'Remove this chore?', body: '“' + task.title + '” and its assignments will be removed from every week.', confirmLabel: 'Remove' })) {
    commit(tasks.filter(t => t !== task), rooms, tasks.indexOf(task));
  }
}

function memberIssues(members) {
  const result = core(validateMembers, members);
  if (result.ok) return [];
  if (result.errors[0].code === 'DUPLICATE_MEMBER_NAME') {
    const i = members.findIndex((_, i) => !core(validateMembers, members.slice(0, i + 1)).ok);
    return issues(result, { members: members.slice(0, i + 1) });
  }
  return issues(result, { members });
}

const box = (name, value, text, selected) => h('label', { class: 'check' },
  h('input', { type: 'checkbox', name, value, checked: selected }), h('span', {}, label(text)));

function edit(task) {
  const members = people();
  const errors = memberIssues(members);
  if (errors.length) return showErrors(form, errors);
  clearErrors(form);
  draft = { task, members, dirty: false };
  $('#editor-title').textContent = task ? 'Edit chore' : 'Add a chore';
  $('#editor-title').after(summary);
  $('#f-title').value = task?.title || '';
  $('#f-category').value = task?.category ?? 'Household';
  $('#f-room').value = roomName(task?.roomId);
  $('#f-estimatedMinutes').value = task?.estimatedMinutes ?? '';
  $('#days').replaceChildren(...days().map(day => box('day', day.index, day.short, task?.weekdays.includes(day.index))));
  $('#eligible').replaceChildren(...members.map(p =>
    box('eligible', p.id, p.name, task?.eligibleMemberIds?.includes(p.id) ?? true)));
  $('#f-fixedMemberId').replaceChildren(h('option', { value: '', text: 'Use the rota' }),
    ...members.map(p => h('option', { value: p.id, text: p.name, selected: task?.fixedMemberId === p.id })));
  ownerHint();
  editor.showModal();
  focusElement($('#f-title'));
}

function ownerHint() {
  const owner = $('#f-fixedMemberId');
  $('#owner').replaceChildren(...(owner.value ? label('Every week · ' + owner.selectedOptions[0].text) : []));
}

function close() {
  clearErrors(form);
  form.querySelector('.notice').after(summary);
  editor.close();
  const opener = draft.task ? $('#f-tasks-' + tasks.indexOf(draft.task)) : $('#add-task');
  draft = null;
  opener.focus();
  if (!hasWork() && !controller.model) disarm();
}

function save() {
  const { task, members } = draft;
  const minutes = $('#f-estimatedMinutes').value.trim();
  const eligible = checked('eligible');
  const room = $('#f-room').value.trim().normalize('NFC');
  const nextRooms = rooms.slice();
  let roomId = null;
  if (room) {
    roomId = rooms.find(r => r.name === room)?.id;
    if (!roomId) {
      roomId = identity.next('room').id;
      nextRooms.push({ id: roomId, name: room });
    }
  }
  const candidate = {
    id: task?.id ?? identity.next('task').id, sourceId: task?.sourceId,
    assignmentIndex: task?.assignmentIndex ?? nextIndex,
    title: $('#f-title').value.trim(), category: $('#f-category').value.trim(), roomId,
    estimatedMinutes: minutes === '' ? null : /^\d+$/.test(minutes) ? Number(minutes) : NaN,
    weekdays: checked('day').map(Number), fixedMemberId: $('#f-fixedMemberId').value || null,
    eligibleMemberIds: eligible.length === members.length ? undefined : eligible
  };
  const next = task ? tasks.map(t => t === task ? candidate : t) : [...tasks, candidate];
  const active = nextRooms.filter(r => next.some(t => t.roomId === r.id));
  // Validate the edit independently so several chores awaiting owner repair
  // can be fixed one by one. The complete rota is generated only on submit.
  const valid = core(validateTasks, { rooms: active, tasks: next });
  const check = valid.ok ? core(generateChoreChart, {
    rooms: active, tasks: [candidate], members, startDate: firstDate, weekStartsOn: defaultStart, horizonWeeks: 1
  }) : valid;
  if (!check.ok) return showErrors(form, issues(check, { editing: true, subject: candidate.title }));
  Object.assign(candidate, valid.value[next.indexOf(candidate)]);
  if (!task) nextIndex++;
  close();
  commit(next, active, next.indexOf(candidate));
}

function explainDate() {
  const result = start();
  $('#adjusted').textContent = result.ok && date.value !== result.value
    ? 'The chart will start on ' + longDate(result.value, Number(boundary.value)) + '.' : '';
}

function calculate() {
  clearOutput();
  const members = people();
  const errors = memberIssues(members);
  const adjusted = start();
  if (!adjusted.ok) errors.push(...issues(adjusted));
  tasks.forEach((task, i) => {
    if (task.review) errors.push({ path: 'tasks[' + i + ']', message: 'Edit “' + task.title + '” and agree who should take over.' });
  });
  if (errors.length) return { ok: false, issues: errors };
  const result = core(generateChoreChart, {
    tasks, rooms, members, startDate: adjusted.value, weekStartsOn: Number(boundary.value),
    horizonWeeks: Number(length.value), mode: mode()
  });
  if (!result.ok) return { ok: false, issues: issues(result) };
  const model = toModel(result);
  for (const field of $$('#filters select')) field.disabled = false;
  return { ok: true, model, status: jobs(model.workload.total.occurrenceCount) + ' from ' + model.weeks[0].cells[0].label + '.' };
}

function reset() {
  roster.reset();
  tasks = starters.value.map(task => ({ ...task, id: identity.next('task').id }));
  nextIndex = tasks.length;
  rooms = [];
  edited = false;
  boundary.value = String(defaultStart);
  firstDate = core(startOfWeek, today(), defaultStart).value;
  date.value = firstDate;
  $('#adjusted').textContent = '';
  clearOutput();
  for (const input of $$('#result-export input')) input.checked = input.defaultChecked;
  for (const node of $$('#agenda, #result-tiles, #grid tbody, #person, [data-warning-list]')) node.replaceChildren();
  taskList();
}

const printer = createPrint({
  build: buildPrint,
  getState: () => draft?.dirty ? { state: 'stale' } : controller
});

if (starters.ok) {
  reset();
  controller = createController({
    hasWork, calculate, render, reset,
    exports: { print: printer.print, csv: model => exportChart(model, $('[data-action=csv]').dataset.filename, generic.checked) }
  });
  $('#load-notice').hidden = true;
}

form.addEventListener('input', event => {
  if (event.target.matches('[data-affects-result]')) invalidate();
  if (event.target.closest('#f-members')) taskList();
  if (event.target === date || event.target === boundary) explainDate();
});
boundary.addEventListener('change', taskList);
$('#add-task').addEventListener('click', () => edit(null));
$('#f-fixedMemberId').addEventListener('change', ownerHint);
editor.addEventListener('input', () => { draft.dirty = true; arm(); clearOutput(); });
editor.addEventListener('cancel', event => { event.preventDefault(); close(); });
editor.addEventListener('keydown', event => {
  if (event.key === 'Enter' && event.target.matches('input[type=text]') && !event.isComposing) {
    event.preventDefault();
    save();
  }
});
$('#cancel').addEventListener('click', close);
$('#save-task').addEventListener('click', save);
$('#filters').addEventListener('change', () => { if (controller.state === 'result') showWeek(controller.model); });
generic.addEventListener('change', clearOutput);
