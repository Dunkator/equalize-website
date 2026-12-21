import '/js/ui/site.js';
import { $, $$, h, clear, focusElement } from '/js/ui/dom.js';
import { createController } from '/js/ui/controller.js';
import { createIdentity } from '/js/ui/identity.js';
import { confirmAction } from '/js/ui/confirm.js';
import { showErrors, clearErrors } from '/js/ui/errors.js';
import { announce } from '/js/ui/announce.js';
import { arm, disarm } from '/js/ui/unsaved-guard.js';
import { hideFallback } from '/js/ui/copy.js';
import { createPrint, applyMode } from '/js/ui/print.js';
import { CORE_VERSIONS } from '/js/adapters/run-core.js';
import { shoppingCatalogue as catalogue, VERSION } from '/js/core/batch2/shopping.mjs';
import { clean, key, invalid, issue, prepare, tick, count } from './model.js';
import { errors } from './messages.js';
import { exportShopping } from './csv.js';
import { buildPrint } from './print-model.js';

const identity = createIdentity();
const form = $('#workspace');
const editor = $('#editor');
const summary = $('#error-summary');
const title = $('#f-title');
const quantity = $('#f-quantity');
const category = $('#f-category');
const group = $('#f-group');
const name = $('#f-name');
const search = $('#f-search');
const sources = new Map(catalogue.items.map(item => [item.id, item]));
const initialCategories = () => catalogue.categories.map((c, i) => ({ ...c, hue: i % 8 + 1 }));
let categories = initialCategories();
let draft = null;
let editing = null;
let controller;
let offset = 0;
const items = () => draft?.items ?? [];
const pending = () => title.value || quantity.value;
const hasWork = () => Boolean(draft || pending() || categories.length !== catalogue.categories.length ||
  categories.some(c => catalogue.categories.find(initial => initial.id === c.id)?.label !== c.label));
const categoryFor = id => categories.find(c => c.id === id);
const other = 'other';
const fail = outcome => showErrors(form, outcome.issues);

// Break opportunities for narrow cards without changing text or export data.
function label(text) {
  const node = h('span');
  for (const word of text.split(/(\s+)/u)) {
    const letters = [...word];
    while (letters.length) {
      node.append(letters.splice(0, 8).join(''));
      if (letters.length) node.append(h('wbr'));
    }
  }
  return node;
}

function clearOutput() {
  hideFallback();
  $('#export-status').textContent = '';
  clear($('[data-print-root]'));
}

function invalidate() {
  clearOutput();
  controller.invalidate();
  for (const input of $$('#shopping input, #untick')) input.disabled = true;
  if (!hasWork() && !controller.model) disarm();
}

function changed(model, nextCategories = categories) {
  clearErrors(form);
  draft = model;
  categories = nextCategories;
  invalidate();
  review();
  announce(count(items().length) + ' on your list.' + (controller.state === 'stale' ? ' Build again to update it.' : ''));
}

function candidate() {
  return prepare([...items(), {
    ...identity.next('task'), title: title.value, quantity: clean(quantity.value), categoryId: category.value
  }], categories);
}

function acceptItem(result) {
  title.value = quantity.value = '';
  changed(result.model);
}

function addItem() {
  const result = candidate();
  if (!result.ok) return fail(result);
  acceptItem(result);
  title.focus();
}

// The catalogue is fixed. A removed heading routes future suggestions to
// Other. The original source ID still follows an edited or moved item.
const destination = source => categoryFor(source.categoryId)?.id ?? other;
const selected = (rows, source) => rows.some(item => item.sourceId === source.id ||
  (item.categoryId === destination(source) && key(item.title) === key(source.label)));

function addSources(ids) {
  const rows = [...items()];
  for (const id of ids) {
    const source = sources.get(id);
    if (selected(rows, source)) continue;
    rows.push({ ...identity.next('task'), sourceId: id, title: source.label, categoryId: destination(source), quantity: '' });
  }
  if (rows.length === items().length) {
    clearErrors(form);
    announce('Already on your list. Your edits and ticks are unchanged.');
    return;
  }
  const result = prepare(rows, categories);
  if (!result.ok) return fail(result);
  changed(result.model);
}

function suggestion(source, compact) {
  const button = h('button', {
    type: 'button', class: 'btn btn-secondary btn-sm', dataset: { source: source.id },
    onClick: () => addSources([source.id])
  });
  if (compact) $('#quick').append(button);
  else $('#suggestions').append(h('li', {}, button));
}

function markSuggestions() {
  for (const button of $$('[data-source]', form)) {
    const source = sources.get(button.dataset.source);
    const onList = selected(items(), source);
    const groupName = categoryFor(destination(source)).label;
    const quick = button.parentNode.id === 'quick';
    const caption = onList ? 'Added · ' + source.label : (quick ? '+ ' : 'Add ') + source.label;
    const context = quick ? h('span', { class: 'sr-only', text: ' in ' + groupName }) : label(' · ' + groupName);
    button.replaceChildren(h('span', {}, caption, context));
    button.setAttribute('aria-disabled', String(onList));
  }
}

const perPage = 8;
function browse() {
  const query = key(search.value);
  const matches = catalogue.items.filter(item =>
    [item.label, ...(item.aliases ?? [])].some(term => key(term).includes(query)));
  const last = Math.min(offset + perPage, matches.length);
  $('#matches').textContent = matches.length ? `${offset + 1}–${last} of ${matches.length} suggestions` :
    'No matches. Try another word or type your own item above.';
  $('#previous').disabled = offset === 0;
  $('#next').disabled = last === matches.length;
  clear($('#suggestions'));
  for (const entry of matches.slice(offset, last)) suggestion(entry, false);
  markSuggestions();
}

function review() {
  markSuggestions();
  $('#count').textContent = count(items().length);
  $('#tip').textContent = draft ? 'Open a category to edit or remove items. Build your list to tick off purchases.' :
    'Add up to 200 items. Your categories will appear here.';
  const open = new Set($$('#selection details[open]').map(node => node.dataset.id));
  const selection = clear($('#selection'));
  for (const section of draft?.groups ?? []) {
    const list = h('ul', { role: 'list', class: 'checks' });
    for (const item of section.items) {
      const edit = h('button', {
        id: 'edit-' + item.id, type: 'button', class: 'btn btn-link',
        // Ticking updates the model without rebuilding these buttons.
        onClick: () => openEditor(items().find(current => current.id === item.id))
      }, h('span', {}, h('span', { class: 'sr-only', text: 'Edit ' }),
        label(item.title + (item.quantity ? ' · ' + item.quantity : '')),
        h('span', { class: 'sr-only', text: ' in ' + section.label })));
      list.append(h('li', {}, edit));
    }
    selection.append(h('details', { open: open.has(section.id), dataset: { id: section.id } },
      h('summary', {}, label(section.label), h('span', { class: 'more__hint', text: ' (' + section.items.length + ')' })),
      h('div', {}, list)));
  }
}

// The linked hint repeats the full group name when the native select
// may not have room for it, including custom names up to 60 characters.
function describe(select) {
  const chosen = categoryFor(select.value);
  const hint = $('#' + select.id + '-hint');
  hint.replaceChildren(chosen ? label('Selected group · ' + chosen.label) : 'Add a heading or choose one to rename or remove.');
}

function options(select, value) {
  clear(select);
  if (select === group) select.add(new Option('New category', ''));
  for (const c of categories) {
    if (select === group && c.id === other) continue;
    select.add(new Option(c.label, c.id));
  }
  select.value = value;
  describe(select);
}

function chooseGroup() {
  clearErrors(form);
  describe(group);
  name.value = categoryFor(group.value)?.label ?? '';
  $('#remove').hidden = !group.value;
  $('#save').textContent = group.value ? 'Save category' : 'Add category';
  const size = items().filter(row => row.categoryId === group.value).length;
  $('#usage').textContent = group.value ?
    count(size) + ' here. If you remove this category, its items and future suggestions go to Other.' :
    'Other is permanent. All headings appear on blank templates.';
}

function openEditor(item) {
  clearErrors(form);
  editing = item;
  $('#editor-title').textContent = item ? 'Edit item' : 'Manage categories';
  $('#edit-fields').hidden = !item;
  $('#category-fields').hidden = Boolean(item);
  $('#remove').textContent = item ? 'Remove item' : 'Remove category';
  if (item) {
    $('#remove').hidden = false;
    $('#save').textContent = 'Save item';
    $('#f-edit-title').value = item.title;
    $('#f-edit-quantity').value = item.quantity;
    options($('#f-edit-category'), item.categoryId);
  } else {
    options(group, '');
    chooseGroup();
  }
  editor.prepend(summary);
  editor.showModal();
  (item ? $('#f-edit-title') : group).focus();
}

function closeEditor() {
  clearErrors(form);
  $('.notice', form).after(summary);
  editor.close();
  for (const input of $$('input', editor)) input.value = '';
  const button = editing ? $('#edit-' + editing.id) : $('#manage');
  const panel = button?.closest('details');
  if (panel) panel.open = true;
  focusElement(button || $('#count'), { preventScroll: Boolean(button && !panel) });
  editing = null;
  if (!hasWork() && !controller.model) disarm();
}

function saveItem() {
  const next = {
    ...editing, title: clean($('#f-edit-title').value), quantity: clean($('#f-edit-quantity').value),
    categoryId: $('#f-edit-category').value
  };
  if (['title', 'quantity', 'categoryId'].some(field => editing[field] !== next[field])) {
    const result = prepare(items().map(row => row.id === editing.id ? next : row), categories, 'edit-');
    if (!result.ok) return fail(result);
    changed(result.model);
  }
  closeEditor();
}

function changeGroups(next, rows, chosen) {
  const result = rows.length ? prepare(rows, next) : { ok: true, model: null };
  if (!result.ok) return fail({ issues: result.issues.map(error => ({ ...error, path: 'group' })) });
  changed(result.model, next);
  options(category, chosen);
  closeEditor();
}

function saveGroup() {
  const text = clean(name.value);
  const id = group.value;
  if (!text || invalid(text, 60)) return fail(issue('name', errors.name));
  if (categories.some(c => c.id !== id && key(c.label) === key(text))) return fail(issue('name', errors.duplicate));
  if (id) {
    if (text === categoryFor(id).label) return closeEditor();
    changeGroups(categories.map(c => c.id === id ? { ...c, label: text } : c), items(), category.value);
  } else {
    if (categories.length >= 20) return fail(issue('name', errors.categories));
    const added = { ...identity.next('room'), label: text, hue: categories.length % 8 + 1 };
    changeGroups([...categories, added], items(), added.id);
  }
}

async function remove() {
  // WebKit does not focus buttons on a pointer click. Set the opener
  // explicitly so cancelling the nested confirmation restores it.
  $('#remove').focus();
  if (editing) {
    if (!await confirmAction({ title: 'Remove this item?', body: 'This removes the item, its quantity and any tick.', confirmLabel: 'Remove' })) return;
    const rows = items().filter(item => item.id !== editing.id);
    const result = rows.length ? prepare(rows, categories) : { ok: true, model: null };
    if (!result.ok) return fail(result);
    changed(result.model);
    closeEditor();
    return;
  }

  const id = group.value;
  if (!id || id === other) return;
  const moving = items().filter(row => row.categoryId === id);
  const collision = moving.find(item => items().some(row => row.categoryId === other && key(row.title) === key(item.title)));
  if (collision) return fail(issue('group', errors.collision(collision.title)));
  if (!await confirmAction({
    title: 'Remove this category?',
    body: (moving.length ? 'Move ' + count(moving.length) + ' to Other, keeping quantities and ticks. ' : '') +
      'Future suggestions from this category will go to Other.',
    confirmLabel: moving.length ? 'Move to Other and remove' : 'Remove'
  })) return;
  changeGroups(categories.filter(c => c.id !== id),
    items().map(row => row.categoryId === id ? { ...row, categoryId: other } : row),
    category.value === id ? other : category.value);
}

const progress = model => model.counts.completed + ' of ' + model.counts.total;
function updateTick(id, value) {
  const result = tick(controller.model, id, value, categories);
  if (!result.ok) {
    invalidate();
    return fail(result);
  }
  draft = result.model;
  controller.refresh(draft);
  announce(progress(draft) + ' in the basket.');
}

// Keep whole categories in reading order. Pick the break nearest half the
// estimated height, allowing a row for each heading and half for a quantity.
function columnBreak(groups) {
  const heights = groups.map(group => 1 + group.items.reduce((n, item) => n + (item.quantity ? 1.5 : 1), 0));
  const half = heights.reduce((a, b) => a + b, 0) / 2;
  let left = 0;
  for (let i = 0; i < heights.length; i++) {
    if (i && left + heights[i] / 2 >= half) return i;
    left += heights[i];
  }
  return groups.length;
}

function draw(model) {
  const list = clear($('#shopping'));
  list.classList.toggle('fgrid--one', model.groups.length === 1);
  // Direct .field children of .fgrid share subgrid heights. Each column
  // instead stacks sections naturally, with one checkbox per list item.
  const split = columnBreak(model.groups);
  let column;
  for (const [index, section] of model.groups.entries()) {
    if (!index || index === split) {
      column = h('div', { class: 'rows' });
      list.append(column);
    }
    const rows = h('ul', { role: 'list', class: 'checks' });
    for (const item of section.items) {
      const box = h('input', {
        type: 'checkbox', value: item.id, autocomplete: 'off', onChange: () => updateTick(item.id, box.checked)
      });
      const text = h('span', {}, label(item.title),
        item.quantity && h('strong', { class: 'tile__note' }, label(item.quantity)),
        h('span', { class: 'sr-only', text: ' in ' + section.label }));
      rows.append(h('li', {}, h('label', { class: 'check' }, box, text)));
    }
    column.append(h('section', {}, h('h3', {}, label(section.label)), rows));
  }
}

function render(model) {
  clearOutput();
  $('#progress').textContent = progress(model);
  $('#left').textContent = model.counts.total - model.counts.completed;
  $('#untick').disabled = !model.counts.completed;
  const done = new Set(model.items.filter(item => item.completed).map(item => item.id));
  for (const input of $$('#shopping input')) input.checked = done.has(input.value);
}

function calculate() {
  // Include the last typed row when Build is pressed directly. A quantity
  // without a title still blocks generation and leaves all entries intact.
  if (pending()) {
    const result = candidate();
    if (!result.ok) return result;
    acceptItem(result);
  }
  if (!draft) return issue('title', errors.empty);
  draw(draft);
  return {
    ok: true, model: draft, status: 'Tick each item as you put it in your basket.',
    announcement: 'Shopping list ready. ' + progress(draft) + ' in the basket.'
  };
}

function reset() {
  draft = null;
  categories = initialCategories();
  offset = 0;
  options(category, other);
  clearOutput();
  clear($('#shopping'));
  clear(group);
  clear($('#f-edit-category'));
  for (const node of $$('#editor .hint[id$="category-hint"], #f-group-hint, #usage, #progress, #left')) clear(node);
  for (const input of $$('#result-export input')) input.checked = input.defaultChecked;
  for (const node of $$('details', form)) node.open = false;
  applyMode('colour');
  browse();
  review();
}

function start() {
  if (VERSION !== CORE_VERSIONS.batch2 || !editor.showModal) return;
  $('#browse-title').textContent = 'Search ' + count(catalogue.items.length);
  for (const id of catalogue.quickAddIds) suggestion(sources.get(id), true);
  for (const starter of catalogue.starters) {
    $('#starters').append(h('button', {
      type: 'button', id: starter.id, class: 'btn btn-outline btn-sm',
      text: 'Add ' + starter.label, onClick: () => addSources(starter.itemIds)
    }));
  }
  search.addEventListener('input', () => { offset = 0; browse(); });
  search.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
  for (const direction of [-1, 1]) {
    $(direction === 1 ? '#next' : '#previous').addEventListener('click', () => {
      offset += direction * perPage;
      browse();
      $('#suggestions button').focus();
    });
  }
  for (const field of [title, quantity]) {
    field.addEventListener('input', invalidate);
    field.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); addItem(); }
    });
  }
  category.addEventListener('change', () => { describe(category); invalidate(); });
  $('#add-item').addEventListener('click', addItem);
  $('#manage').addEventListener('click', () => openEditor(null));
  $('#f-edit-category').addEventListener('change', e => describe(e.target));
  group.addEventListener('change', chooseGroup);
  $('#cancel').addEventListener('click', closeEditor);
  $('#remove').addEventListener('click', remove);
  const save = () => editing ? saveItem() : saveGroup();
  $('#save').addEventListener('click', save);
  editor.addEventListener('cancel', e => { e.preventDefault(); closeEditor(); });
  editor.addEventListener('input', arm);
  editor.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('input') && !e.isComposing) { e.preventDefault(); save(); }
  });
  $('#untick').addEventListener('click', async () => {
    if (await confirmAction({ title: 'Clear all ticks?', body: 'Your items and quantities will stay on the list.', confirmLabel: 'Clear ticks' })) {
      updateTick();
      focusElement($('#result-title'));
    }
  });

  // Keep the shared print preference in sync in both places, including
  // the footer logo that the framework draws via page-margin rules.
  $('#blank-ink').addEventListener('change', event => {
    const mode = event.target.checked ? 'ink' : 'colour';
    $('input[name="print-mode"][value="' + mode + '"]').checked = true;
    applyMode(mode);
  });
  for (const radio of $$('input[name="print-mode"]')) {
    radio.addEventListener('change', () => { $('#blank-ink').checked = radio.value === 'ink'; });
  }
  // The blank request receives only heading data.
  // A normal browser shortcut still gets the framework's stale guard.
  let blank = false;
  const printer = createPrint({
    blankTemplate: true,
    getState: () => blank ? { state: 'empty', model: null } :
      { state: editor.open ? 'stale' : controller.state, model: controller.model },
    build: (model, choices) => buildPrint(model, choices, categories)
  });
  $('#blank').addEventListener('click', () => {
    blank = true;
    printer.print();
  });
  // Some print dialogues return before the browser fires beforeprint.
  // Keep the blank request private for the whole print cycle.
  window.addEventListener('afterprint', () => { blank = false; });
  reset();
  controller = createController({
    calculate, render, reset, hasWork,
    exports: {
      print: () => { blank = false; printer.print(); },
      csv: model => exportShopping(model, $('[data-action="csv"]').dataset.filename)
    }
  });
  $('#load-notice').hidden = true;
}

start();
