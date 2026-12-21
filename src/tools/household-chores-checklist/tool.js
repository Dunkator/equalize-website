import '/js/ui/site.js';
import { $, $$, h, clear, focusElement } from '/js/ui/dom.js';
import { createController } from '/js/ui/controller.js';
import { createIdentity } from '/js/ui/identity.js';
import { confirmAction } from '/js/ui/confirm.js';
import { showErrors, clearErrors } from '/js/ui/errors.js';
import { announce } from '/js/ui/announce.js';
import { arm, disarm } from '/js/ui/unsaved-guard.js';
import { hideFallback } from '/js/ui/copy.js';
import { createPrint } from '/js/ui/print.js';
import { runCore, CORE_VERSIONS } from '/js/adapters/run-core.js';
import {
  getCatalogue, applyChecklistPreset, validateTasks, groupTasks, createChecklist,
  setChecklistCompletion, resetChecklistCompletion, regroupChecklist
} from '/js/core/household/index.mjs';
import { issues } from './messages.js';
import { exportChecklist } from './csv.js';
import { buildPrint } from './print-model.js';

const core = (fn, ...args) => runCore(fn, args, { version: CORE_VERSIONS.household });
const form = $('#workspace');
const editor = $('#editor');
const summary = $('#error-summary');
const search = $('#f-search');
const browse = $('#f-browse');
const household = $('#f-household');
const identity = createIdentity();
const catalogue = core(getCatalogue);
const categories = core(groupTasks, { tasks: catalogue.value });
const grouping = () => $('input[name="groupBy"]:checked').value;
const count = n => `${n} task${n === 1 ? '' : 's'}`;
const roomName = (rooms, id) => rooms.find(room => room.id === id)?.name;
const hasWork = () => Boolean(tasks.length || household.value.trim());
let tasks = [];
let rooms = [];
let completed = [];
let controller;

// Keep pasted strings readable even when a single word is wider than a card.
// Break opportunities are DOM nodes, never changes to the underlying labels.
function label(text) {
  const fragment = document.createDocumentFragment();
  for (const word of text.split(/(\s+)/u)) {
    if (word.length < 10) { fragment.append(word); continue; }
    const letters = Array.from(word);
    while (letters.length) {
      fragment.append(letters.splice(0, 8).join(''));
      if (letters.length) fragment.append(h('wbr'));
    }
  }
  return fragment;
}

function clearOutput() {
  hideFallback();
  $('#export-status').textContent = '';
  clear($('[data-print-root]'));
}

function invalidate() {
  clearOutput();
  controller.invalidate();
  for (const control of $$('#checklist input, #reset-ticks')) control.disabled = true;
  if (!hasWork() && !controller.model) disarm();
}

// Only validated edits are committed. A removed row loses its tick even if
// the same catalogue suggestion is added again before the next build.
function commit(next, nextRooms = rooms) {
  clearErrors(form);
  const changed = next.length !== tasks.length || next.some((task, i) =>
    ['id', 'title', 'note', 'category', 'roomId'].some(field => task[field] !== tasks[i][field]));
  if (changed || nextRooms.some(room => roomName(rooms, room.id) !== room.name)) {
    tasks = next;
    rooms = nextRooms.filter(room => tasks.some(task => task.roomId === room.id));
    completed = completed.filter(id => tasks.some(task => task.id === id));
    invalidate();
  }
  reflectSelection();
  announce(`${count(tasks.length)} selected.` + (controller.state === 'stale' ? ' Build again to update your checklist.' : ''));
}

function addPreset(presetId) {
  const result = core(applyChecklistPreset, { tasks, rooms, presetId });
  if (result.ok) commit(result.value);
  else showErrors(form, issues(result));
}

async function remove(items, wholeGroup = false) {
  const original = catalogue.value.find(task => task.id === items[0].id);
  if (wholeGroup || !original || items[0].note || items[0].roomId || completed.includes(items[0].id)
    || original.title !== items[0].title || original.category !== items[0].category) {
    const confirmed = await confirmAction({
      title: wholeGroup ? 'Remove this group?' : 'Remove this task?',
      body: `This removes ${count(items.length)} from your selection, including any notes and ticks.`,
      confirmLabel: 'Remove'
    });
    if (!confirmed) return false;
  }
  const ids = new Set(items.map(item => item.id));
  commit(tasks.filter(task => !ids.has(task.id)));
  return true;
}

// Browsing filters the catalogue only. Its labels and IDs stay independent
// of renamed selections, copies, custom tasks and the supplementary starter.
function selectionFor(id) {
  return tasks.find(task => task.id === id) || tasks.find(task => task.sourceId === id && task.roomId === null);
}

function showSuggestions() {
  const query = search.value.trim().toLowerCase();
  const group = categories.value[browse.selectedIndex];
  const matches = query
    ? catalogue.value.filter(item => (item.title + ' ' + item.category).toLowerCase().includes(query))
    : group.items;
  $('#matches').textContent = query
    ? (matches.length ? `${count(matches.length)} found across all categories.` : 'No matches. Try another word or add your own task.')
    : `${count(matches.length)} in this category.`;
  $('#next').hidden = Boolean(query);
  const list = clear($('#suggestions'));
  for (const item of matches) {
    const input = h('input', { type: 'checkbox', value: item.id, checked: Boolean(selectionFor(item.id)) });
    input.addEventListener('change', async () => {
      const selected = selectionFor(item.id);
      if (selected) {
        if (!await remove([selected])) input.checked = true;
        return;
      }
      const result = core(validateTasks, { tasks: [...tasks, item], rooms });
      if (result.ok) commit(result.value);
      else {
        input.checked = false;
        showErrors(form, issues(result));
      }
    });
    list.append(h('li', {}, h('label', { class: 'check' }, input, h('span', { text: item.title }))));
  }
}

function reflectSelection() {
  for (const input of $$('#suggestions input')) input.checked = Boolean(selectionFor(input.value));
  categories.value.forEach((category, index) => {
    const n = category.items.filter(item => selectionFor(item.id)).length;
    browse.options[index].textContent = `${category.label} (${n}/${category.items.length})`;
  });
  $('#selected-count').textContent = count(tasks.length);
  $('#shortcuts').hidden = !tasks.length;
  $('#review-selection').textContent = 'Review ' + count(tasks.length);
  $('#selected-hint').textContent = tasks.length
    ? 'Open a group to edit, copy or remove a task.'
    : 'Choose suggestions or add your own tasks. Your list will appear here.';
  const groups = core(groupTasks, { tasks, rooms, groupBy: grouping() });
  if (!groups.ok) return showErrors(form, issues(groups));
  const open = new Set($$('#preview details[open]').map(el => el.groupKey));
  const preview = clear($('#preview'));
  for (const group of groups.value) {
    const list = h('ul', { class: 'checks', role: 'list' });
    for (const task of group.items) {
      const detail = grouping() === 'room' ? task.category : roomName(rooms, task.roomId);
      const edit = h('button', {
        class: 'btn btn-link', type: 'button', id: 'edit-' + task.id,
        onClick: () => editTask(task)
      }, h('span', {}, h('span', { class: 'sr-only', text: 'Edit ' }), label(task.title + (detail ? ' · ' + detail : '')),
        h('span', { class: 'sr-only', text: ' in ' + group.label })));
      list.append(h('li', {}, edit));
    }
    const title = h('summary', {}, label(group.label), h('span', { class: 'more__hint', text: ` (${group.items.length})` }));
    const removeGroup = h('button', {
      class: 'btn btn-secondary btn-sm', type: 'button', text: 'Remove group',
      onClick: async () => { if (await remove(group.items, true)) focusElement($('#selected-count')); }
    });
    const panel = h('details', { open: open.has(group.key) }, title, h('div', {}, list, removeGroup));
    panel.groupKey = group.key;
    preview.append(panel);
  }
}

search.addEventListener('input', showSuggestions);
search.addEventListener('keydown', event => { if (event.key === 'Enter') event.preventDefault(); });
browse.addEventListener('change', () => { search.value = ''; showSuggestions(); });
$('#next').addEventListener('click', () => {
  browse.selectedIndex = (browse.selectedIndex + 1) % browse.length;
  showSuggestions();
  focusElement(browse);
});
$('#essentials').addEventListener('click', () => addPreset('essentials'));
$('#all').addEventListener('click', () => addPreset('all'));
$('#review-selection').addEventListener('click', () => focusElement($('#selected-count')));
$('#organise').addEventListener('click', () => focusElement($('input[name="groupBy"]:checked')));

// Single modal editor. Move the shared summary with it so error links and
// focus stay in the active dialog. No changes escape a cancelled edit.
const roomSelect = $('#f-room');
const nameField = $('#f-roomName');
let editing;
let opener;
function chooseRoom() {
  $('#room-editor').hidden = !roomSelect.value;
  nameField.value = roomName(rooms, roomSelect.value) || '';
  $('#f-roomName-hint').textContent = nameField.value
    ? 'Renaming changes this room for every task in it. Up to 40 characters.'
    : 'Up to 40 characters.';
}

function editTask(item) {
  clearErrors(form);
  editing = item;
  opener = item ? 'edit-' + item.id : 'add-task';
  $('#editor-title').textContent = item ? 'Edit task' : 'Add a task';
  $('#f-title').value = item?.title || '';
  $('#f-category').value = item?.category || 'Other';
  $('#f-note').value = item?.note || '';
  const names = new Set([...categories.value.map(group => group.label), ...tasks.map(task => task.category), 'Other']);
  clear($('#categories')).append(...Array.from(names, value => h('option', { value })));
  clear(roomSelect).append(new Option('No room', ''), ...rooms.map(room => new Option(room.name, room.id)), new Option('Add a room…', 'new'));
  roomSelect.value = item?.roomId || '';
  chooseRoom();
  $('#remove-task').hidden = $('#copy-task').hidden = !item;
  editor.prepend(summary);
  editor.showModal();
  $('#f-title').focus();
}

function closeEditor() {
  clearErrors(form);
  $('.notice', form).after(summary);
  editor.close();
  for (const input of $$('input, textarea, select', editor)) input.value = '';
  editing = null;
  if (!hasWork() && !controller.model) disarm();
  const source = document.getElementById(opener);
  if (source && source.closest('details')) source.closest('details').open = true;
  focusElement(source || $('#selected-count'), { preventScroll: Boolean(source) });
}

function saveTask() {
  if (roomSelect.value && /^no\s+room$/i.test(nameField.value.trim())) {
    showErrors(form, [{ path: 'roomName', message: 'Choose another name. “No room” is for tasks without a room.' }]);
    return;
  }
  const roomId = roomSelect.value === 'new' ? identity.next('room').id : roomSelect.value || null;
  const next = {
    ...(editing || { id: identity.next('task').id }), roomId,
    title: $('#f-title').value, category: $('#f-category').value, note: $('#f-note').value
  };
  const proposed = tasks.some(task => task.id === next.id)
    ? tasks.map(task => task.id === next.id ? next : task)
    : [...tasks, next];
  const nextRooms = rooms.filter(room => proposed.some(task => task.roomId === room.id))
    .map(room => room.id === roomId ? { ...room, name: nameField.value } : room);
  if (roomSelect.value === 'new') nextRooms.push({ id: roomId, name: nameField.value });
  const result = core(createChecklist, { tasks: proposed, rooms: nextRooms });
  if (!result.ok) return showErrors(form, issues(result, true));
  commit(result.value.items, result.value.rooms);
  closeEditor();
}

$('#add-task').addEventListener('click', () => editTask(null));
$('#save-task').addEventListener('click', saveTask);
$('#cancel').addEventListener('click', closeEditor);
roomSelect.addEventListener('change', chooseRoom);
editor.addEventListener('input', arm);
editor.addEventListener('cancel', event => { event.preventDefault(); closeEditor(); });
editor.addEventListener('keydown', event => {
  if (event.key === 'Enter' && event.target.matches('input') && !event.isComposing) {
    event.preventDefault();
    saveTask();
  }
});
$('#copy-task').addEventListener('click', () => {
  clearErrors(form);
  editing = { ...editing, id: identity.next('task').id };
  $('#editor-title').textContent = 'Copy to another room';
  $('#copy-task').hidden = $('#remove-task').hidden = true;
  roomSelect.value = 'new';
  chooseRoom();
  roomSelect.focus();
});
$('#remove-task').addEventListener('click', async () => {
  if (await remove([editing])) closeEditor();
});

// Result controls are keyed by task, never by visible position. Tick changes
// leave the focused checkbox in place. Only builds and regrouping replace rows.
function refresh(result) {
  if (!result.ok) {
    invalidate();
    showErrors(form, issues(result));
    return;
  }
  controller.refresh(result.value);
  announce(progressText(result.value));
}

const progressText = model => `${model.counts.completed} of ${model.counts.total} completed.`;
function drawGroups(model) {
  const list = clear($('#checklist'));
  for (const group of model.groups) {
    const rows = h('ul', { class: 'checks', role: 'list' });
    for (const item of group.items) {
      const detail = model.groupBy === 'room' ? item.category : roomName(model.rooms, item.roomId);
      const tick = h('input', {
        type: 'checkbox', value: item.id, autocomplete: 'off',
        onChange: () => refresh(core(setChecklistCompletion, controller.model, item.id, tick.checked))
      });
      const text = h('span', {}, label(item.title));
      if (model.groupBy === 'room') text.append(h('span', { class: 'sr-only', text: ' in ' + group.label }));
      for (const line of [detail, ...item.note.split('\n')]) {
        if (line) text.append(h('span', { class: 'tile__note' }, label(line)));
      }
      rows.append(h('li', {}, h('label', { class: 'check' }, tick, text)));
    }
    list.append(h('div', { class: 'field' }, h('h3', {}, label(group.label)), rows));
  }
}

function render(model) {
  clearOutput();
  completed = model.items.filter(item => item.completed).map(item => item.id);
  const { total, completed: done } = model.counts;
  $('#progress').textContent = `${done} of ${total}`;
  $('#remaining').textContent = total - done;
  $('#reset-ticks').disabled = false;
  $('#result-status').textContent = `Grouped by ${model.groupBy}. Tick each task as you finish it.`;
  if ($('#checklist').dataset.group !== model.groupBy) {
    drawGroups(model);
    $('#checklist').dataset.group = model.groupBy;
  }
  for (const input of $$('#checklist input')) input.checked = completed.includes(input.value);
}

function calculate() {
  const result = core(createChecklist, { tasks, rooms, groupBy: grouping(), completedTaskIds: completed });
  if (!result.ok) return { ok: false, issues: tasks.length ? issues(result) : [
    { path: 'search', message: 'Choose at least one task or add your own before building the checklist.' }
  ] };
  if ([...household.value.trim()].length > 40) {
    household.closest('details').open = true;
    return { ok: false, issues: [{ path: 'household', message: 'Use up to 40 characters for the household name.' }] };
  }
  delete $('#checklist').dataset.group;
  return {
    ok: true, model: result.value,
    status: `Grouped by ${grouping()}. Tick each task as you finish it.`,
    announcement: 'Checklist ready. ' + progressText(result.value)
  };
}

function reset() {
  tasks = [];
  rooms = [];
  completed = [];
  clearOutput();
  clear($('#checklist'));
  clear($('#categories'));
  clear(roomSelect);
  household.closest('details').open = false;
  for (const el of $$('#result-export input')) el.checked = el.defaultChecked;
  showSuggestions();
  reflectSelection();
}

for (const radio of $$('input[name="groupBy"]')) {
  radio.addEventListener('change', () => {
    reflectSelection();
    if (controller.state === 'result') refresh(core(regroupChecklist, controller.model, grouping()));
  });
}
$('#reset-ticks').addEventListener('click', () => refresh(core(resetChecklistCompletion, controller.model)));
household.addEventListener('input', invalidate);

function start() {
  if (!catalogue.ok || !categories.ok || !editor.showModal) return;
  for (const group of categories.value) browse.add(new Option(group.label, group.key));
  const printer = createPrint({
    build: (model, choices) => buildPrint(model, { ...choices, household: household.value.trim() }),
    getState: () => ({ state: editor.open ? 'stale' : controller.state, model: controller.model })
  });
  showSuggestions();
  reflectSelection();
  controller = createController({
    calculate, render, reset, hasWork,
    exports: {
      print: () => printer.print(),
      csv: model => exportChecklist(model, $('[data-action="csv"]').dataset.filename)
    }
  });
  $('#load-notice').hidden = true;
}

start();
