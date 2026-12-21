/* Reflow (plan §12, WCAG 1.4.4, 1.4.10, 1.4.12, 2.4.11): no page-level
   horizontal overflow at 320 to 1280 px, with text at 200% and with the
   text-spacing overrides; buttons and figures are not clipped; a focused
   control is never covered or off screen. 1280 px at 400% zoom is the 320 px
   case. Wide tables scroll inside their own labelled region, not the page. */
'use strict';
const { test, expect } = require('@playwright/test');
const { open, splitState } = require('../helpers/site.cjs');

const WIDTHS = [320, 375, 768, 1024, 1280];
const SPACING = '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }';

const overflow = page => page.evaluate(() => {
  const doc = document.documentElement;
  const issues = doc.scrollWidth > doc.clientWidth + 1 ? [`page ${doc.scrollWidth} > ${doc.clientWidth}`] : [];
  for (const el of document.querySelectorAll('main .btn, main .tile__value, main .rcard, main .field__label, main .esum__title')) {
    if (!el.checkVisibility()) continue;
    const s = getComputedStyle(el);
    if (s.overflow !== 'visible' && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)) issues.push('clipped ' + el.className);
  }
  return issues;
});

async function load(page, what) {
  if (what === 'fixture result') return splitState(page, 'result', { names: ['Alexandria-Rose', 'Bartholomew'], weights: [2, 1], total: '1,234,567.89' });
  return open(page, what);
}

for (const what of ['/dev/', 'fixture result', '/dev/guides/fixture-split-guide/']) {
  test(`no horizontal overflow or clipping: ${what}`, async ({ page }) => {
    await load(page, what);
    const found = {};
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      found[width] = await overflow(page);
    }
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    for (const width of [768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      found[`${width} text 200%`] = await overflow(page);
    }
    expect(Object.fromEntries(Object.entries(found).filter(([, v]) => v.length))).toEqual({});
  });

  test(`text spacing overrides keep content intact: ${what}`, async ({ page }) => {
    await load(page, what);
    await page.addStyleTag({ content: SPACING });
    const found = {};
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      found[width] = await overflow(page);
    }
    expect(Object.fromEntries(Object.entries(found).filter(([, v]) => v.length))).toEqual({});
  });
}

for (const width of [320, 1280]) {
  test(`focus is never obscured or off screen at ${width} px (fixture, result state)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await splitState(page, 'result');
    // Instant scrolling (as under reduced motion), so focus() has finished scrolling when measured.
    await page.addStyleTag({ content: 'html { scroll-behavior: auto !important; }' });
    const hidden = await page.evaluate(async () => {
      const out = [];
      const frame = () => new Promise(r => requestAnimationFrame(() => r()));
      const inView = r => !(r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth);
      const focusable = [...document.querySelectorAll('main a[href], main button, main input, main select, main textarea, main [tabindex]:not([tabindex="-1"])')]
        .filter(el => el.checkVisibility() && !el.disabled && el.getBoundingClientRect().width > 1);
      for (const el of focusable) {
        el.focus();
        if (document.activeElement !== el) continue;
        // WebKit scrolls a focused control into view asynchronously: wait for it to settle.
        for (let t = performance.now(); !inView(el.getBoundingClientRect()) && performance.now() - t < 2000;) await frame();
        await frame();
        const r = el.getBoundingClientRect();
        const name = el.id || el.getAttribute('aria-label') || el.textContent.trim().slice(0, 30) || el.tagName;
        if (!inView(r)) { out.push('off screen: ' + name); continue; }
        const x = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1);
        const y = Math.min(Math.max(r.top + Math.min(r.height / 2, 10), 0), innerHeight - 1);
        const top = document.elementFromPoint(x, y);
        const label = el.closest('label');
        if (top && !(el === top || el.contains(top) || top.contains(el) || (label && label.contains(top)))) out.push('covered: ' + name);
      }
      return out;
    });
    expect(hidden).toEqual([]);
  });
}
