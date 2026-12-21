// Optional print blocks (v1, Wave 1; W04-P03 §4.1). Imported only by tools
// that use them, so pages that don't (household and Batch 2 tools) never load
// them: share bar, two-box row, boxed section, bullets, paragraph, write-in
// blank and signature lines. Text only; styles in css/print.css.

import { h } from './dom.js';
import { printIcon, rich } from './print.js';

const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
};
let bars = 0;

export const pb = Object.freeze({
  /**
   * Share bar: one segment per person, widths in proportion to `value` (display
   * only; exact amounts print elsewhere). segments: [{ hue, value ≥ 0, label }].
   * An SVG, so it prints with background graphics off; ink-saving fills
   * segments with hatched, dotted or lined patterns. Narrow segments go unlabelled.
   */
  bar({ segments, label = 'Share by person' }) {
    const W = 1000;
    const total = segments.reduce((n, s) => n + Math.max(0, s.value), 0);
    const svg = svgEl('svg', { viewBox: `0 0 ${W} 43`, role: 'img', 'aria-label': label });
    const id = 'p-bar-' + (++bars);
    const defs = svgEl('defs');
    const pattern = (name, w, mark, rotate) => {
      const pat = svgEl('pattern', { id: `${id}-${name}`, width: w, height: w, patternUnits: 'userSpaceOnUse', ...(rotate ? { patternTransform: 'rotate(45)' } : {}) });
      pat.append(svgEl('rect', { width: w, height: w, fill: '#fff' }), mark);
      defs.append(pat);
    };
    pattern('a', 8, svgEl('line', { x1: 0, y1: 0, x2: 0, y2: 8, stroke: '#1F2937', 'stroke-width': 2.2 }), true);
    pattern('b', 7, svgEl('circle', { cx: 3.5, cy: 3.5, r: 1.4, fill: '#1F2937' }));
    pattern('c', 8, svgEl('line', { x1: 0, y1: 4, x2: 8, y2: 4, stroke: '#1F2937', 'stroke-width': 1.6 }));
    svg.append(defs);
    let x = 0;
    segments.forEach((s, i) => {
      if (!(total > 0) || !(s.value > 0)) return;
      const w = (s.value / total) * W;
      const hue = Number.isInteger(s.hue) && s.hue >= 1 && s.hue <= 8 ? s.hue : (i % 8) + 1;
      const ink = ['a', 'b', 'c', null][(hue - 1) % 4];
      const rect = svgEl('rect', { class: `p-seg p-seg--${hue}`, x: (x + 1).toFixed(2), y: 21, width: Math.max(1, w - 4).toFixed(2), height: 20, rx: 5 });
      if (ink) rect.style.setProperty('--ink-fill', `url(#${id}-${ink})`);
      svg.append(rect);
      if (s.label && w >= Math.max(60, String(s.label).length * 9.5)) {
        const text = svgEl('text', { x: (x + w / 2).toFixed(1), y: 14, 'text-anchor': 'middle', class: 'p-seg-label' });
        text.textContent = s.label;
        svg.append(text);
      }
      x += w;
    });
    return h('figure', { class: 'p-share' }, svg);
  },

  /** Two boxes side by side: e.g. the method and an agreement. */
  duo: (...children) => h('div', { class: 'p-duo' }, children),

  /** A bordered box with a section-style heading. */
  box({ icon = 'info', heading }, ...children) {
    return h('section', { class: 'p-box' },
      h('h2', { class: 'p-sec' }, h('span', { class: 'p-sec-ico' }, printIcon(icon)), h('span', { text: heading })), children);
  },

  /** Bullets of short sentences; an item is text or { lead, text }. */
  bullets: items => h('ul', { class: 'p-dots' }, items.filter(Boolean).map(item => h('li', {}, rich(item)))),

  /** A paragraph; a part may be pb.write() for a write-in blank. */
  para: (...parts) => h('p', { class: 'p-para' }, parts),
  write: () => h('span', { class: 'p-write' }),

  /** Signature lines, one per name: three columns for five or more short names, else two. */
  signatures(names, { cols = null } = {}) {
    const n = cols || (names.length >= 5 && names.every(name => [...String(name)].length <= 16) ? 3 : 2);
    const el = h('div', { class: 'p-sig' }, names.map(name => h('div', { text: name })));
    el.style.setProperty('--cols', String(n));
    return el;
  }
});
