// W04-P03 printable refinement: checks the palette in print.css against WCAG contrast.
// Every "strong" colour is used for text, icons and checkbox outlines, so it must reach
// 4.5:1 on white paper and on its own tint. Prototype only.  Usage: node palette-check.mjs
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const css = readFileSync(new URL('./print.css', import.meta.url), 'utf8');
const root = css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {')));
export const tokens = Object.fromEntries([...root.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)].map(m => [m[1], m[2]]));
export const HUES = ['sage', 'blue', 'peach', 'lav', 'teal', 'butter', 'rose', 'slate'];
export const HUE_NAMES = { sage: 'Sage green', blue: 'Powder blue', peach: 'Warm peach', lav: 'Soft lavender', teal: 'Muted teal', butter: 'Butter yellow', rose: 'Dusty rose', slate: 'Slate' };

const lum = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

export function palette() {
  const white = '#FFFFFF';
  const hues = HUES.map(h => {
    const s = tokens[`${h}-s`], t = tokens[`${h}-t`];
    return { hue: h, name: HUE_NAMES[h], s, m: tokens[`${h}-m`], l: tokens[`${h}-l`], t,
      onWhite: contrast(s, white), onTint: contrast(s, t), inkOnTint: contrast(tokens.ink, t) };
  });
  const text = [
    ['Body text (ink) on white', tokens.ink, white], ['Secondary text (ink-2) on white', tokens['ink-2'], white],
    ['Captions (ink-3) on white', tokens['ink-3'], white], ['Fine print (ink-4) on white', tokens['ink-4'], white],
    ['Captions (ink-3) on the weekend tint', tokens['ink-3'], tokens.weekend], ['Fine print (ink-4) on the table-head wash', tokens['ink-4'], tokens.wash],
    ['Weekend label (butter strong) on the weekend tint', tokens['butter-s'], tokens.weekend],
    ['Ink-saving text (#1F2937) on white', '#1F2937', white], ['Ink-saving fine print (#4B5563) on white', '#4B5563', white]
  ].map(([label, fg, bg]) => ({ label, fg, bg, ratio: contrast(fg, bg) }));
  return { hues, text };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const p = palette();
  console.table(p.hues.map(h => ({ hue: h.name, strong: h.s, 'on white': h.onWhite.toFixed(2), 'on its tint': h.onTint.toFixed(2), 'ink on tint': h.inkOnTint.toFixed(2) })));
  console.table(p.text.map(t => ({ use: t.label, ratio: t.ratio.toFixed(2) })));
  const bad = [...p.hues.filter(h => h.onWhite < 4.5 || h.onTint < 4.5).map(h => h.name), ...p.text.filter(t => t.ratio < 4.5).map(t => t.label)];
  console.log(bad.length ? `BELOW 4.5:1: ${bad.join('; ')}` : 'every text colour reaches at least 4.5:1');
  process.exitCode = bad.length ? 1 : 0;
}
