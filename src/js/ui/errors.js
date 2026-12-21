// Errors (v1, plan §8): core paths map to field ids, the error summary lists
// every issue as a link to its field, each field gets an inline message,
// aria-invalid and aria-describedby, and focus moves to the summary. Entries are
// never cleared.

import { $, $$, h, clear, icon, focusElement } from './dom.js';

/** Shown when a calculation fails unexpectedly. No partial result; entries are kept (plan §9). */
export const UNEXPECTED = 'Something went wrong. Your entries are still here; please check them and try again.';

/** Core error path → field id: "tasks[2].title" → "f-tasks-2-title". */
export function pathToId(path) {
  return 'f-' + String(path).replace(/[.[\]]+/g, '-').replace(/^-+|-+$/g, '');
}

/** Parent paths, nearest first: "members[1].income" → ["members[1].income", "members[1]", "members"]. */
export function pathAncestors(path) {
  const out = [String(path)];
  let p = String(path);
  while (true) {
    const next = p.replace(/(\.[^.[\]]+|\[\d+\])$/, '');
    if (next === p || next === '') break;
    out.push(next);
    p = next;
  }
  return out;
}

/** The field for a path: the exact id, else the nearest ancestor that exists, else the form's first control. */
export function fieldFor(path, root = document) {
  for (const p of pathAncestors(path)) {
    const el = root.getElementById ? root.getElementById(pathToId(p)) : $(`#${CSS.escape(pathToId(p))}`, root);
    if (el) return el;
  }
  return null;
}

const describedBy = (el, add, remove) => {
  const ids = new Set((el.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
  if (remove) ids.delete(remove);
  const list = [...ids];
  if (add) list.unshift(add);
  if (list.length) el.setAttribute('aria-describedby', list.join(' ')); else el.removeAttribute('aria-describedby');
};

export function clearErrors(form) {
  const summary = $('#error-summary');
  if (summary) { summary.hidden = true; clear($('[data-error-list]', summary)); }
  for (const message of $$('.ferr', form)) {
    const target = message.dataset.for && document.getElementById(message.dataset.for);
    if (target) { target.removeAttribute('aria-invalid'); describedBy(target, null, message.id); }
    message.remove();
  }
  for (const f of $$('.field--error', form)) f.classList.remove('field--error');
}

/**
 * issues: [{ path, message }] (client checks first, then the core's first error).
 * Returns the summary element (already focused).
 */
export function showErrors(form, issues) {
  clearErrors(form);
  const summary = $('#error-summary');
  const list = $('[data-error-list]', summary);
  const seen = new Set();
  for (const issue of issues) {
    const target = fieldFor(issue.path) || $('input, select, textarea', form);
    if (!target) continue;
    const key = target.id + '|' + issue.message;
    if (seen.has(key)) continue;
    seen.add(key);
    const link = h('a', { href: '#' + target.id, text: issue.message });
    link.addEventListener('click', event => {
      event.preventDefault();
      const control = target.matches('input, select, textarea') ? target : $('input, select, textarea', target) || target;
      focusElement(control);
    });
    list.append(h('li', {}, link));
    // An error inside a closed More options (<details>) opens it, so the message
    // shows and the summary link can focus the field (Wave 1 review).
    for (let d = target.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true;
    const container = target.closest('.field') || target;
    if (!$(`.ferr[data-for="${CSS.escape(target.id)}"]`, container)) {
      const id = target.id + '-error';
      const message = h('p', { class: 'ferr', id, dataset: { for: target.id } }, icon('error'), h('span', { text: issue.message }));
      container.classList.add('field--error');
      const anchor = $('.hint', container) || $('label, legend', container);
      if (container === target && target.matches('ul, ol')) target.before(message);
      else if (anchor && anchor.parentNode === container) anchor.after(message);
      else container.prepend(message);
      if (target.matches('input, select, textarea')) {
        target.setAttribute('aria-invalid', 'true');
        describedBy(target, id);
      }
    }
  }
  summary.hidden = false;
  focusElement(summary);
  return summary;
}
