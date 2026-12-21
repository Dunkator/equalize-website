import '/js/ui/site.js';
import { $, $$, h, clear, focusElement } from '/js/ui/dom.js';
import { createController } from '/js/ui/controller.js';
import { confirmAction } from '/js/ui/confirm.js';
import { showErrors, clearErrors } from '/js/ui/errors.js';
import { announce } from '/js/ui/announce.js';
import { arm, disarm } from '/js/ui/unsaved-guard.js';
import { hideFallback } from '/js/ui/copy.js';
import { createPrint } from '/js/ui/print.js';
import {
  ready, categories, furnishingProfiles, householdProfiles, starters, priorities, kinds,
  statuses, choices, count, applicable, newEntry, snapshot, mark
} from './model.js';
import { issues, emptyIssue } from './messages.js';
import { exportChecklist } from './csv.js';
import { buildPrint } from './print-model.js';

const form = $('#workspace');
const editor = $('#editor');
const summary = $('#error-summary');
const search = $('#f-search');
const browse = $('#f-browse');
const resetButton = $('#reset-statuses');
const groupBy = () => $('input[name=groupBy]:checked').value;
const suggestions = () => applicable($('#f-furnishing').value, $('#f-household').value);
const essentials = () => suggestions().filter(item => item.essential);
const rows = () => draft?.items ?? [];
const detail = (item, grouping) => kinds[item.kind] + ' · ' +
  (grouping === 'priority' ? item.category : priorities[item.priority]);

let draft;
let controller;
let editing;
let dirty = false;

// Break long pasted words without altering the text copied or exported.
function label(text) {
  return text.split(/(\s+)/u).flatMap(word => {
    if (word.length < 10) return word;
    const parts = word.match(/.{1,7}/gu);
    return parts ? parts.flatMap((part, index) => index ? [h('wbr'), part] : part) : word;
  });
}

function clearOutput() {
  hideFallback();
  $('#export-status').textContent = '';
  clear($('[data-print-root]'));
}

function updateEssentialsHint() {
  const selected = new Set(rows().map(item => item.sourceId));
  const set = essentials();
  const missing = set.filter(item => !selected.has(item.id)).length;
  $('#essentials-hint').textContent = missing
    ? 'Adds ' + count(missing) + ' from the set of ' + set.length + '. Keeps your edits and statuses.'
    : 'All ' + set.length + ' Essentials for your home are on the list.';
}

function reflect() {
  updateEssentialsHint();
  const selected = new Set(rows().map(item => item.sourceId));
  for (const box of $$('#suggestions input')) box.checked = selected.has(box.value);
  const n = rows().length;
  $('#f-count').textContent = n ? count(n) + ' selected' : 'Your list is empty';
  $('#clear').hidden = !n;
  $('#review').textContent = 'Review ' + count(n);
  const open = new Set($$('#selection details[open]').map(panel => panel.groupKey));
  const selection = clear($('#selection'));
  for (const group of draft?.groups ?? []) {
    const list = h('ul', { class: 'rows', role: 'list' });
    for (const item of group.items) {
      const button = h('button', {
        type: 'button', class: 'btn btn-link', id: 'edit-' + item.id,
        onClick: () => edit(item.id)
      }, h('span', {}, h('span', { class: 'sr-only', text: 'Edit ' }), label(item.title)));
      list.append(h('li', { class: 'row-card' }, button,
        h('span', { class: 'tile__note' }, label(detail(item, draft.groupBy)),
          item.note && h('span', { class: 'tile__note' }, label(item.note)))));
    }
    const panel = h('details', { open: open.has(group.key) },
      h('summary', {}, label(group.label), ' (' + group.items.length + ')'), h('div', {}, list));
    panel.groupKey = group.key;
    selection.append(panel);
  }
}

// Commit only validated changes. Empty is a draft state, never an export.
function commit(next) {
  clearErrors(form);
  draft = next;
  dirty = true;
  clearOutput();
  controller.invalidate();
  for (const input of $$('#checklist select, #reset-statuses')) input.disabled = true;
  reflect();
  announce(count(rows().length) + ' selected.' + (controller.state === 'stale' ? ' Build again to update your list.' : ''));
}

function addSuggestions(sources) {
  const selected = new Set(rows().map(item => item.sourceId));
  const additions = sources.filter(source => !selected.has(source.id)).map(newEntry);
  if (!additions.length) {
    clearErrors(form);
    announce('All these suggestions are already selected.');
    return true;
  }
  const result = snapshot([...rows(), ...additions], groupBy(), draft);
  if (!result.ok) {
    const errors = issues(result);
    // The core flags a duplicate on the whole array. Locate the conflicting
    // suggestion with that same validator, without duplicating its key rules.
    if (errors[0].code === 'DUPLICATE_TASK') {
      const clash = additions.find(item => !snapshot([...rows(), item], groupBy(), draft).ok);
      if (clash) errors[0].message = 'Rename or remove “' + clash.title + '” in your selection before adding this suggestion.';
    }
    showErrors(form, errors);
    return false;
  }
  commit(result.model);
  return true;
}

async function remove(item) {
  if (!await confirmAction({
    title: 'Remove this entry?', body: 'This also removes its note and status.', confirmLabel: 'Remove'
  })) return false;
  const kept = rows().filter(row => row.id !== item.id);
  if (!kept.length) commit(null);
  else {
    const result = snapshot(kept, groupBy(), draft);
    if (!result.ok) {
      showErrors(form, issues(result, editor.open));
      return false;
    }
    commit(result.model);
  }
  return true;
}

function showSuggestions() {
  const matches = suggestions();
  const query = search.value.trim().normalize('NFC').toLowerCase();
  const visible = matches.filter(entry => query
    ? entry.title.toLowerCase().includes(query)
    : entry.categoryId === browse.value);
  $('#available').textContent = 'Essentials covers ' + count(matches.filter(entry => entry.essential).length)
    + '. Comprehensive covers all ' + matches.length + ' suggestions for this profile.';
  $('#matches').textContent = visible.length
    ? count(visible.length) + (query ? ' across all categories.' : ' in this category.')
    : 'No matches. Try a different word or add your own entry.';
  const list = clear($('#suggestions'));
  for (const source of visible) {
    const box = h('input', { type: 'checkbox', value: source.id, autocomplete: 'off',
      checked: rows().some(row => row.sourceId === source.id) });
    box.addEventListener('change', async () => {
      const selected = rows().find(row => row.sourceId === source.id);
      if (selected) {
        if (!await remove(selected)) box.checked = true;
      } else if (!addSuggestions([source])) box.checked = false;
    });
    list.append(h('li', {}, h('label', { class: 'check' }, box,
      h('span', {}, source.title, h('span', { class: 'tile__note', text:
        kinds[source.kind] + ' · ' + priorities[source.priority] + (source.essential ? ' · Essential' : '') })))));
  }
}

for (const select of $$('#f-furnishing, #f-household')) select.addEventListener('change', () => {
  updateEssentialsHint();
  showSuggestions();
});
search.addEventListener('input', showSuggestions);
search.addEventListener('keydown', event => { if (event.key === 'Enter') event.preventDefault(); });
browse.addEventListener('change', () => { search.value = ''; showSuggestions(); });
$('#review').addEventListener('click', () => focusElement($('#f-count')));
for (const button of $$('#quick-essentials, #essentials')) {
  button.addEventListener('click', () => addSuggestions(essentials()));
}
$('#comprehensive').addEventListener('click', () => addSuggestions(suggestions()));
$('#clear').addEventListener('click', async () => {
  if (await confirmAction({
    title: 'Clear the list?', body: 'This removes all selected entries, notes and statuses.', confirmLabel: 'Clear list'
  })) {
    commit(null);
    focusElement($('#add'));
  }
});

// Use one editor for custom and catalogue entries. The shared error summary
// moves inside the modal so its links stay reachable while the page is inert.
const fields = ['title', 'category', 'note', 'priority', 'kind'];
function edit(id) {
  clearErrors(form);
  editing = rows().find(row => row.id === id);
  const item = editing || { title: '', category: 'Other', kind: 'item', priority: 'first_night', note: '' };
  $('#editor-title').textContent = editing ? 'Edit entry' : 'Add an entry';
  for (const field of fields) $('#f-' + field).value = item[field];
  const names = new Set([...categories.map(c => c.label), ...rows().map(row => row.category), 'Other']);
  clear($('#categories')).append(...Array.from(names, value => h('option', { value })));
  $('#remove').hidden = !editing;
  editor.prepend(summary);
  editor.showModal();
  focusElement($('#f-title'));
}

function closeEditor() {
  clearErrors(form);
  $('.notice', form).after(summary);
  editor.close();
  for (const field of fields) $('#f-' + field).value = '';
  clear($('#categories'));
  if (!dirty && !controller.model) disarm();
  const opener = editing ? $('#edit-' + editing.id) : $('#add');
  editing = null;
  if (opener?.closest('details')) opener.closest('details').open = true;
  focusElement(opener || $('#f-count'));
}

async function save() {
  const row = { ...(editing || newEntry()) };
  for (const field of fields) row[field] = $('#f-' + field).value;
  if (!Object.hasOwn(kinds, row.kind) || !Object.hasOwn(priorities, row.priority)) {
    showErrors(form, [{ path: !row.kind ? 'kind' : 'priority', message: 'Choose a type and priority.' }]);
    return;
  }
  const incompatible = !choices[row.kind].includes(row.status);
  if (incompatible) row.status = 'unreviewed';
  const proposed = editing ? rows().map(item => item.id === row.id ? row : item) : [...rows(), row];
  const result = snapshot(proposed, groupBy(), draft);
  if (!result.ok) return showErrors(form, issues(result, true));
  if (incompatible && !await confirmAction({
    title: 'Change the entry type?',
    body: '“' + statuses[editing.status] + '” doesn’t apply to this type. The status will return to Not reviewed.',
    confirmLabel: 'Change type'
  })) return;
  const saved = result.model.items.find(item => item.id === row.id);
  if (!editing || fields.some(field => editing[field] !== saved[field])) commit(result.model);
  closeEditor();
}

$('#add').addEventListener('click', () => edit(null));
$('#cancel').addEventListener('click', closeEditor);
$('#save').addEventListener('click', save);
$('#remove').addEventListener('click', async () => { if (await remove(editing)) closeEditor(); });
editor.addEventListener('input', arm);
editor.addEventListener('cancel', event => { event.preventDefault(); closeEditor(); });
editor.addEventListener('keydown', event => {
  if (event.key === 'Enter' && event.target.matches('input') && !event.isComposing) {
    event.preventDefault();
    save();
  }
});

function progress(model) {
  const { item, setup, unreviewed } = model.counts;
  return item + (item === 1 ? ' item' : ' items') + ' and ' + setup + (setup === 1 ? ' setup task' : ' setup tasks')
    + ' grouped by ' + model.groupBy + '. ' + unreviewed + ' left to review.';
}

function updateStatus(id, status) {
  draft = mark(draft, id, status);
  controller.refresh(draft);
  announce(progress(draft));
}

function drawGroups(model) {
  const list = clear($('#checklist'));
  list.dataset.group = model.groupBy;
  for (const group of model.groups) {
    const entries = h('ul', { class: 'rows', role: 'list' });
    for (const item of group.items) {
      const id = 'status-' + item.id;
      const select = h('select', {
        class: 'select', id, autocomplete: 'off', dataset: { source: item.sourceId || '', id: item.id },
        onChange: () => updateStatus(item.id, select.value)
      }, choices[item.kind].map(value => h('option', { value, text: statuses[value] })));
      entries.append(h('li', { class: 'row-card' },
        h('div', {}, h('strong', {}, label(item.title)),
          h('span', { class: 'tile__note' }, label(detail(item, model.groupBy))),
          item.note && h('span', { class: 'hint' }, label(item.note))),
        h('div', { class: 'field' }, h('label', { for: id, class: 'field__label' },
          h('span', { 'aria-hidden': 'true', dataset: { marker: '' } }),
          'Status', h('span', { class: 'sr-only', text: ' for ' + item.title })), select)));
    }
    list.append(h('section', { class: 'field' }, h('h3', {}, label(group.label)), entries));
  }
}

function render(model) {
  clearOutput();
  const totals = clear($('#totals'));
  for (const key of ['buy', 'arrange', 'owned', 'arranged', 'unreviewed']) {
    totals.append(h('li', {}, h('span', { class: 'tile__label', text: statuses[key] }),
      h('strong', { class: 'tile__value', id: 'total-' + key, text: model.counts[key] })));
  }
  totals.append(h('li', {}, h('span', { class: 'tile__label', text: 'Total entries' }),
    h('strong', { class: 'tile__value', text: model.items.length })));
  $('#result-status').textContent = progress(model);
  resetButton.disabled = false;
  if ($('#checklist').dataset.group !== model.groupBy) drawGroups(model);
  const byId = new Map(model.items.map(item => [item.id, item.status]));
  for (const select of $$('#checklist select')) {
    select.value = byId.get(select.dataset.id);
    const done = select.value === 'owned' || select.value === 'arranged';
    const todo = select.value === 'buy' || select.value === 'arrange';
    const row = select.closest('li');
    row.classList.toggle('tile', done);
    row.classList.toggle('tile--person', todo);
    row.classList.toggle('mc-3', todo);
    $('[data-marker]', row).textContent = done ? '✓ ' : todo ? '→ ' : '○ ';
  }
  $('#result-warnings').hidden = !model.warnings.length;
  clear($('[data-warning-list]')).append(...model.warnings.map(text => h('li', { text })));
}

for (const input of $$('input[name=groupBy]')) input.addEventListener('change', () => {
  if (!draft) return;
  const result = snapshot(rows(), groupBy(), draft);
  if (!result.ok) return showErrors(form, issues(result));
  draft = result.model;
  reflect();
  controller.refresh(draft);
  if (controller.state === 'result') announce(progress(draft));
});

resetButton.addEventListener('click', async () => {
  if (draft.counts.unreviewed === rows().length) return;
  if (await confirmAction({
    title: 'Reset all statuses?', body: 'Keep your entries and notes and return every status to Not reviewed.',
    confirmLabel: 'Reset statuses'
  })) updateStatus(null, 'unreviewed');
});

function calculate() {
  if (!draft) return { ok: false, issues: [emptyIssue] };
  delete $('#checklist').dataset.group;
  return { ok: true, model: draft, status: progress(draft), announcement: 'Checklist ready. ' + progress(draft) };
}

function reset() {
  const result = snapshot(starters.map(newEntry), groupBy());
  if (!result.ok) return false;
  draft = result.model;
  dirty = false;
  clearOutput();
  for (const id of ['#checklist', '#selection', '#totals']) clear($(id));
  $('#extras').open = false;
  for (const input of $$('#result-export input')) input.checked = input.defaultChecked;
  showSuggestions();
  reflect();
  return true;
}

function start() {
  if (!ready || !editor.showModal) return;
  for (const [id, values] of [['furnishing', furnishingProfiles], ['household', householdProfiles]]) {
    const field = $('#f-' + id);
    field.add(new Option('Unspecified', ''));
    for (const value of values) field.add(new Option(value[0].toUpperCase() + value.slice(1), value));
  }
  for (const category of categories) browse.add(new Option(category.label, category.id));
  for (const [key, text] of Object.entries(kinds)) $('#f-kind').add(new Option(text, key));
  for (const [key, text] of Object.entries(priorities)) $('#f-priority').add(new Option(text, key));
  if (!reset()) return;
  const printer = createPrint({
    build: buildPrint,
    getState: () => ({ state: editor.open ? 'stale' : controller.state, model: controller.model })
  });
  controller = createController({
    calculate, render, reset, hasWork: () => dirty,
    exports: {
      print: () => printer.print(),
      csv: model => exportChecklist(model, $('[data-action=csv]').dataset.filename)
    }
  });
  $('#load-notice').hidden = true;
}
start();
