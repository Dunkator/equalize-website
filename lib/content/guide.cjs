/* Guide body processing (W04 §8, plan step 8b). Build time only.

   guideBody(html) → { html, toc, minutes }
   - every <h2> in the body gets a stable id (slug of its text; unique, never a
     layout id), so the "On this page" list can link to it;
   - toc: [{ id, text }] in document order (body H2s only; the layout adds
     Questions and Sources);
   - minutes: reading time at 200 words a minute, at least 1.

   guideIssues(html, { released }) → [message]: substance rules checked on the
   built page (plan §7 rule 4): key points (3 to 5), at least one worked example
   or comparison table in the body, at most two inline tool cards, a visible
   Last reviewed date, and the region order. */
'use strict';

const RESERVED = new Set(['main', 'key-points', 'faqs', 'sources', 'related-title', 'get-equalize', 'on-this-page', 'guide-meta']);

const textOf = html => String(html).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();

const slugify = text => textOf(text).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '') || 'section';

function guideBody(html) {
  const source = String(html || '');
  const used = new Set();
  const toc = [];
  // Ids already written by the author are kept and reserved first.
  for (const m of source.matchAll(/\sid="([^"]+)"/g)) used.add(m[1]);
  const out = source.replace(/<h2(\s[^>]*)?>([\s\S]*?)<\/h2>/g, (whole, attrs = '', inner) => {
    const existing = /\sid="([^"]+)"/.exec(attrs);
    let id = existing ? existing[1] : null;
    if (!id) {
      const base = slugify(inner);
      id = base;
      for (let n = 2; used.has(id) || RESERVED.has(id); n++) id = `${base}-${n}`;
      used.add(id);
    }
    toc.push({ id, text: textOf(inner) });
    return existing ? whole : `<h2${attrs} id="${id}">${inner}</h2>`;
  });
  const words = textOf(out).split(' ').filter(Boolean).length;
  return { html: out, toc, minutes: Math.max(1, Math.ceil(words / 200)) };
}

const GUIDE_ORDER = ['breadcrumb', 'header', 'keypoints', 'body', 'faqs', 'sources', 'related', 'app'];
const GUIDE_REQUIRED = ['breadcrumb', 'header', 'keypoints', 'body', 'app'];

function regionHtml(html, name) {
  const start = html.search(new RegExp(`<(\\w+)[^>]*data-region="${name}"`));
  if (start === -1) return '';
  const tag = /^<(\w+)/.exec(html.slice(start))[1];
  // Balanced: count nested elements with the same tag name.
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'g');
  re.lastIndex = start;
  let depth = 0;
  for (let m; (m = re.exec(html));) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return html.slice(start, m.index);
  }
  return html.slice(start);
}

function guideIssues(html, { released = false } = {}) {
  const issues = [];
  const regions = [...html.matchAll(/data-region="([a-z]+)"/g)].map(m => m[1]).filter(r => GUIDE_ORDER.includes(r));
  for (const r of GUIDE_REQUIRED) if (!regions.includes(r)) issues.push(`missing region "${r}"`);
  const positions = regions.map(r => GUIDE_ORDER.indexOf(r));
  if (positions.some((p, i) => i > 0 && p < positions[i - 1])) issues.push(`regions out of order: ${regions.join(', ')}`);
  const points = (regionHtml(html, 'keypoints').match(/<li\b/g) || []).length;
  if (points < 3 || points > 5) issues.push(`key points: ${points} (needs 3 to 5)`);
  const inline = (html.match(/class="inline-tool\b/g) || []).length;
  if (inline > 2) issues.push(`inline tool cards: ${inline} (at most 2)`);
  if (!/class="guide-meta"[^>]*>[\s\S]*?Last reviewed <time datetime="\d{4}-\d{2}-\d{2}">/.test(html) && released) issues.push('visible Last reviewed date missing');
  if (released) {
    const body = regionHtml(html, 'body');
    if (!/class="example\b/.test(body) && !/<table\b/.test(body)) issues.push('a released guide needs a worked example or a comparison table in the body');
  }
  return issues;
}

module.exports = { guideBody, guideIssues, slugify, GUIDE_ORDER };
