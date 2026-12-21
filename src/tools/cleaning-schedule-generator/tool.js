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
import { today } from '/js/ui/today.js';
import { renderCalendar, revealCalendar } from '/js/ui/calendar.js';
import {
  createCleaningTemplate, generateCleaningSchedule, getCatalogue, groupTasks, validateTasks
} from '../../js/core/household/index.mjs';
import { core, toModel } from './model.js';
import { issues } from './messages.js';
import { weekdays, months, frequency, estimate, count, pattern, total, rule, retained, missing } from './text.js';
import { exportSchedule } from './csv.js';
import { buildPrint } from './print-model.js';

const identity = createIdentity();
const form = $('#workspace');
const editor = $('#editor');
const summary = $('#error-summary');
const field = key => $('#f-' + key);
const number = key => {
  const text = field(key).value.trim();
  return !text ? null : /^\d+$/.test(text) ? Number(text) : NaN;
};
const days = name => $$('input[name="' + name + '"]:checked').map(input => Number(input.value));
const month = () => field('year').value + '-' + field('month').value;
const pets = core(getCatalogue).value.filter(t => t.category === 'Pets');
let rooms, tasks, changed, initialMonth, controller, editing;
const hasWork = () => changed || month() !== initialMonth || days('preferred').length !== 7 || field('guide').value !== '30';

// The scheduler sorts by stable ID. Fixed-width sequence numbers preserve
// creation order beyond task 9, including after removal or Start over.
function taskIdentity() {
  const { creationIndex } = identity.next('task');
  return { id: 'task-' + String(creationIndex).padStart(6, '0'), creationIndex };
}

function starter(roomId, roomType) {
  if (!roomType) return [];
  const result = core(createCleaningTemplate, { roomId, roomType });
  return result.value.map(t => ({ ...t, ...taskIdentity() }));
}

function clearOutput() {
  hideFallback();
  $('#export-status').textContent = '';
  clear($('[data-print-root]'));
}

function update(nextRooms, nextTasks) {
  clearErrors(form);
  rooms = nextRooms;
  tasks = nextTasks;
  changed = true;
  clearOutput();
  controller.invalidate();
  drawDraft();
  announce($('#count').textContent + (controller.state === 'stale' ? '. Generate again to update the schedule.' : ''));
}

// Give long unbroken names wrap points without altering labels or files.
function label(text) {
  const node = h('span');
  for (const part of text.split(/(\s+)/u)) {
    if (part.length <= 7) node.append(part);
    else for (const chunk of part.match(/.{1,6}/gu)) node.append(chunk, h('wbr'));
  }
  return node;
}

function drawDraft() {
  $('#count').textContent = count(rooms.length, 'room') + ' · ' + count(tasks.length, 'task');
  $('#clear-tasks').disabled = !tasks.length;
  const open = new Set($$('#rooms details[open]').map(d => d.id));
  const container = clear($('#rooms'));
  const groups = core(groupTasks, { tasks, rooms, groupBy: 'room' }).value;
  const lookup = new Map(tasks.map(t => [t.id, t]));
  for (const room of rooms) {
    const items = groups.find(group => group.key === room.id)?.items || [];
    const list = h('ul', { class: 'checks', role: 'list' });
    for (const { id } of items) {
      const task = lookup.get(id);
      const edit = h('button', {
        type: 'button', class: 'btn btn-link', id: 'edit-' + id,
        'aria-label': 'Edit ' + task.title + ' in ' + room.name,
        onClick: () => openEditor('task', task)
      }, label(task.title));
      list.append(h('li', {}, edit, h('span', { class: 'tile__note',
        text: pattern(task.recurrence) + ' · ' + estimate(task.estimatedMinutes) })));
    }
    const id = 'panel-' + room.id;
    const actions = h('div', { class: 'dialog__actions' },
      h('button', { type: 'button', class: 'btn btn-secondary btn-sm', id: 'add-' + room.id,
        'aria-label': 'Add a task in ' + room.name, text: 'Add a task', onClick: () => openEditor('task', null, room) }),
      h('button', { type: 'button', class: 'btn btn-link', id: 'edit-' + room.id,
        'aria-label': 'Edit room ' + room.name, text: 'Edit room', onClick: () => openEditor('room', room) }));
    container.append(h('details', { id, open: open.has(id) },
      h('summary', {}, label(room.name), h('span', { class: 'more__hint', text: ' · ' + count(items.length, 'task') })),
      h('div', {}, list, actions)));
  }
}

function showFrequency() {
  const f = field('frequency').value;
  $('#weekly').hidden = f !== 'weekly';
  field('chosen').hidden = !$('#specific').checked;
  field('day').closest('.field').hidden = f !== 'monthly';
}

function openEditor(kind, item, room) {
  clearErrors(form);
  editing = { item, kind, source: document.activeElement };
  const roomEdit = kind === 'room';
  $('#editor-title').textContent = (item ? 'Edit ' : 'Add a ') + kind;
  $('#room-fields').hidden = !roomEdit;
  $('#task-fields').hidden = roomEdit;
  $('#remove').hidden = !item || (roomEdit && rooms.length === 1);
  $('#remove').textContent = 'Remove ' + kind;
  field('template').closest('.field').hidden = Boolean(item);
  field('template').value = '';
  field('name').value = item?.name || '';
  field('title').value = item?.title || '';
  clear(field('room')).append(...rooms.map(r => new Option(r.name, r.id)));
  field('room').value = item?.roomId || room?.id || rooms[0].id;
  field('minutes').value = item?.estimatedMinutes ?? '';
  const r = item?.recurrence;
  field('frequency').value = r?.frequency || 'weekly';
  field('day').value = r?.day || 1;
  $('#specific').checked = Boolean(r?.weekdays);
  for (const box of $$('input[name=chosen]')) box.checked = r?.weekdays?.includes(Number(box.value)) || false;
  const preferred = days('preferred').map(i => weekdays[i].short);
  $('#auto').textContent = preferred.length
    ? 'Automatic takes turns using ' + preferred.join(', ') + '.'
    : 'Choose preferred days in step 3 before generating the schedule.';
  showFrequency();
  editor.prepend(summary);
  editor.showModal();
  field(roomEdit ? 'name' : 'title').focus();
}

function closeEditor(target = editing.source) {
  clearErrors(form);
  $('.notice', form).after(summary);
  editor.close();
  editing = null;
  for (const input of $$('input[type=text]', editor)) input.value = '';
  clear(field('room'));
  if (!hasWork() && !controller.model) disarm();
  if (target?.closest('details')) target.closest('details').open = true;
  focusElement(target?.isConnected && target !== document.body ? target : field('add'));
}

function save() {
  const { kind, item } = editing;
  const roomEdit = kind === 'room';
  let nextRooms = rooms, nextTasks;
  let target;
  if (roomEdit) {
    const room = { ...(item || identity.next('room')), name: field('name').value.normalize('NFC').trim() };
    nextRooms = item ? rooms.map(r => r.id === room.id ? room : r) : [...rooms, room];
    nextTasks = [...tasks, ...starter(room.id, field('template').value)];
    target = '#panel-' + room.id + ' summary';
  } else {
    const recurrence = { frequency: field('frequency').value };
    if (recurrence.frequency === 'monthly') recurrence.day = number('day') ?? NaN;
    if (recurrence.frequency === 'weekly' && $('#specific').checked) recurrence.weekdays = days('chosen');
    const task = { ...(item || taskIdentity()), category: item?.category || 'Cleaning',
      title: field('title').value, estimatedMinutes: number('minutes'), roomId: field('room').value, recurrence };
    // Validate only the edited recurrence here. A separate conflict in a
    // different task must never trap the visitor inside this dialog.
    const result = core(generateCleaningSchedule, { month: month(), rooms, tasks: [task],
      preferredWeekdays: days('preferred').length ? days('preferred') : undefined });
    if (!result.ok) return showErrors(form, issues(result));
    task.title = result.value.occurrences[0].title;
    nextTasks = item ? tasks.map(t => t.id === task.id ? task : t) : [...tasks, task];
    target = '#edit-' + task.id;
  }
  if (nextTasks.length > 100) return showErrors(form, [{
    path: roomEdit ? 'template' : 'title', message: 'Use up to 100 tasks. Remove some tasks before adding more.'
  }]);
  const check = core(validateTasks, { rooms: nextRooms, tasks: nextTasks });
  if (!check.ok) return showErrors(form, issues(check, { roomEdit }));
  update(nextRooms, nextTasks);
  closeEditor($(target));
}

async function remove() {
  const { kind, item } = editing;
  const room = kind === 'room';
  const affected = tasks.filter(t => room ? t.roomId === item.id : t.id === item.id);
  const ok = await confirmAction({
    title: 'Remove ' + kind + '?',
    body: room ? 'This removes “' + item.name + '” and its ' + count(affected.length, 'task') +
      '. To keep any of them, cancel and move them to another room first.' : 'This removes “' + item.title + '” from every date.',
    confirmLabel: 'Remove'
  });
  if (!ok) return;
  update(room ? rooms.filter(r => r.id !== item.id) : rooms, tasks.filter(t => !affected.includes(t)));
  closeEditor(room ? $('#add-room') : $('#add-' + item.roomId));
}

function calculate() {
  const guide = number('guide');
  const result = core(generateCleaningSchedule, {
    month: month(), rooms, tasks, preferredWeekdays: days('preferred'), dailyLimitMinutes: guide
  });
  if (!result.ok) return { ok: false, issues: issues(result, { rooms, tasks }) };
  const model = toModel(result, guide);
  return { ok: true, model, status: model.label + ' · ' + count(tasks.length, 'routine'),
    announcement: 'Schedule ready for ' + model.label + '. ' + count(model.jobs.length, 'job') + '.' };
}

function render(model) {
  clearOutput();
  const tiles = clear($('#result-tiles'));
  function tile(title, value, note) {
    tiles.append(h('li', { class: 'tile' }, h('span', { class: 'tile__label', text: title }),
      h('strong', { class: 'tile__value', text: value }), h('span', { class: 'tile__note', text: note })));
  }
  tile('Jobs this month', model.jobs.length, count(model.rooms.length, 'room'));
  tile('Estimated time', total(model.time), model.time.isComplete ? 'For the whole month' : missing(model.time.missingDurationCount));
  if (model.guide) tile('Over your ' + model.guide + '-minute guide', count(model.over.length, 'day'), retained);
  const changes = clear($('#changes'));
  if (model.changes.length) changes.append(h('h3', { text: 'Monthly date changes' }),
    h('ul', {}, model.changes.map(text => h('li', {}, label(text)))));
  const daily = model.daily.occurrenceCount;
  if (daily) changes.append(h('p', { class: 'hint', text: rule +
    ' The calendar groups them together. The agenda lists each job and its room.' }));
  $('#schedule-title').textContent = 'Daily agenda for ' + model.label;
  const agenda = clear($('#result-agenda'));
  const current = today();
  for (const day of model.days) {
    const warning = day.warning;
    const time = day.time ? total(day.time) : 'No jobs';
    const note = warning ? warning.overByMinutes + ' min over guide' : '';
    const row = h('li', { dataset: { date: day.date } },
      h('strong', { class: 'agenda__date', text: day.label + (day.date === current ? ' (today)' : '') }),
      h('strong', { text: time + (warning ? ' · ' + note : '') }));
    for (const job of day.jobs) row.append(h('p', { dataset: { job: job.taskId } },
      label(job.title + ' · ' + job.room + ' · ' + frequency[job.frequency] + ' · ' + estimate(job.estimatedMinutes))));
    agenda.append(row);
    // Keep the repeated daily set in one line. All individual visits remain
    // in the agenda and the unmodified jobs feed the exports.
    const items = day.jobs.filter(job => job.frequency !== 'daily').map(job => ({
      text: job.title + ' · ' + job.room, note: frequency[job.frequency]
    }));
    if (daily) items.unshift({ text: count(daily, 'daily job') });
    if (items.length) {
      items[0].note = [items[0].note, time + ' total', note].filter(Boolean).join(' · ');
      if (warning) items[0].tone = 'alert';
    }
    day.items = items;
  }
  renderCalendar($('#result-calendar'), { weekdays, weeks: model.weeks, today: current, caption: model.label });
  revealCalendar($('[data-calendar-view]'));
}

function reset() {
  initialMonth = today().slice(0, 7);
  field('year').value = initialMonth.slice(0, 4);
  field('month').value = initialMonth.slice(5);
  rooms = ['Kitchen', 'Bathroom', 'Living room'].map(name => ({ ...identity.next('room'), name }));
  // Keep W04’s original automatic rotation while presenting Kitchen first.
  const [kitchen, bathroom, living] = rooms;
  tasks = [...starter(bathroom.id, 'bathroom'), ...starter(kitchen.id, 'kitchen'), ...starter(living.id, 'living')];
  changed = false;
  clearOutput();
  for (const id of ['result-tiles', 'changes', 'result-agenda', 'result-calendar tbody']) clear($('#' + id));
  for (const control of $$('#result-export input')) control.checked = control.defaultChecked;
  drawDraft();
}

function start() {
  if (!editor.showModal) return;
  for (const [i, name] of months.entries()) field('month').add(new Option(name, String(i + 1).padStart(2, '0')));
  for (let y = 2000; y <= 2100; y++) field('year').add(new Option(y, y));
  const suggestions = h('datalist', { id: 'pet-suggestions' }, pets.map(t => h('option', { value: t.title })));
  editor.append(suggestions);
  field('title').setAttribute('list', suggestions.id);
  $('#f-title-hint').textContent = 'Up to 100 characters. Type “pet” for optional pet jobs.';
  field('add').addEventListener('click', () => openEditor('task'));
  $('#add-room').addEventListener('click', () => openEditor('room'));
  $('#clear-tasks').addEventListener('click', async () => {
    if (await confirmAction({ title: 'Clear all tasks?', body: 'Remove all tasks and keep the rooms and settings?', confirmLabel: 'Clear tasks' })) {
      update(rooms, []);
      focusElement(field('add'));
    }
  });
  $('#save').addEventListener('click', save);
  $('#remove').addEventListener('click', remove);
  $('#cancel').addEventListener('click', () => closeEditor());
  editor.addEventListener('cancel', e => { e.preventDefault(); closeEditor(); });
  editor.addEventListener('input', arm);
  editor.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('input[type=text]') && !e.isComposing) {
      e.preventDefault();
      save();
    }
  });
  for (const input of [field('frequency'), $('#specific')]) input.addEventListener('change', () => {
    clearErrors(form);
    showFrequency();
  });
  for (const event of ['input', 'change']) form.addEventListener(event, e => {
    if (e.target.matches('[data-affects-result]')) clearOutput();
  });
  reset();
  const printer = createPrint({ build: buildPrint,
    getState: () => ({ state: editor.open ? 'stale' : controller.state, model: controller.model }) });
  controller = createController({ calculate, render, reset, hasWork,
    exports: { print: () => printer.print(), csv: model => exportSchedule(model, $('[data-action=csv]').dataset.filename) } });
  $('#load-notice').hidden = true;
}
start();
