// Print renderer (v1, plan §10). Builds the print root from the page's
// <template id="print-primitives"> shells, filling them with text only.
//
//   valid result → tool's build(model, choices) → { nodes, running }
//                → [data-print-root] (screen-hidden) + css/print.css
//
// - The root is rebuilt on the Print button and on `beforeprint`, so Ctrl+P
//   prints the current result with the current choices.
// - A stale or absent result prints only a short notice, never old figures
//   (browsers cannot block Ctrl+P). The shopping list's blank template is the
//   one exception (createPrint({ blankTemplate: true })).
// - Ink-saving sets <html data-mode="ink">, in memory only.
// - Independent formats (cleaning: overview and/or detailed) and options are
//   read from the export bar and passed to build(); none selected → a notice.
// - The running title for continuation pages and the ink footer logo are a
//   small generated @page style; every character outside A–Z, a–z, 0–9 and
//   space is CSS-escaped, so text can never break out of the string.

import { $, $$, h, append, clear } from './dom.js';
import { exportStatus } from './copy.js';

const MARKS = { colour: '/css/print/mark.svg', ink: '/css/print/mark-ink.svg' };

/* ---------- Primitives ---------- */

function template() {
  const t = document.getElementById('print-primitives');
  if (!t) throw new Error('print: no primitives on this page');
  return t.content;
}

/** A fresh copy of one primitive shell. */
export function primitive(name) {
  const source = template().querySelector(`[data-primitive="${name}"]`);
  if (!source) throw new Error('print: unknown primitive ' + name);
  const el = source.cloneNode(true);
  el.removeAttribute('data-primitive');
  return el;
}

const slot = (el, name) => el.querySelector(`[data-slot="${name}"]`);
function fill(el, values) {
  for (const [name, value] of Object.entries(values)) {
    const target = slot(el, name);
    if (target) target.textContent = value === null || value === undefined ? '' : String(value);
  }
  return el;
}

/** A print icon (svg) by name, or an empty text node. */
export function printIcon(name) {
  const holder = name && template().querySelector(`[data-print-icon="${name}"]`);
  return holder && holder.firstElementChild ? holder.firstElementChild.cloneNode(true) : document.createTextNode('');
}

const hueClass = hue => (Number.isInteger(hue) && hue >= 1 && hue <= 8 ? 'p-h' + hue : null);

/** Initials for a badge: first letters of the first two words, upper case. */
export function initials(name) {
  const words = String(name).trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map(w => [...w][0].toUpperCase()).join('');
}

/* Cells and short texts: a string, or { text, lead } where lead prints bold. */
export function rich(value) {
  if (value && typeof value === 'object' && !(value instanceof Node)) {
    return [value.lead ? h('b', { text: value.lead }) : null, value.lead && value.text ? ' ' : null, value.text ?? null];
  }
  return [value];
}

export const p = Object.freeze({
  /** One printout (a document). Each starts on a new page. */
  doc({ landscape = false } = {}, ...children) {
    const el = primitive('doc');
    if (landscape) el.classList.add('p-doc--landscape');
    return append(el, children);
  },

  /** Masthead. meta: [[label, value]]; a null value prints a write-in line. */
  mast({ eyebrow = '', title, summary = '', meta = [] }) {
    const el = fill(primitive('mast'), { eyebrow, title, summary });
    const dl = slot(el, 'meta');
    for (const [label, value] of meta) {
      append(dl, h('div', {}, h('dt', { text: label }), h('dd', {}, value === null ? h('span', { class: 'p-write' }) : String(value))));
    }
    return el;
  },

  /** breakBefore (v1.1): start on a new page. */
  section({ icon = 'list', heading, aside = '', breakBefore = false }, ...children) {
    const el = fill(primitive('section'), { heading, aside });
    if (breakBefore) el.classList.add('p-break');
    append(slot(el, 'icon'), printIcon(icon));
    append(slot(el, 'body'), children);
    return el;
  },

  /** Summary card: label, figure (+ unit), ticked facts. v1.1: note under the figure, factsLabel, fact.icon. */
  summary({ label, figure, unit = '', facts = [], note = '', noteIcon = 'people', factsLabel = '' }) {
    const el = fill(primitive('summary'), { label, figure, caption: factsLabel });
    if (unit) append(slot(el, 'figure'), h('small', { text: unit }));
    if (note) append(slot(el, 'note'), h('li', {}, printIcon(noteIcon), h('span', { text: note })));
    for (const fact of facts) {
      const icon = fact && typeof fact === 'object' && fact.icon ? fact.icon : 'check';
      append(slot(el, 'facts'), h('li', {}, printIcon(icon), h('span', {}, rich(fact))));
    }
    return el;
  },

  people(items, cols = Math.min(Math.max(items.length, 1), 4)) {
    const el = h('div', { class: 'p-people' }, items);
    el.style.setProperty('--cols', String(cols));
    return el;
  },

  /** Person card; note may be a list of lines (v1.1). */
  person({ hue, name, amount = '', note = '' }) {
    const lines = Array.isArray(note) ? note : null;
    const el = fill(primitive('person'), { initials: initials(name), name, amount, note: lines ? '' : note });
    if (lines) append(slot(el, 'note'), lines.filter(Boolean).map(line => h('span', { class: 'p-line' }, rich(line))));
    const cls = hueClass(hue);
    if (cls) el.classList.add(cls);
    return el;
  },

  /** A person's badge + name, for table cells. */
  who({ hue, name }) {
    return h('span', { class: ['p-who', hueClass(hue)].filter(Boolean).join(' ') },
      h('span', { class: 'p-badge', text: initials(name) }), h('span', { text: name }));
  },

  /**
   * Table with repeating headings and the total printed once.
   * columns: [{ label, num }]; rows: [[cell]]; total: [cell] | null.
   * A cell is text, { text, lead }, or a node (e.g. p.who(...)). The first cell is a row heading.
   */
  table({ columns, rows, total = null, compact = false }) {
    const el = primitive('table');
    if (compact) el.classList.add('p-t--compact');
    const cls = i => (columns[i] && columns[i].num ? 'p-num' : null);
    append(el.tHead.rows[0], columns.map((c, i) => h('th', { scope: 'col', class: cls(i), text: c.label })));
    for (const row of rows) {
      el.tBodies[0].append(h('tr', {}, row.map((cell, i) => h(i === 0 ? 'th' : 'td', { scope: i === 0 ? 'row' : null, class: cls(i) }, rich(cell)))));
    }
    if (total) el.tFoot.append(h('tr', {}, total.map((cell, i) => h('td', { class: cls(i) }, rich(cell)))));
    else el.tFoot.remove();
    return el;
  },

  note({ icon = 'info', lead = '', text }) {
    const el = fill(primitive('note'), { lead, text });
    slot(el, 'icon').replaceWith(printIcon(icon));
    if (!lead) slot(el, 'lead').remove();
    return el;
  },

  /** Endnote: assumptions on the left; address and the privacy line on the right. */
  endnote(text = '') {
    return fill(primitive('endnote'), { text });
  },

  /** Write-in lines (about 7 mm apart). */
  lines(count) {
    return h('div', { class: 'p-lines' }, Array.from({ length: Math.max(0, count) }, () => h('i')));
  },

  checkbox({ size = '', round = false, done = false } = {}) {
    return h('span', { class: ['p-cb', size && 'p-cb--' + size, round && 'p-cb--round', done && 'p-cb--done'].filter(Boolean).join(' ') });
  },

  /**
   * Month grid. weekdays: [{ label, weekend }]; weeks: [[{ day, out, weekend, items: [{ text, hue, box }] }]].
   * cell: row height (CSS length) for dense months.
   */
  month({ weekdays, weeks, cell = null }) {
    const el = primitive('month');
    if (cell) el.style.setProperty('--cell', cell);
    append(el.tHead.rows[0], weekdays.map(d => h('th', { scope: 'col', class: d.weekend ? 'p-we' : null, text: d.label })));
    for (const week of weeks) {
      el.tBodies[0].append(h('tr', {}, week.map(day => {
        const classes = [day.weekend && 'p-we', day.out && 'p-out'].filter(Boolean).join(' ') || null;
        const items = (day.items || []).map(item => h('li', { class: hueClass(item.hue) },
          item.box ? p.checkbox(item.box) : null, h('span', { text: item.text })));
        return h('td', { class: classes },
          h('div', { class: 'p-d-top' }, h('span', { class: 'p-d-num', text: day.day ?? '' })),
          items.length ? h('ul', { class: 'p-d-items' }, items) : null);
      })));
    }
    return el;
  }
});

/* ---------- Page style (running title, ink footer logo) ---------- */

/** A CSS string literal that cannot be escaped from: only letters, digits and spaces stay literal. */
export function cssString(text) {
  return '"' + [...String(text)].map(ch => (/[A-Za-z0-9 ]/.test(ch) ? ch : '\\' + ch.codePointAt(0).toString(16) + ' ')).join('') + '"';
}

export function pageStyle({ running = null, mode = 'colour' } = {}) {
  let css = '';
  if (mode === 'ink') {
    const box = `@bottom-left{content:url("${MARKS.ink}") "  Equalize"}`;
    css += `@page{${box}}@page landscape{${box}}`;
  }
  if (running) {
    const boxes = `@top-left{content:${cssString(running + '  ·  continued')}}@top-right{content:"Equalize"}`;
    const none = '@top-left{content:none}@top-right{content:none}';
    css += `@page{${boxes}}@page landscape{${boxes}}@page:first{${none}}@page landscape:first{${none}}`;
  }
  return css;
}

/**
 * CR-18: true only when the tool's own footer stylesheet (<style id=
 * "print-page-footer">) has a parsed @page rule whose @bottom-center margin box
 * has content, i.e. the engine prints the running footer and the endnote's
 * address would repeat it. Unsupported engines and unreadable CSSOM → false.
 */
export function hasMarginFooter(doc = document) {
  try {
    const sheet = doc.getElementById('print-page-footer')?.sheet;
    if (!sheet) return false;
    for (const rule of sheet.cssRules) {
      for (const box of rule.cssRules || []) {
        const content = box.name === 'bottom-center' && box.style ? box.style.getPropertyValue('content').trim() : '';
        if (content && content !== 'none' && content !== 'normal') return true;
      }
    }
  } catch { /* inaccessible CSSOM: keep the fallback */ }
  return false;
}

function setPageStyle(options) {
  let style = document.getElementById('print-page-dynamic');
  if (!style) {
    style = h('style', { id: 'print-page-dynamic', media: 'print' });
    document.head.append(style);
  }
  style.textContent = pageStyle(options);
}

/* ---------- Choices and the print cycle ---------- */

/** The export bar's print choices: { mode, formats: [...ids], options: [...ids], hasFormats }. */
export function readChoices(root = document) {
  const mode = ($('input[name="print-mode"]:checked', root) || {}).value === 'ink' ? 'ink' : 'colour';
  const formatsField = $('[data-print-formats]', root);
  const formats = $$('input[name="print-format"]:checked', root).map(i => i.value);
  const options = $$('input[name="print-option"]:checked', root).map(i => i.value);
  return { mode, formats, options, hasFormats: Boolean(formatsField) };
}

export const applyMode = mode => { document.documentElement.dataset.mode = mode === 'ink' ? 'ink' : 'colour'; };

/** Which notice (if any) replaces the printout. */
export function printNotice({ state, blankTemplate = false, choices }) {
  if (state === 'stale') return 'stale';
  if (state !== 'result' && !blankTemplate) return 'empty';
  if (choices.hasFormats && !choices.formats.length) return 'no-format';
  return null;
}

/**
 * createPrint({ build, getState, blankTemplate })
 *   build(model, choices) → { nodes: Node[], running?: string }   (model is null for a blank template)
 *   getState()            → { state, model }                      (from the controller)
 * Returns { print, rebuild }. Wire print() to the controller's exports.print.
 */
export function createPrint({ build, getState, blankTemplate = false }) {
  const root = $('[data-print-root]');
  let warmed = false;

  function rebuild() {
    const { state, model } = getState();
    const choices = readChoices();
    applyMode(choices.mode);
    const notice = printNotice({ state, blankTemplate, choices });
    let nodes;
    let running = null;
    if (notice) {
      nodes = [primitive(notice)];
    } else {
      try {
        const out = build(state === 'result' ? model : null, choices);
        nodes = out.nodes;
        running = out.running || null;
      } catch (error) {
        if (typeof console !== 'undefined') console.error(error);
        nodes = [primitive('empty')];
      }
      if (!warmed) {
        // Footer marks are loaded by print CSS only when printing; fetch them now.
        for (const src of Object.values(MARKS)) new Image().src = src;
        warmed = true;
      }
    }
    clear(root);
    append(root, nodes);
    setPageStyle({ running, mode: choices.mode });
    if (hasMarginFooter()) document.documentElement.dataset.printFooter = 'margin';
    else delete document.documentElement.dataset.printFooter;
    return notice;
  }

  function print() {
    const choices = readChoices();
    if (choices.hasFormats && !choices.formats.length) {
      exportStatus('Choose at least one thing to print.');
      $('input[name="print-format"]')?.focus();
      return false;
    }
    rebuild();
    window.print();
    return true;
  }

  window.addEventListener('beforeprint', rebuild);
  for (const radio of $$('input[name="print-mode"]')) radio.addEventListener('change', () => applyMode(radio.value));
  applyMode(readChoices().mode);
  return Object.freeze({ print, rebuild });
}
