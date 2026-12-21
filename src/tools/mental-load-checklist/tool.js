import '/js/ui/site.js';
import { $, $$, h, clear, focusElement } from '/js/ui/dom.js';
import { createController } from '/js/ui/controller.js';
import { createRows, isDefault } from '/js/ui/repeatable-rows.js';
import { createIdentity } from '/js/ui/identity.js';
import { confirmAction } from '/js/ui/confirm.js';
import { showErrors, clearErrors } from '/js/ui/errors.js';
import { announce } from '/js/ui/announce.js';
import { arm, disarm } from '/js/ui/unsaved-guard.js';
import { hideFallback } from '/js/ui/copy.js';
import { createPrint } from '/js/ui/print.js';
import { CORE_VERSIONS } from '/js/adapters/run-core.js';
import { mentalLoadCatalogue, VERSION } from '../../js/core/batch2/mental-load.mjs';
import { buildModel, checkTasks, validStage } from './model.js';
import { count, stageCount, stages, statuses } from './text.js';
import { exportMap } from './csv.js';
import { buildPrint } from './print-model.js';

const form = $('#workspace');
const editor = $('#editor');
const summary = $('#error-summary');
const search = $('#f-search');
const filter = $('#f-filter');
const identity = createIdentity();
const { categories, responsibilities } = mentalLoadCatalogue;
const categoryName = id => categories.find(category => category.id === id).label;
const instance = source => ({
  id: identity.next('task').id, sourceId: source.id, title: source.title, category: categoryName(source.categoryId)
});
const stageId = (task, stage) => task.id + '-' + stage.toLowerCase();
const stageSelect = (task, stage) => $('#f-' + stageId(task, stage));
let tasks = [];
let controller;
let members;
let changed = false;

function clearOutput() {
  hideFallback();
  $('#export-status').textContent = '';
  clear($('[data-print-root]'));
}

function invalidate() {
  if (!summary.hidden) clearErrors(form);
  clearOutput();
  controller.invalidate();
}

function hasWork() {
  return changed || members.rows().some(row => !isDefault($('input', row)));
}

function people() {
  return members.entries().map(({ id, creationIndex, el }) => ({
    id, creationIndex, name: $('input', el).value
  }));
}

// Keep unusually long words readable in narrow cards without adding
// characters to the displayed or exported text.
function wrapped(text) {
  const fragment = document.createDocumentFragment();
  for (const word of text.split(/(\s+)/u)) {
    if (word.length < 10) { fragment.append(word); continue; }
    const letters = Array.from(word);
    while (letters.length) {
      fragment.append(letters.splice(0, 4).join(''));
      if (letters.length) fragment.append(h('wbr'));
    }
  }
  return fragment;
}

function readStage(task, stage) {
  const select = stageSelect(task, stage);
  const ids = $$('input:checked', select.parentElement).map(input => input.value);
  return { status: select.value, ids };
}

// Only the changed card needs its controls read on a stage edit. The
// summaries are for navigation, never a source of export or result data.
function progress(updated = tasks) {
  const memberIds = new Set(members.entries().map(member => member.id));
  for (const task of updated) {
    const reviewed = [];
    const pending = [];
    for (const stage of stages) {
      const choice = readStage(task, stage);
      if (!validStage(choice, memberIds)) pending.push(stage);
      else if (choice.status !== 'unreviewed') reviewed.push(stage);
    }
    const note = $('#' + task.id + ' [data-reviewed]');
    note.dataset.reviewed = reviewed.length;
    const detail = pending.length ? ' · Choose people for ' + pending.join(', ') :
      reviewed.length && reviewed.length < stages.length ? ' · ' + reviewed.join(', ') : '';
    note.textContent = reviewed.length + ' of ' + stages.length + ' stages reviewed' + detail;
  }
  const total = $$('#tasks [data-reviewed]').reduce((sum, note) => sum + Number(note.dataset.reviewed), 0);
  const message = tasks.length ? total + ' of ' + tasks.length * stages.length + ' stages reviewed · ' + count(tasks.length)
    : 'Choose a suggestion or add a responsibility to begin.';
  if ($('#selection').textContent !== message) $('#selection').textContent = message;
}

// The draft lives in the controls. Only a change of status clears the
// participants. Changes of name, title and membership retain selected IDs.
function participants(task, stage, keep = true) {
  const select = stageSelect(task, stage);
  const shared = select.value === 'shared';
  const selected = keep ? readStage(task, stage).ids : [];
  const group = clear($('[data-owners]', select.parentElement));
  group.hidden = !shared && select.value !== 'one_owner';
  if (group.hidden) return;
  group.append(h('legend', { class: 'hint' }, shared ? 'Choose at least two' : 'Choose one',
    h('span', { class: 'sr-only', text: ' for ' + task.title + ', ' + stage })));
  const choices = people();
  if (shared && choices.length === 1) {
    group.append(h('p', { class: 'hint', text: 'Add another person in step 1 to share this stage.' }));
  }
  const options = h('div', { class: 'rnav' });
  choices.forEach(({ id, name }, i) => {
    const input = h('input', {
      type: shared ? 'checkbox' : 'radio', name: stageId(task, stage), value: id,
      checked: selected.includes(id), autocomplete: 'off', 'data-affects-result': true
    });
    options.append(h('label', { class: 'check' }, input, h('span', {}, wrapped(name.trim() || 'Name ' + (i + 1)))));
  });
  group.append(options);
}

function refreshParticipants() {
  for (const task of tasks) {
    for (const stage of stages) {
      if (['one_owner', 'shared'].includes(stageSelect(task, stage).value)) participants(task, stage);
    }
  }
  progress();
}

// Intercept only referenced removals, before the repeatable rows handler.
// A repair is atomic: either every affected stage returns to Unreviewed
// before deletion, or the person and all assignments remain untouched.
async function repairBeforeRemoval(event) {
  const button = event.target.closest('[data-row-remove]');
  if (!button) return;
  const row = button.closest('[data-row]');
  const affected = [];
  for (const task of tasks) {
    for (const stage of stages) {
      if (readStage(task, stage).ids.includes(row.dataset.rowId)) affected.push({ task, stage });
    }
  }
  if (!affected.length) return;
  event.stopPropagation();
  const name = $('input', row).value.trim() || 'this person';
  const examples = affected.slice(0, 3).map(({ task, stage }) => task.title + ' (' + stage + ')');
  const rest = affected.length > 3 ? ' and ' + (affected.length - 3) + ' more' : '';
  const ok = await confirmAction({
    title: 'Remove ' + name + '?',
    body: 'Return ' + stageCount(affected.length) + ' to Unreviewed first, clearing all names from ' +
      examples.join(', ') + rest + '. Cancel to edit these stages yourself.',
    confirmLabel: 'Reset stages and remove'
  });
  if (!ok) return;
  for (const { task, stage } of affected) {
    stageSelect(task, stage).value = 'unreviewed';
    participants(task, stage, false);
  }
  await members.remove(row);
}

function stageField(task, stage) {
  const id = 'f-' + stageId(task, stage);
  const select = h('select', {
    id, class: 'select', autocomplete: 'off', 'data-affects-result': true,
    onChange: () => participants(task, stage, false)
  });
  for (const [status, title] of Object.entries(statuses)) select.add(new Option(title, status));
  const title = h('label', { class: 'field__label', for: id }, stage,
    h('span', { class: 'sr-only', text: ' for ' + task.title }));
  return h('li', { class: 'field', dataset: { stage: stage.toLowerCase() } },
    title, select, h('fieldset', { class: 'field', hidden: true, 'data-owners': true }));
}

function taskCard(task, open = false) {
  const action = (text, onClick) => h('button', {
    type: 'button', class: 'btn btn-link', 'aria-label': text + ' ' + task.title, onClick
  }, text);
  return h('li', { class: 'row-card', id: task.id, dataset: { source: task.sourceId || '' } },
    h('details', { open },
      h('summary', {}, h('strong', { 'data-task-title': true }, wrapped(task.title)),
        h('span', { class: 'tile__note', dataset: { reviewed: 0 } })),
      h('div', { class: 'rnav' }, h('span', { class: 'tile__label' }, wrapped(task.category)),
        action('Edit', () => edit(task)), action('Remove', () => remove(task))),
      h('ul', { class: 'tiles', role: 'list' }, stages.map(stage => stageField(task, stage)))));
}

function reflect() {
  for (const input of $$('#suggestions input')) input.checked = tasks.some(task => task.sourceId === input.value);
}

function commit(next) {
  const previous = tasks;
  tasks = next;
  changed = true;
  invalidate();
  // Preserve existing stage controls through unrelated edits and additions.
  for (const task of previous) if (!tasks.some(t => t.id === task.id)) $('#' + task.id).remove();
  for (const task of tasks) {
    const prior = previous.find(t => t.id === task.id);
    if (!prior) $('#tasks').append(taskCard(task));
    else if (prior.title !== task.title || prior.category !== task.category) {
      const choices = stages.map(stage => readStage(task, stage));
      $('#' + task.id).replaceWith(taskCard(task, true));
      choices.forEach(({ status, ids }, i) => {
        const select = stageSelect(task, stages[i]);
        select.value = status;
        participants(task, stages[i], false);
        for (const input of $$('input', select.parentElement)) input.checked = ids.includes(input.value);
      });
    }
  }
  progress();
  reflect();
  announce(count(tasks.length) + ' selected.');
}

async function remove(task, fromCatalogue = false) {
  const source = responsibilities.find(item => item.id === task.sourceId);
  const reviewed = stages.some(stage => stageSelect(task, stage).value !== 'unreviewed');
  if (reviewed || !source || source.title !== task.title || categoryName(source.categoryId) !== task.category) {
    const ok = await confirmAction({
      title: 'Remove this responsibility?', body: 'This removes “' + task.title + '” and all its stage choices.',
      confirmLabel: 'Remove'
    });
    if (!ok) return reflect();
  }
  const index = tasks.findIndex(t => t.id === task.id);
  commit(tasks.filter(t => t.id !== task.id));
  const neighbour = tasks[index] || tasks[index - 1];
  if (!fromCatalogue) focusElement(neighbour ? $('#' + neighbour.id + ' summary') : $('#add-task'));
}

function addSuggestions(items, target) {
  const additions = items.filter(item => !tasks.some(t => t.sourceId === item.id)).map(instance);
  if (!additions.length) return announce('All suggestions are already selected.');
  const result = checkTasks([...tasks, ...additions], target);
  if (result.ok) commit(result.value);
  else {
    reflect();
    showErrors(form, result.issues);
  }
}

function browse() {
  if ($('#suggestions input[aria-invalid]')) clearErrors(form);
  const query = search.value.trim().toLowerCase();
  const list = clear($('#suggestions'));
  let found = 0;
  for (const category of categories) {
    const matches = responsibilities.filter(item => item.categoryId === category.id &&
      (item.title + ' ' + category.label).toLowerCase().includes(query));
    if (!matches.length) continue;
    found += matches.length;
    const items = h('div', { class: 'checks' });
    for (const item of matches) {
      const input = h('input', { id: 'f-' + item.id, type: 'checkbox', value: item.id, autocomplete: 'off' });
      input.addEventListener('change', () => {
        const selected = tasks.find(task => task.sourceId === item.id);
        if (selected) remove(selected, true);
        else addSuggestions([item], item.id);
      });
      items.append(h('label', { class: 'check' }, input, h('span', { text: item.title })));
    }
    list.append(h('details', { open: Boolean(query) }, h('summary', { text: category.label }), items));
  }
  $('#matches').textContent = found ? count(found) + ' found.' : 'No matches. Try a different word or add your own.';
  reflect();
}

let editing;
function edit(task) {
  clearErrors(form);
  editing = task;
  $('#editor-title').textContent = task ? 'Edit responsibility' : 'Add a responsibility';
  $('#f-title').value = task?.title || '';
  $('#f-category').value = task?.category || 'Other';
  const titles = new Set([...categories.map(c => c.label), ...tasks.map(t => t.category), 'Other']);
  clear($('#categories')).append(...Array.from(titles, value => h('option', { value })));
  editor.prepend(summary);
  editor.showModal();
  $('#f-title').focus();
}

function closeEditor(target) {
  clearErrors(form);
  $('.notice', form).after(summary);
  editor.close();
  for (const input of $$('input', editor)) input.value = '';
  clear($('#categories'));
  focusElement(target || (editing ? $('#' + editing.id + ' button') : $('#add-task')));
  editing = null;
  if (!hasWork() && !controller.model) disarm();
}

function save() {
  const next = { ...(editing || { id: identity.next('task').id }), title: $('#f-title').value, category: $('#f-category').value };
  const result = checkTasks(editing ? tasks.map(t => t.id === next.id ? next : t) : [...tasks, next]);
  if (!result.ok) return showErrors(form, result.issues);
  const saved = result.value.find(t => t.id === next.id);
  if (saved.title !== editing?.title || saved.category !== editing?.category) commit(result.value);
  if (!editing) $('#' + saved.id + ' details').open = true;
  closeEditor(editing ? null : stageSelect(saved, 'Notice'));
}

function reset() {
  members.reset();
  changed = false;
  clearOutput();
  clear($('#tasks'));
  for (const body of $$('#result tbody, #result-tiles')) clear(body);
  $('#catalogue').open = false;
  for (const control of $$('#result-export input')) control.checked = control.defaultChecked;
  tasks = responsibilities.filter(item => item.starter).map(instance);
  $('#tasks').append(...tasks.map((task, index) => taskCard(task, index === 0)));
  progress();
  browse();
}

function calculate() {
  const result = buildModel(people(), tasks, readStage);
  if (!result.ok) return result;
  const status = count(tasks.length) + ' on your map. ' + stageCount(result.model.reviewed) + ' reviewed.';
  return { ...result, status, announcement: 'Map ready. ' + status };
}

const tableRow = (heading, cells) => h('tr', {}, h('th', { scope: 'row' }, heading),
  cells.map((cell, i) => h('td', { dataset: { label: stages[i] } }, cell)));

function drawMap(model) {
  const visible = model.rows.filter(row => !filter.value || row.cells.some(cell => cell.status === filter.value));
  $('#shown').textContent = 'Showing ' + visible.length + ' of ' + count(model.rows.length) + '.';
  $('#map').parentElement.hidden = !visible.length;
  clear($('#map tbody')).append(...visible.map(task => tableRow(
    h('span', {}, wrapped(task.title), h('span', { class: 'tile__note' }, wrapped(task.category))),
    task.cells.map(({ status, owners }) => h('span', {}, statuses[status],
      owners.map(owner => h('span', { class: 'tile__note' }, wrapped(owner.name))))))));
}

function render(model) {
  clearOutput();
  filter.value = '';
  drawMap(model);
  const summary = clear($('#result-tiles'));
  const totals = clear($('#totals tbody'));
  for (const [status, title] of Object.entries(statuses)) {
    const values = stages.map(stage => model.totals[status][stage]);
    totals.append(tableRow(title, values));
    summary.append(h('li', {},
      h('span', { class: 'tile__label', text: title }),
      h('strong', { class: 'tile__value', text: model.totals[status].total })));
  }
  const table = clear($('#people tbody'));
  for (const person of model.people) {
    const heading = h('span', {}, h('span', {}, wrapped(person.name)));
    if (person.name !== person.generic) {
      heading.append(h('span', { class: 'tile__note', text: 'Generic label · ' + person.generic }));
    }
    table.append(tableRow(heading, stages.map(stage => {
      const counts = person.counts[stage];
      return h('span', {}, h('b', { text: counts.one_owner }), ' solo · ', h('b', { text: counts.shared }), ' shared');
    })));
  }
}

function start() {
  if (VERSION !== CORE_VERSIONS.batch2 || !editor.showModal) return;
  members = createRows({
    group: $('[data-rows]'), initial: 2, allocate: identity.allocator('member'),
    defaults: { field: 'input', pattern: 'Person {n}' },
    onChange() { changed = true; invalidate(); refreshParticipants(); }
  });
  $('#f-members').addEventListener('click', repairBeforeRemoval, true);
  $('#f-members').addEventListener('input', ({ target }) => {
    invalidate();
    const row = target.closest('[data-row]');
    const name = target.value.trim() || $('label', row).textContent;
    for (const input of $$('#tasks input[value="' + row.dataset.rowId + '"]')) input.nextElementSibling.replaceChildren(wrapped(name));
  });
  $('#tasks').addEventListener('change', ({ target }) => {
    changed = true;
    invalidate();
    const id = target.closest('[data-source]').id;
    progress([tasks.find(task => task.id === id)]);
  });
  search.addEventListener('input', browse);
  search.addEventListener('keydown', event => { if (event.key === 'Enter') event.preventDefault(); });
  $('#all').addEventListener('click', () => addSuggestions(responsibilities, 'search'));
  $('#jump').addEventListener('click', () => focusElement($('[type=submit]', form)));
  $('#add-task').addEventListener('click', () => edit(null));
  $('#save-task').addEventListener('click', save);
  $('#cancel').addEventListener('click', () => closeEditor());
  editor.addEventListener('input', arm);
  editor.addEventListener('cancel', event => { event.preventDefault(); closeEditor(); });
  editor.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.target.matches('input') && !event.isComposing) {
      event.preventDefault();
      save();
    }
  });
  filter.add(new Option('Any status', ''));
  for (const [status, title] of Object.entries(statuses)) filter.add(new Option(title, status));
  filter.addEventListener('change', () => drawMap(controller.model));
  const names = $('[name=print-option][value=names]');
  names.addEventListener('change', clearOutput);
  const printer = createPrint({
    build: buildPrint, getState: () => ({ state: editor.open ? 'stale' : controller.state, model: controller.model })
  });
  reset();
  controller = createController({
    calculate, render, reset, hasWork,
    exports: {
      print: () => printer.print(),
      csv: model => exportMap(model, names.checked, $('[data-action=csv]').dataset.filename)
    }
  });
  $('#load-notice').hidden = true;
}

start();
