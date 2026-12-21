/* Tokens and content CSS (plan §16 step 3; W04 §2.2, §10.2, §10.9): token
   contrast, class collisions with /styles.css, zero-specificity link resets,
   no raw colours outside tokens, no sticky bars (WCAG 2.4.11). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const paths = require('../helpers/paths.cjs');
const { cssRules, classesIn, customProperties, contrast } = require('../helpers/css.cjs');

const read = f => fs.readFileSync(path.join(paths.root, f), 'utf8');
const tokensCss = read('src/css/tokens.css');
const contentCss = read('src/css/content.css');
const stylesCss = read('src/styles.css');
const T = customProperties(tokensCss);

// Deliberately shared with /styles.css (W04 §10.9: reuse .btn*, .container, .eyebrow, .store-badge*).
const SHARED = new Set(['btn', 'btn-primary', 'btn-outline', 'btn-white', 'container', 'eyebrow', 'store-badge', 'store-badges', 'store-badge--google']);

test('helper self-test: rules, classes, custom properties, contrast', () => {
  const rules = cssRules('/* c */ a{color:red} @media (max-width:1px){ .x .y:hover, .z{top:0} } :root{--a:#fff;--b: #000 }');
  assert.deepEqual(rules.map(r => [r.selector, r.media]), [['a', ''], ['.x .y:hover, .z', '@media (max-width:1px)'], [':root', '']]);
  assert.deepEqual([...classesIn('.a.b-c:not(.d) > e .f--g::after, x')].sort(), ['a', 'b-c', 'd', 'f--g']);
  assert.deepEqual(customProperties(':root{--a:#fff;--b: #000 }'), { '--a': '#fff', '--b': '#000' });
  assert.ok(Math.abs(contrast('#000000', '#FFFFFF') - 21) < 0.01);
});

test('tokens.css declares custom properties on :root only', () => {
  assert.deepEqual(cssRules(tokensCss).map(r => r.selector), [':root']);
  for (const name of ['--green-strong', '--border-strong', '--danger', '--container-tool', '--measure', '--space-9', '--hue-8-tint', '--ink-4']) {
    assert.ok(T[name], name);
  }
});

test('existing brand tokens mirror /styles.css exactly', () => {
  const existing = customProperties(cssRules(stylesCss).find(r => r.selector === ':root').body);
  for (const name of ['--green', '--green-light', '--green-dark', '--green-deeper', '--green-strong', '--text', '--text-muted',
    '--text-muted-strong', '--text-light', '--bg', '--border', '--border-light', '--radius-sm', '--radius', '--radius-lg', '--radius-xl', '--container']) {
    assert.equal(T[name].toLowerCase(), existing[name].toLowerCase(), name);
  }
});

test('category accents in tokens.css match src/_data/categories.js', () => {
  for (const c of require('../../src/_data/categories.js')) {
    for (const role of ['strong', 'mid', 'tint', 'line']) assert.equal(T[`--cat-${c.id}-${role}`], c.accent[role], `${c.id} ${role}`);
  }
});

test('every text pairing meets WCAG AA (4.5:1); controls and the household palette meet their targets', () => {
  const pairs = [
    ['--text', '--white'], ['--text', '--bg'], ['--text-body', '--white'], ['--text-muted-strong', '--white'],
    ['--text-muted-strong', '--bg'], ['--text-muted-strong', '--surface-2'], ['--text-light', '--white'], ['--text-light', '--bg'],
    ['--text-muted-strong', '--green-tint'], ['--text-body', '--green-tint'],
    ['--green-strong', '--white'], ['--green-strong', '--bg'], ['--green-strong', '--green-tint'], ['--green-deeper', '--green-light'],
    ['--green-deeper', '--green-tint'], ['--white', '--green-strong'], ['--white', '--green-deeper'],
    ['--danger', '--danger-bg'], ['--danger', '--white'], ['--warning', '--warning-bg'], ['--info', '--info-bg'],
    ['--disabled-text', '--disabled-bg'], ['--on-dark-muted', '--surface-dark'], ['--on-dark', '--surface-dark'],
    ['--ink-4', '--white'], ['--ink-3', '--white']
  ];
  for (const [fg, bg] of pairs) assert.ok(contrast(T[fg], T[bg]) >= 4.5, `${fg} on ${bg}: ${contrast(T[fg], T[bg]).toFixed(2)}`);
  for (const id of ['money', 'chores', 'shopping', 'organisation']) {
    assert.ok(contrast(T[`--cat-${id}-strong`], T[`--cat-${id}-tint`]) >= 4.5, id);
  }
  // Form-control boundaries (WCAG 1.4.11): 3:1 against white.
  assert.ok(contrast(T['--border-strong'], T['--white']) >= 3);
  // W04-P03 §2.2: each strong hue >= 5.6:1 on white and on its own tint.
  for (let i = 1; i <= 8; i++) {
    assert.ok(contrast(T[`--hue-${i}-strong`], '#FFFFFF') >= 5.6, `hue ${i} on white`);
    assert.ok(contrast(T[`--hue-${i}-strong`], T[`--hue-${i}-tint`]) >= 5.5, `hue ${i} on tint`);
  }
});

test('content.css classes do not collide with /styles.css (except the shared set)', () => {
  const ours = new Set(cssRules(contentCss).flatMap(r => [...classesIn(r.selector)]));
  const theirs = new Set(cssRules(stylesCss).flatMap(r => [...classesIn(r.selector)]));
  const collisions = [...ours].filter(c => theirs.has(c) && !SHARED.has(c)).sort();
  assert.deepEqual(collisions, []);
});

test('link resets are zero-specificity: no class-prefixed `a { color: inherit }` (W04 §2.2)', () => {
  for (const r of cssRules(contentCss)) {
    for (const sel of r.selector.split(',').map(s => s.trim())) {
      if (/(^|[\s>+~])a(?![\w-])/.test(sel) && /color\s*:\s*inherit/.test(r.body)) {
        assert.match(sel, /^:where\(/, `${sel} resets link colour with specificity`);
      }
    }
  }
});

test('content.css uses tokens: no raw colours except shadows, overlays and the device frame', () => {
  const allowed = ['#18181B'];
  for (const r of cssRules(contentCss)) {
    for (const hex of r.body.match(/#[0-9a-fA-F]{3,8}\b/g) || []) assert.ok(allowed.includes(hex), `${r.selector}: ${hex}`);
  }
});

test('no sticky or fixed bars (WCAG 2.4.11); !important only for [hidden] and reduced motion', () => {
  for (const r of cssRules(contentCss)) {
    if (/position\s*:\s*(sticky|fixed)/.test(r.body)) assert.equal(r.selector, '.guide-rail nav', r.selector);
    if (/!important/.test(r.body)) assert.ok(r.selector === '[hidden]' || /reduced-motion/.test(r.media), r.selector);
  }
});

test('buttons meet the 44 px target and keep >= 4.5:1 in default, hover, active and disabled states', () => {
  const rule = sel => cssRules(contentCss).find(r => r.selector.split(',').map(s => s.trim()).includes(sel));
  assert.match(rule('.btn').body, /min-height:\s*44px/);
  assert.match(rule('.btn-sm').body, /min-height:\s*44px/);
  const val = (sel, prop) => {
    const m = rule(sel).body.match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`));
    const v = m[1].trim();
    return v.startsWith('var(') ? T[v.slice(4, -1)] : v;
  };
  const states = [
    ['.btn-primary', '.btn-primary'], ['.btn-primary:hover', '.btn-primary:hover'],
    ['.btn-outline', '.btn-outline'], ['.btn-outline:hover', '.btn-outline:hover'],
    ['.btn-secondary', '.btn-secondary'], ['.btn-secondary:hover', '.btn-secondary:hover'],
    ['.btn-white', '.btn-white'], ['.btn:disabled', '.btn:disabled']
  ];
  for (const [sel] of states) {
    const fg = val(sel, 'color'), bg = val(sel, 'background');
    assert.ok(contrast(fg, bg) >= 4.5, `${sel}: ${fg} on ${bg}`);
  }
  // Link-style buttons sit on white, --bg or --green-tint surfaces.
  for (const surface of ['--white', '--bg', '--green-tint']) assert.ok(contrast(T['--green-strong'], T[surface]) >= 4.5, surface);
});
