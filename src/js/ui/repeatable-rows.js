// Repeatable rows (v1, plan §8): people, bills, expenses, tasks.
//
// - Rows come from the macro's <template>; "{i}" (index) and "{n}" (1-based
//   number) in attributes and in data-text patterns are re-numbered whenever rows
//   change, so field ids always match core paths (members[1].name → f-members-1-name).
// - Each row keeps a stable identity { id, creationIndex } from `allocate()`
//   (js/ui/identity.js, delegated to the household core).
// - Add focuses the new row's first field. Remove has a contextual label
//   ("Remove Alex", or "Remove person 2") and asks for confirmation when
//   `references(row)` reports that something depends on the row. No drag.
// - Removing moves focus to the next row (or the previous one, or Add).
// - v1.1 (R1): `defaults` pre-fills new rows with editable text ("Person 3"),
//   selected on focus; isDefault() lets hasWork() ignore it. data-text may use {label}.

import { $, $$ } from './dom.js';
import { announce } from './announce.js';
import { confirmAction } from './confirm.js';

const PATTERN = /\{[in]\}/;
const fill = (pattern, index) => pattern.replaceAll('{i}', String(index)).replaceAll('{n}', String(index + 1));

export const isDefault = input => Boolean(input) && input.dataset.defaultValue !== undefined && input.value.trim() === input.dataset.defaultValue;

/** First unused "Person n" from n = start (case-insensitive). */
export function nextDefault(pattern, start, used) {
  const taken = new Set([...used].map(v => String(v).trim().toLowerCase()));
  for (let n = Math.max(1, start); ; n++) {
    const value = pattern.replaceAll('{n}', String(n));
    if (!taken.has(value.toLowerCase())) return value;
  }
}

/**
 * options:
 *   group         the macro's [data-rows] element
 *   allocate()    → { id, creationIndex } (required)
 *   initial       number of rows to start with (default: data-min)
 *   labelOf(row, index) → visible label for remove buttons and messages (default: first text field, else "<noun> n")
 *   references(row)     → null, or a sentence explaining what depends on the row (asks for confirmation)
 *   onChange()          called after any add or remove (e.g. to mark a result stale)
 *   defaults            { field, pattern: 'Person {n}' } (R1)
 */
export function createRows({ group, allocate, initial, labelOf, references, onChange, defaults }) {
  const list = $('ul.rows', group);
  const template = $('template[data-row-template]', group);
  const addButton = $('[data-row-add]', group);
  const limitHint = $('[data-row-limit]', group);
  const min = Number(group.dataset.min || 1);
  const max = Number(group.dataset.max || 20);
  const noun = group.dataset.rowNoun || 'row';

  const rows = () => $$(':scope > [data-row]', list);
  const defaultLabel = (row, index) => {
    const text = $('input[type=text]:not([data-money])', row);
    const value = text && text.value.trim();
    return value || `${noun} ${index + 1}`;
  };
  const label = (row, index) => (labelOf ? labelOf(row, index) : defaultLabel(row, index));

  /* Numbering (CR-11). Ids, names and references only change for rows whose
     position changed, so renumber(from) rewrites attributes from that index
     on: the new row after an add, the rows after a removed one, none while
     typing. Text labels and remove-button names are refreshed for every row
     each time (cheap, and a tool's labelOf may depend on other rows). Before
     this, every add rewrote every attribute of every row and re-queried the
     row list per row: 200 rows took up to 34 s in WebKit. */
  const ATTRS = ['id', 'for', 'aria-describedby', 'aria-labelledby', 'name', 'data-path'];
  const KEYS = ATTRS.map(attr => 'pattern' + attr.replace(/(^|-)([a-z])/g, (_, __, c) => c.toUpperCase()));

  function numberAttributes(row, index) {
    for (const el of [row, ...$$('*', row)]) {
      ATTRS.forEach((attr, i) => {
        const key = KEYS[i];
        if (el.dataset[key] === undefined && el.hasAttribute(attr) && PATTERN.test(el.getAttribute(attr))) el.dataset[key] = el.getAttribute(attr);
        if (el.dataset[key] !== undefined) el.setAttribute(attr, fill(el.dataset[key], index));
      });
    }
  }

  function numberText(row, index, removable) {
    const name = label(row, index);
    for (const el of [row, ...$$('[data-text]', row)]) {
      if (el.dataset.text !== undefined) el.textContent = fill(el.dataset.text, index).replaceAll('{label}', name);
    }
    const remove = $('[data-row-remove]', row);
    remove.setAttribute('aria-label', remove.dataset.removeLabel.replace('{label}', name));
    remove.hidden = !removable;
  }

  function renumber(from = 0) {
    const all = rows();
    const removable = all.length > min;
    all.forEach((row, index) => {
      if (index >= from) numberAttributes(row, index);
      numberText(row, index, removable);
    });
    const full = all.length >= max;
    addButton.disabled = full;
    if (limitHint) limitHint.hidden = !full;
  }

  function add({ focus = true } = {}) {
    if (rows().length >= max) return null;
    const row = template.content.firstElementChild.cloneNode(true);
    const identity = allocate();
    row.dataset.rowId = identity.id;
    row.dataset.creationIndex = String(identity.creationIndex);
    if (defaults) {
      const field = $(defaults.field, row);
      if (field) {
        const used = rows().map(r => ($(defaults.field, r) || {}).value || '');
        field.value = nextDefault(defaults.pattern, rows().length + 1, used);
        field.dataset.defaultValue = field.value;
      }
    }
    list.append(row);
    renumber(rows().length - 1);
    if (focus) $('input, select, textarea', row)?.focus();
    return row;
  }

  async function remove(row) {
    const all = rows();
    const index = all.indexOf(row);
    if (index === -1 || all.length <= min) return false;
    const name = label(row, index);
    const why = references && references(row);
    if (why) {
      const ok = await confirmAction({ title: `Remove ${name}?`, body: why, confirmLabel: `Remove ${name}` });
      if (!ok) return false;
    }
    const next = all[index + 1] || all[index - 1];
    row.remove();
    renumber(index);
    (next && $('input, select, textarea', next) || addButton).focus();
    announce(`${name} removed.`);
    if (onChange) onChange();
    return true;
  }

  addButton.addEventListener('click', () => {
    const row = add();
    if (row) { announce(`${noun.charAt(0).toUpperCase() + noun.slice(1)} ${rows().length} added.`); if (onChange) onChange(); }
  });
  list.addEventListener('click', event => {
    const button = event.target.closest('[data-row-remove]');
    if (button) remove(button.closest('[data-row]'));
  });
  // Keep remove labels in step with typed names.
  list.addEventListener('input', event => { if (event.target.matches('input[type=text]')) renumber(Infinity); });
  // An untouched default is selected on focus, so typing replaces it. Safari
  // drops that selection when the click ends, so that one mouseup is cancelled.
  list.addEventListener('focusin', ({ target }) => {
    if (!isDefault(target)) return;
    target.select();
    const keep = event => event.preventDefault();
    target.addEventListener('mouseup', keep, { once: true });
    target.addEventListener('blur', () => target.removeEventListener('mouseup', keep), { once: true });
  });

  const count = initial === undefined ? min : initial;
  for (let i = 0; i < count; i++) add({ focus: false });

  return Object.freeze({
    rows,
    add,
    remove,
    /** Back to the initial rows (after Start over). */
    reset() { list.replaceChildren(); for (let i = 0; i < count; i++) add({ focus: false }); },
    /** Rows as { id, creationIndex, el } in display order. */
    entries: () => rows().map(el => ({ id: el.dataset.rowId, creationIndex: Number(el.dataset.creationIndex), el }))
  });
}
