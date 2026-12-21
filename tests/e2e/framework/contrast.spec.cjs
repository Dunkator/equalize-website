/* Button contrast states (W04 2.2; plan §14.2), Chromium only (states are
   forced through the DevTools protocol): every button variant in the gallery,
   as <button> and <a>, in default, hover, focus-visible, active and disabled
   states, has text contrast ≥ 4.5:1 against its effective background, and
   focus-visible draws an outline ≥ 3:1 against the surface behind it. */
'use strict';
const { test, expect } = require('@playwright/test');
const { open } = require('../helpers/site.cjs');

test.skip(({ browserName }) => browserName !== 'chromium', 'pseudo-states are forced through CDP');

const STATES = { default: [], hover: ['hover'], 'focus-visible': ['focus', 'focus-visible'], active: ['active', 'hover'] };

const measure = (el, which) => {
  const rgba = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const over = (top, under) => { const a = top[3]; return [0, 1, 2].map(i => top[i] * a + under[i] * (1 - a)).concat(1); };
  const surface = start => {
    const chain = [];
    for (let n = start; n; n = n.parentElement) chain.push(rgba(getComputedStyle(n).backgroundColor) || [0, 0, 0, 0]);
    return chain.reverse().reduce((under, c) => over(c, under), [255, 255, 255, 1]);
  };
  const lum = c => { const [r, g, b] = c.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const s = getComputedStyle(el);
  const bg = surface(el);
  const fg = over(rgba(s.color), bg);
  const result = { text: ratio(fg, bg) };
  if (which === 'focus-visible') {
    const behind = surface(el.parentElement);
    result.outline = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 ? ratio(over(rgba(s.outlineColor), behind), behind) : 0;
  }
  return result;
};

test('every button variant and state meets text contrast; focus-visible outline ≥ 3:1', async ({ page }) => {
  await open(page, '/dev/');
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
  const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: 'main .btn' });
  const buttons = page.locator('main .btn');
  expect(await buttons.count()).toBe(nodeIds.length);
  const seen = new Set();
  const failures = [];
  for (const [i, nodeId] of nodeIds.entries()) {
    const button = buttons.nth(i);
    const info = await button.evaluate(el => ({ tag: el.tagName.toLowerCase(), cls: el.className, disabled: el.matches(':disabled'), label: el.textContent.trim() }));
    seen.add(`${info.tag}.${info.cls.split(' ').filter(c => c.startsWith('btn-') && c !== 'btn-sm').join('.')}${info.disabled ? ':disabled' : ''}`);
    for (const [state, forced] of Object.entries(info.disabled ? { disabled: [] } : STATES)) {
      await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: forced });
      const m = await button.evaluate(measure, state);
      if (m.text < 4.5) failures.push(`${info.label} (${info.tag}) ${state}: text ${m.text.toFixed(2)}:1`);
      if (state === 'focus-visible' && m.outline < 3) failures.push(`${info.label} (${info.tag}) focus-visible: outline ${m.outline.toFixed(2)}:1`);
    }
    await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] });
  }
  expect(failures).toEqual([]);
  for (const v of ['button.btn-primary', 'button.btn-secondary', 'button.btn-outline', 'button.btn-link', 'a.btn-primary', 'a.btn-secondary', 'a.btn-outline', 'a.btn-link', 'button.btn-primary:disabled', 'button.btn-secondary:disabled']) {
    expect(seen, v).toContain(v);
  }
});
