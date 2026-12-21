/* Minimal CSS helpers for the framework tests (no dependencies). Enough for
   our own stylesheets: comments stripped, rules flattened out of @media and
   @supports blocks, @page and @font-face kept as at-rules. */
'use strict';

/** Flat list of { selector, body, media } (media is the enclosing at-rule prelude, or ''). */
function cssRules(css) {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  const walk = (text, media) => {
    let i = 0;
    while (i < text.length) {
      const open = text.indexOf('{', i);
      if (open === -1) break;
      const prelude = text.slice(i, open).trim();
      let depth = 1, j = open + 1;
      while (j < text.length && depth) { if (text[j] === '{') depth++; else if (text[j] === '}') depth--; j++; }
      const body = text.slice(open + 1, j - 1);
      if (/^@(media|supports|layer)\b/.test(prelude)) walk(body, prelude);
      else out.push({ selector: prelude.replace(/\s+/g, ' '), body: body.trim(), media });
      i = j;
    }
  };
  walk(src, '');
  return out;
}

/** Class names used in a selector list. */
const classesIn = selector => new Set([...selector.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map(m => m[1]));

/** Custom properties declared in a rule body or stylesheet. */
function customProperties(text) {
  const out = {};
  for (const m of text.matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)) out[m[1]] = m[2].trim();
  return out;
}

/** WCAG contrast ratio of two #RRGGBB colours. */
function contrast(a, b) {
  const lum = hex => {
    const h = hex.replace('#', '');
    const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
    const [r, g, bl] = [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16) / 255)
      .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

module.exports = { cssRules, classesIn, customProperties, contrast };
