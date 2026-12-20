// W04-P03 printable refinement: renders real browser-generated PDFs of pages/*.html
// with headless Chrome (the same print engine as "Print > Save as PDF"), checks each
// layout, then turns every PDF page into a PNG with the PDF renderer built into Windows.
// No dependencies. Prototype only.
// Usage: node render.mjs [path-to-chrome]     ONLY=rent-a4,bills-a4 node render.mjs
import { writeFileSync, readFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch } from './cdp.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const PDF = join(HERE, 'pdf'), PNG = join(HERE, 'png'), PREV = join(PNG, 'prev');
for (const d of [PDF, PNG, PREV]) mkdirSync(d, { recursive: true });

const PAPER = { a4: [210, 297], letter: [215.9, 279.4] }; // mm
const MARGIN = { portrait: [13, 13, 16], landscape: [10, 12, 14] }; // top, sides, bottom (print.css @page)
// name, page, paper, landscape, backgrounds, most pages allowed
const J = (name, page, paper, max, { land = false, bg = true } = {}) => ({ name, page, paper, land, bg, max });
const L = { land: true };
const ALL_JOBS = [
  // --- financial ---
  J('rent-a4', 'rent.html', 'a4', 1), J('rent-letter', 'rent.html', 'letter', 1), J('rent-ink-a4', 'rent-ink.html', 'a4', 1),
  J('rent-a4-no-backgrounds', 'rent.html', 'a4', 1, { bg: false }), J('rent-long-letter', 'rent-long.html', 'letter', 2),
  J('bills-a4', 'bills.html', 'a4', 1), J('bills-letter', 'bills.html', 'letter', 1), J('bills-ink-a4', 'bills-ink.html', 'a4', 1),
  J('bills-pct-a4', 'bills-pct.html', 'a4', 1), J('bills-long-letter', 'bills-long.html', 'letter', 2),
  J('settlement-a4', 'settlement.html', 'a4', 1), J('settlement-letter', 'settlement.html', 'letter', 1),
  J('settlement-ink-a4', 'settlement-ink.html', 'a4', 1), J('settlement-a4-no-backgrounds', 'settlement.html', 'a4', 1, { bg: false }),
  J('settlement-long-a4', 'settlement-long.html', 'a4', 3), J('settlement-long-letter', 'settlement-long.html', 'letter', 3),
  J('settlement-long-summary-a4', 'settlement-long-summary.html', 'a4', 1),
  // --- chore chart: directions A and B on identical data ---
  J('chores-a-a4', 'chores-a.html', 'a4', 4, L), J('chores-b-a4', 'chores-b.html', 'a4', 4, L),
  J('chores-a-letter', 'chores-a.html', 'letter', 4, L), J('chores-b-letter', 'chores-b.html', 'letter', 4, L),
  J('chores-a-ink-a4', 'chores-a-ink.html', 'a4', 4, L), J('chores-b-ink-a4', 'chores-b-ink.html', 'a4', 4, L),
  J('chores-b-a4-no-backgrounds', 'chores-b.html', 'a4', 4, { land: true, bg: false }),
  J('chores-long-a4', 'chores-long.html', 'a4', 4, L), J('chores-long-letter', 'chores-long.html', 'letter', 4, L),
  // --- cleaning schedule ---
  J('cleaning-overview-a4', 'cleaning-overview.html', 'a4', 1, L), J('cleaning-overview-letter', 'cleaning-overview.html', 'letter', 1, L),
  J('cleaning-overview-ink-a4', 'cleaning-overview-ink.html', 'a4', 1, L),
  J('cleaning-overview-a4-no-backgrounds', 'cleaning-overview.html', 'a4', 1, { land: true, bg: false }),
  J('cleaning-detail-a4', 'cleaning-detail.html', 'a4', 1, L), J('cleaning-detail-letter', 'cleaning-detail.html', 'letter', 1, L),
  J('cleaning-detail-ink-a4', 'cleaning-detail-ink.html', 'a4', 1, L),
  J('cleaning-long-overview-a4', 'cleaning-long-overview.html', 'a4', 2, L), J('cleaning-long-overview-letter', 'cleaning-long-overview.html', 'letter', 2, L),
  J('cleaning-long-detail-a4', 'cleaning-long-detail.html', 'a4', 2, L), J('cleaning-long-detail-letter', 'cleaning-long-detail.html', 'letter', 2, L),
  // --- checklist: directions A and B on identical data ---
  J('checklist-a-a4', 'checklist-a.html', 'a4', 1), J('checklist-b-a4', 'checklist-b.html', 'a4', 1),
  J('checklist-a-letter', 'checklist-a.html', 'letter', 1), J('checklist-b-letter', 'checklist-b.html', 'letter', 1),
  J('checklist-a-ink-a4', 'checklist-a-ink.html', 'a4', 1), J('checklist-b-ink-a4', 'checklist-b-ink.html', 'a4', 1),
  J('checklist-b-a4-no-backgrounds', 'checklist-b.html', 'a4', 1, { bg: false }),
  J('checklist-long-a4', 'checklist-long.html', 'a4', 2), J('checklist-long-letter', 'checklist-long.html', 'letter', 2)
];
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const JOBS = ONLY ? ALL_JOBS.filter(j => ONLY.some(o => j.name === o || j.name.startsWith(`${o}-`) || j.page === `${o}.html`)) : ALL_JOBS;

const mm2in = mm => mm / 25.4, mm2px = mm => mm * 96 / 25.4;
// Layout checks, run in the page with print styles and the real content width.
const CHECK = `(() => {
  const root = document.documentElement, wide = [];
  let minPt = 99, minEl = '';
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.nodeValue.trim()) continue;
    const el = n.parentElement; if (el.closest('svg') || el.closest('style')) continue;
    const pt = parseFloat(getComputedStyle(el).fontSize) * 0.75;
    if (pt < minPt) { minPt = pt; minEl = el.className || el.tagName; }
  }
  for (const text of document.querySelectorAll('svg text')) { // SVG labels scale with the page width
    const svg = text.ownerSVGElement, scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
    const pt = parseFloat(getComputedStyle(text).fontSize) * scale * 0.75;
    if (pt < minPt) { minPt = pt; minEl = 'svg text'; }
  }
  const limit = root.clientWidth + 0.5;
  for (const el of document.body.querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    if (r.width && r.right > limit) wide.push((el.className || el.tagName) + ' +' + Math.round(r.right - limit) + 'px');
  }
  const boxes = [...document.querySelectorAll('.cb')].map(b => b.getBoundingClientRect().width * 25.4 / 96);
  const flow = document.querySelector('main') ?? document.body; const last = document.querySelector('.week') ?? flow;
  const heightMm = Math.round((document.querySelector('.week') ? last.getBoundingClientRect().height : document.body.scrollHeight) * 25.4 / 96);
  return { heightMm, minPt: Math.round(minPt * 100) / 100, minEl: String(minEl), overflow: wide.slice(0, 5), minBoxMm: boxes.length ? Math.round(Math.min(...boxes) * 10) / 10 : null,
    text: document.body.innerText };
})()`;
// Must never appear on a printout (no promotion, no raw incomes on the bills pages).
const BANNED = [/app store/i, /google play/i, /free trial/i, /subscription/i, /download the app/i, /\bper year\b/i, /qr code/i];

const c = await launch(process.argv[2]);
const report = [];
for (const job of JOBS) {
  const url = pathToFileURL(join(HERE, 'pages', job.page)).href;
  const [pw, ph] = job.land ? [...PAPER[job.paper]].reverse() : PAPER[job.paper];
  const [, side] = MARGIN[job.land ? 'landscape' : 'portrait'];
  await c.send('Emulation.setEmulatedMedia', { media: 'print' });
  await c.send('Emulation.setDeviceMetricsOverride', { width: Math.round(mm2px(pw - side * 2)), height: 900, deviceScaleFactor: 1, mobile: false });
  await c.goto(url);
  const chk = await c.evaluate(CHECK);
  await c.send('Emulation.clearDeviceMetricsOverride');
  await c.send('Emulation.setEmulatedMedia', { media: '' });
  // "Background graphics" off: also neutralise print.css's print-color-adjust: exact, which
  // would otherwise make Chrome print the fills anyway. This is the honest worst case.
  if (!job.bg) await c.evaluate("document.head.insertAdjacentHTML('beforeend','<style>html,html *{-webkit-print-color-adjust:economy!important;print-color-adjust:economy!important}</style>'), true");
  const { data } = await c.send('Page.printToPDF', { paperWidth: mm2in(pw), paperHeight: mm2in(ph), landscape: false,
    printBackground: job.bg, preferCSSPageSize: false, marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0, displayHeaderFooter: false });
  const buf = Buffer.from(data, 'base64');
  writeFileSync(join(PDF, `${job.name}.pdf`), buf);
  const pages = (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  const problems = [];
  if (pages > job.max) problems.push(`${pages} pages (limit ${job.max})`);
  if (chk.minPt < 7.5) problems.push(`text ${chk.minPt}pt in ${chk.minEl}`);
  if (chk.overflow.length) problems.push(`overflow: ${chk.overflow.join(', ')}`);
  for (const re of BANNED) if (re.test(chk.text)) problems.push(`banned text ${re}`);
  if (job.page.startsWith('bills') && !job.page.includes('pct') && /% of household income/.test(chk.text)) problems.push('income percentage printed by default');
  report.push({ name: job.name, page: job.page, paper: job.paper, orientation: job.land ? 'landscape' : 'portrait', backgrounds: job.bg ? 'on' : 'off',
    pages, limit: job.max, flowMm: chk.heightMm, pageMm: Math.round(ph - MARGIN[job.land ? 'landscape' : 'portrait'][0] - MARGIN[job.land ? 'landscape' : 'portrait'][2]), minTextPt: chk.minPt, minBoxMm: chk.minBoxMm, kb: Math.round(buf.length / 1024), problems });
}
await c.close();

// ---------- page images (one PNG per PDF page) ----------
const raster = (pairs, width) => {
  if (!pairs.length) return;
  const listFile = join(HERE, '.raster-jobs.txt');
  writeFileSync(listFile, pairs.map(p => p.join('|')).join('\r\n'), 'utf8');
  try {
    execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(HERE, 'rasterize.ps1'), '-List', listFile, '-Width', String(width)], { stdio: ['ignore', 'ignore', 'inherit'] });
  } finally { rmSync(listFile, { force: true }); }
};
for (const job of JOBS) for (const f of readdirSync(PNG)) if (f.startsWith(`${job.name}-`) && /-\d+\.png$/.test(f) && f.replace(/-\d+\.png$/, '') === job.name) rmSync(join(PNG, f));
raster(JOBS.map(j => [join(PDF, `${j.name}.pdf`), join(PNG, j.name)]), 1000);
// The previous designs (../w04-print/pdf), rendered the same way for side-by-side comparison.
const OLD = join(HERE, '..', 'w04-print', 'pdf');
const prev = readdirSync(OLD).filter(f => f.endsWith('.pdf') && !existsSync(join(PREV, f.replace('.pdf', '-1.png'))));
raster(prev.map(f => [join(OLD, f), join(PREV, f.replace('.pdf', ''))]), 1000);

const MAN = join(PDF, 'manifest.json');
const before = ONLY && existsSync(MAN) ? JSON.parse(readFileSync(MAN, 'utf8')) : [];
const merged = ALL_JOBS.map(j => report.find(x => x.name === j.name) ?? before.find(x => x.name === j.name)).filter(Boolean);
writeFileSync(MAN, JSON.stringify(merged, null, 2));
console.table(report.map(({ name, pages, limit, flowMm, pageMm, minTextPt, minBoxMm, problems }) => ({ name, pages, limit, flowMm, pageMm, minTextPt, minBoxMm, problems: problems.join(' | ') || 'ok' })));
const bad = report.filter(r => r.problems.length);
console.log(bad.length ? `${bad.length} job(s) with problems` : `all ${report.length} jobs pass the automatic checks`);
