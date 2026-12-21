// Safe DOM helpers (v1). User text is only ever set with textContent or as an
// attribute value through setAttribute (never parsed as HTML). Every
// HTML-parsing DOM API is banned in ui/, adapters/ and tools/
// (tests/framework/privacy-budgets.test.cjs).

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/** Appends children (nodes, or anything else as a text node); null, undefined and false are skipped. */
export function append(parent, ...children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    parent.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return parent;
}

/**
 * h('td', { class: 'num', dataset: { label: 'Pays' } }, '£800.00')
 * Props: class, text, dataset, on<event> handlers; anything else is an attribute
 * (true → empty attribute; null, undefined, false → omitted).
 */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key === 'text') el.textContent = String(value);
    else if (key === 'dataset') Object.assign(el.dataset, value);
    else if (/^on[A-Z]/.test(key) && typeof value === 'function') el.addEventListener(key.slice(2).toLowerCase(), value);
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  return append(el, children);
}

export const clear = el => { el.replaceChildren(); return el; };

/** A copy of a decorative icon from the page's <template id="ui-icons"> (inline SVG, aria-hidden). */
export function icon(name) {
  const source = document.getElementById('ui-icons');
  const svg = source && source.content.querySelector(`[data-icon="${name}"]`);
  return svg ? svg.cloneNode(true) : document.createTextNode('');
}

/** Moves focus to an element that is not normally focusable, without leaving a tab stop behind. */
export function focusElement(el, { preventScroll = false } = {}) {
  if (!el) return;
  if (!el.matches('a[href], button, input, select, textarea, [tabindex]')) {
    el.setAttribute('tabindex', '-1');
    el.addEventListener('blur', () => el.removeAttribute('tabindex'), { once: true });
  }
  el.focus({ preventScroll });
  if (!preventScroll && typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'start', behavior: 'auto' });
}
