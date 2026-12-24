#!/usr/bin/env node
/* Consolidated visual review of the six financial tools (local only), in the
   format of Codex's household review: interfaces, populated results, colour and
   ink printables, complex examples, contextual promotion, D-9 wording, D-10
   limits. Never published.
     node scripts/review-packs/money.cjs [--skip-evidence]
   Needs: the gallery site on http://127.0.0.1:4310 (rehearsal build) and the
   heavy-run lock for the evidence step (port 4301). */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const REPO = path.resolve(__dirname, '..', '..');
const { chromium } = require(path.join(REPO, 'node_modules', '@playwright', 'test'));
const { fontResponse } = require(path.join(REPO, 'tests', 'e2e', 'helpers', 'site.cjs'));
const bridge = require(path.join(REPO, 'src', '_data', 'bridge.js'));
const nav = require(path.join(REPO, 'src', '_data', 'nav.js'));

const SITE = 'http://127.0.0.1:4310';
const WORK = path.join(REPO, '.local', 'review-packs');
const EV = path.join(WORK, 'evidence');
const IMG = path.join(WORK, 'img');
const OUT = path.join(REPO, '.local', 'output', 'pdf', 'Equalize-financial-tools-visual-review.pdf');
const rev = spawnSync('git', ['rev-parse', '--short=10', 'HEAD'], { cwd: REPO, encoding: 'utf8' }).stdout.trim();

const FLAG_PCT = 'App Store text says "split costs equally or create custom splits"; it does not mention percentages. Confirm in the app, or drop "by percentage".';
const TOOLS = [
  { slug: 'split-bills-by-income', name: 'Income-based bill splitter', key: 'bill-split', status: 'Approved (wave 1 bank)', flag: FLAG_PCT,
    purpose: 'Splits shared bills in proportion to each person\u2019s income, alongside an equal split for comparison.',
    rep: ['household', 'Two people, seven monthly bills (the approved W04 print example)'], repPrint: 'household',
    complex: ['long', 'Four people, twelve bills'], complexPrint: 'long', extraPrint: 'max',
    d10: [['Two to three people, normal bills (with or without incomes printed)', 1], ['Four people, twelve bills', 2], ['20 people, 100 bills (the input limits)', 24]] },
  { slug: 'shared-expense-splitter', name: 'Split expenses calculator', key: 'expense-split', status: 'Approved (wave 1 bank)',
    purpose: 'Works out who owes whom after a trip or a month of shared spending, with the fewest payments.',
    rep: ['trip', 'Eight expenses, four people, two shared by some only (W04 example)'], repPrint: 'trip',
    complex: ['long', '46 expenses, five people'], complexPrint: 'long',
    d10: [['Up to about ten expenses, with or without shares printed', 1], ['46 expenses with the full expense appendix', 3], ['46 expenses without the appendix', 1]] },
  { slug: 'rent-split-calculator', name: 'Rent split calculator', key: 'rent-split', status: 'Approved (wave 1, live copy)',
    purpose: 'Splits rent equally, by income or by room size, with the leftover penny shown.',
    rep: ['weekly', 'Weekly rent split by monthly take-home income, three people'], repPrint: 'income',
    complex: ['long', 'Room-size split, six people in five bedrooms'], complexPrint: 'room-long',
    d10: [['Equal, income or room split, up to five people', 1], ['Room split, six people in five bedrooms', 2]] },
  { slug: 'household-bills-calculator', name: 'Household bills calculator', key: 'household-bills', status: 'Proposed (D-9)',
    proposed: ['You know what your bills cost. Want to share them fairly?', 'Log shared bills in Equalize and split them equally or with a custom split.'],
    purpose: 'Converts bills on any schedule into weekly, monthly and yearly totals.',
    rep: ['mixed', 'Ten bills on five different schedules'], repPrint: 'mixed',
    complex: ['long', '40 bills'], complexPrint: 'long', extraPrint: 'max',
    d10: [['Up to 10 bills', 1], ['40 bills', 2], ['100 bills (the input limit)', 5]] },
  { slug: 'grocery-budget-calculator', name: 'Grocery budget calculator', key: 'grocery-budget', status: 'Proposed (D-9)',
    proposed: ['Your grocery budget is ready. Want to share the shopping too?', 'Keep a shared shopping list in Equalize and log what you spend on groceries, so everyone can see who has contributed what.'],
    purpose: 'Sets a weekly, monthly or payday grocery budget, split by category, with spending against it.',
    rep: ['family', 'Monthly \u00a3520 by percentage, with spending and a daily amount'], repPrint: 'family',
    complex: ['long', 'Twelve categories, custom dates, over budget, note and spending log'], complexPrint: 'long',
    d10: [['Any normal budget, including over budget and the planning note', 1], ['Twelve categories with note and spending log (maximum)', 2]] },
  { slug: 'monthly-bill-tracker', name: 'Monthly bill tracker', key: 'bill-tracker', status: 'Proposed (D-9)',
    proposed: ['Your bills are scheduled. Want to share them fairly too?', 'Log recurring bills in Equalize and see what everyone has contributed and who owes what.'],
    purpose: 'Lays out a month of bill due dates as an agenda and a printable calendar, with paid ticks on the page.',
    rep: ['household', 'Six bills in January 2027, Monday weeks'], repPrint: 'calendar',
    complex: ['dense', 'Dense six-week month: crowded days'], complexPrint: 'dense-both', extraPrint: 'calendar-max',
    d10: [['Month calendar or agenda, normal month', 1], ['Calendar and agenda together', 2], ['Dense month: calendar / both', '2 / 4'], ['100 bills: calendar / both', '8 / 16']] }
];

const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rel = p => path.relative(WORK, p).split(path.sep).join('/');
const counts = slug => {
  const out = {};
  const md = path.join(EV, slug, 'index.md');
  if (!fs.existsSync(md)) return out;
  for (const line of fs.readFileSync(md, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\| (print-(.+)-(a4|letter)-(colour|ink)\.pdf) \| ([^|]*) \| (\d+) pages? \|$/);
    if (m) (out[m[2]] = out[m[2]] || { what: m[5].split(';')[0].trim() })[`${m[3]}-${m[4]}`] = Number(m[6]);
  }
  return out;
};

async function evidence() {
  fs.rmSync(EV, { recursive: true, force: true });
  for (const t of TOOLS) {
    console.log('evidence:', t.slug);
    const r = spawnSync(process.execPath, ['scripts/review-evidence.cjs', t.slug, '--out', path.relative(REPO, path.join(EV, t.slug))],
      { cwd: REPO, stdio: 'inherit', env: { ...process.env, EQUALIZE_EVIDENCE_PORT: '4301' } });
    if (r.status !== 0) throw new Error('evidence failed: ' + t.slug);
    fs.rmSync(path.join(EV, t.slug, '_site'), { recursive: true, force: true });
  }
}

async function capture(browser) {
  fs.rmSync(IMG, { recursive: true, force: true });
  fs.mkdirSync(IMG, { recursive: true });
  const open = async (url, width, height) => {
    const page = await browser.newPage({ viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London', colorScheme: 'light', deviceScaleFactor: 1.5 });
    await page.route(/^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//, r => { const x = fontResponse(r.request().url()); return x ? r.fulfill(x) : r.abort(); });
    await page.goto(SITE + url, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    return page;
  };
  const shot = async (target, name) => { const file = path.join(IMG, name + '.jpg'); await target.screenshot({ path: file, type: 'jpeg', quality: 82, animations: 'disabled' }); return file; };
  // The top of an element (its summary and first table), trimmed to its content width.
  const topShot = async (page, selector, maxH, name) => {
    const box = await page.evaluate(sel => {
      const el = document.querySelector(sel); const r = el.getBoundingClientRect();
      let right = r.left;
      for (const c of el.querySelectorAll('*')) { const b = c.getBoundingClientRect(); if (b.width && b.height && b.top - r.top < 1400) right = Math.max(right, b.right); }
      return { x: r.left + scrollX, y: r.top + scrollY, width: Math.min(r.width, right - r.left + 8), height: r.height };
    }, selector);
    const file = path.join(IMG, name + '.jpg');
    await page.screenshot({ path: file, type: 'jpeg', quality: 82, fullPage: true, animations: 'disabled', clip: { x: box.x, y: box.y, width: box.width, height: Math.min(box.height, maxH) } });
    return file;
  };
  const imagesReady = page => page.evaluate(async () => {
    for (const img of document.querySelectorAll('.appsec__phone img')) {
      img.scrollIntoView({ block: 'center' });
      const t0 = performance.now();
      while (!(img.complete && img.naturalWidth > 0) && performance.now() - t0 < 10000) await new Promise(r => setTimeout(r, 50));
      await img.decode().catch(() => {});
      if (!(img.naturalWidth > 0)) throw new Error('phone image did not load');
    }
    scrollTo(0, 0);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  for (const t of TOOLS) {
    const tool = require(path.join(REPO, 'tests', 'e2e', 'tools', `${t.slug}.scenarios.cjs`));
    const url = `/tools/${t.slug}/`;
    const calc = async (page, scenario) => { await tool.fill(page, scenario); await page.click('#workspace button[type="submit"]'); await page.locator('#result').waitFor({ state: 'visible' }); };
    t.img = {};
    let page = await open(url, 1280, 900); t.img.desk = await shot(page, `${t.slug}-desk`); await page.close();
    page = await open(url, 390, 844); t.img.mob = await shot(page, `${t.slug}-mob`); await page.close();
    page = await open(url, 1280, 900); await calc(page, t.rep[0]); t.img.res = await topShot(page, '#result', 1000, `${t.slug}-res`);
    // Promotion after the result. Proposed copy is previewed in this document only.
    if (t.proposed) await page.evaluate(([h, e, closing]) => {
      const b = document.querySelector('[data-region="bridge"]');
      b.querySelector('.bridge__title').textContent = h;
      b.querySelector('p').textContent = e + ' ' + closing;
    }, [...t.proposed, bridge['rent-split'].closing]);
    t.img.bridge = await shot(page.locator('[data-region="bridge"]'), `${t.slug}-bridge`);
    await imagesReady(page);
    t.img.app = await shot(page.locator('#get-equalize'), `${t.slug}-app`);
    t.bridgeShown = await page.locator('[data-region="bridge"] .bridge__title').textContent();
    await page.close();
    page = await open(url, 390, 844); await calc(page, t.rep[0]); t.img.resMob = await topShot(page, '#result', 1500, `${t.slug}-res-mob`); await page.close();
    page = await open(url, 1280, 900); await calc(page, t.complex[0]); t.img.cx = await topShot(page, '#result', 1100, `${t.slug}-cx`); await page.close();
    console.log('captured:', t.slug);
  }
}

// PDF pages as images through Chromium's own PDF viewer (new headless).
async function rasterise() {
  const browser = await chromium.launch({ channel: 'chromium' });
  const page = await browser.newPage({ viewport: { width: 760, height: 1040 } });
  // Page shapes in file order (Chromium writes pages in order): landscape pages get a landscape viewport.
  const shapes = pdf => [...fs.readFileSync(pdf, 'latin1').matchAll(/\/MediaBox\s*\[\s*[\d.]+\s+[\d.]+\s+([\d.]+)\s+([\d.]+)/g)].map(m => Number(m[1]) > Number(m[2]));
  const one = async (pdf, n, name) => {
    const wide = shapes(pdf)[n - 1];
    await page.setViewportSize(wide ? { width: 1040, height: 760 } : { width: 760, height: 1040 });
    await page.goto('about:blank'); // a hash-only change keeps the old page
    await page.goto('file:///' + pdf.replace(/\\/g, '/') + `#toolbar=0&navpanes=0&view=Fit&page=${n}`);
    await page.waitForTimeout(1800);
    const file = path.join(IMG, name + '.jpg');
    await page.screenshot({ path: file, type: 'jpeg', quality: 85 });
    return file;
  };
  for (const t of TOOLS) {
    const pdf = (name, mode) => path.join(EV, t.slug, `print-${name}-a4-${mode}.pdf`);
    t.counts = counts(t.slug);
    t.pg = {
      colour: await one(pdf(t.repPrint, 'colour'), 1, `${t.slug}-p-colour`),
      ink: await one(pdf(t.repPrint, 'ink'), 1, `${t.slug}-p-ink`),
      cx1: await one(pdf(t.complexPrint, 'colour'), 1, `${t.slug}-p-cx1`),
      cx2: (t.counts[t.complexPrint] || {})['a4-colour'] > 1 ? await one(pdf(t.complexPrint, 'ink'), 2, `${t.slug}-p-cx2`) : null
    };
  }
  await browser.close();
}

function html() {
  const pc = (t, name) => { const c = t.counts[name] || {}; return `${c['a4-colour'] ?? '?'} / ${c['letter-colour'] ?? '?'}${c['a4-ink'] !== c['a4-colour'] || c['letter-ink'] !== c['letter-colour'] ? ` (ink ${c['a4-ink']} / ${c['letter-ink']})` : ''}`; };
  const fig = (src, cap, cls = '') => `<figure class="${cls}"><img src="${rel(src)}" alt=""><figcaption>${esc(cap)}</figcaption></figure>`;
  const copyFor = t => (t.proposed ? { heading: t.proposed[0], explanation: t.proposed[1] } : bridge[t.key]);
  const d9rows = TOOLS.map(t => { const c = copyFor(t); return `<tr><td><b>${esc(t.name)}</b></td><td>${esc(t.status)}</td><td>${esc(c.heading)}</td><td>${esc(c.explanation)}${t.flag ? `<div class="flag">Check: ${esc(t.flag)}</div>` : ''}</td><td>${esc(appScreen(t.slug))}</td></tr>`; }).join('');
  const d10rows = TOOLS.map(t => t.d10.map(([c, n], i) => `<tr>${i === 0 ? `<td rowspan="${t.d10.length}"><b>${esc(t.name)}</b></td>` : ''}<td>${esc(c)}</td><td class="num">${esc(n)}</td></tr>`).join('')).join('');
  const sections = TOOLS.map((t, i) => `
<section class="tool"><p class="kicker">Financial tool ${i + 1} of 6</p><h2>${esc(t.name)}</h2><p class="lede">${esc(t.purpose)}</p>
<h3>Interface</h3><div class="row">${fig(t.img.desk, 'Desktop, 1280 px, first screen', 'desk')}${fig(t.img.mob, 'Mobile, 390 px, first screen', 'mob')}</div></section>
<section class="tool cont"><h3>${esc(t.name)}: representative result</h3><p class="cap">${esc(t.rep[1])}</p><div class="row">${fig(t.img.res, 'Desktop result (top of the result)', 'res')}${fig(t.img.resMob, 'Mobile result (top of the result)', 'resmob')}</div></section>
<section class="tool cont"><h3>${esc(t.name)}: printables</h3><p class="cap">${esc((t.counts[t.repPrint] || {}).what || t.rep[1])}. A4 shown; pages A4 / Letter: ${pc(t, t.repPrint)}.</p>
<div class="row">${fig(t.pg.colour, 'Colour, page 1 (A4)', 'sheet')}${fig(t.pg.ink, 'Ink-saving, page 1 (A4)', 'sheet')}</div>
<table class="counts"><thead><tr><th>Printable</th><th>Pages A4 / Letter</th></tr></thead><tbody>${Object.entries(t.counts).map(([k, c]) => `<tr><td>${esc(c.what)}</td><td class="num">${pc(t, k)}</td></tr>`).join('')}</tbody></table></section>
<section class="tool cont"><h3>${esc(t.name)}: complex example</h3><p class="cap">${esc(t.complex[1])}. Pages A4 / Letter: ${pc(t, t.complexPrint)}${t.extraPrint ? `; limit case (${esc((t.counts[t.extraPrint] || {}).what || t.extraPrint)}): ${pc(t, t.extraPrint)}` : ''}.</p>
<div class="row">${fig(t.img.cx, 'Desktop result (top)', 'cx')}${fig(t.pg.cx1, 'Colour, page 1 (A4)', 'sheet')}${t.pg.cx2 ? fig(t.pg.cx2, 'Ink-saving, page 2 (A4)', 'sheet') : ''}</div></section>
<section class="tool cont"><h3>${esc(t.name)}: contextual promotion</h3>
<p class="cap">Shown only after a result, never printed. ${t.proposed ? '<b>Proposed D-9 wording, previewed in this document only</b>; the page still uses interim copy.' : 'Current approved wording.'} App section: money variant, screen "${esc(appScreen(t.slug))}".</p>
${fig(t.img.bridge, 'After the result', 'bridge')}${fig(t.img.app, 'End-of-page app section', 'app')}</section>`).join('');
  return `<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><title>Equalize financial tools: visual review</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap">
<style>
@page { size: A4 landscape; margin: 11mm 12mm 13mm; @bottom-left { content: "Equalize · financial tools · visual review · ${rev}"; font: 500 7pt Inter, sans-serif; color: #667; } @bottom-right { content: counter(page) " / " counter(pages); font: 500 7pt Inter, sans-serif; color: #667; } }
* { box-sizing: border-box; } body { margin: 0; font: 9.5pt/1.45 Inter, system-ui, sans-serif; color: #17212b; }
h1 { font-size: 26pt; letter-spacing: -.03em; margin: 0 0 3mm; } h2 { font-size: 18pt; letter-spacing: -.02em; margin: 0 0 1mm; } h3 { font-size: 11.5pt; margin: 0 0 1.5mm; }
.kicker { text-transform: uppercase; letter-spacing: .12em; font-size: 7.5pt; font-weight: 700; color: #1d6b55; margin: 0 0 1mm; }
.lede { color: #45535f; margin: 0 0 3mm; } .cap { color: #45535f; margin: 0 0 3mm; font-size: 8.8pt; }
section { break-before: page; } section.first { break-before: auto; }
.row { display: flex; gap: 6mm; align-items: flex-start; } figure { margin: 0; } figcaption { font-size: 7.8pt; color: #5b6772; margin-top: 1mm; }
img { display: block; border: .5pt solid #cfd8de; background: #fff; object-fit: contain; object-position: top left; }
.desk img { width: 190mm; max-height: 150mm; } .mob img { width: 66mm; max-height: 150mm; }
.res img { max-width: 170mm; max-height: 158mm; width: auto; } .resmob img { max-width: 75mm; max-height: 158mm; width: auto; }
.cx img { max-width: 120mm; max-height: 150mm; width: auto; } .sheet img { max-width: 125mm; max-height: 140mm; width: auto; border-color: #9aa5ad; }
.bridge img { width: 230mm; max-height: 45mm; margin-bottom: 4mm; } .app img { width: 230mm; max-height: 95mm; }
table { border-collapse: collapse; width: 100%; font-size: 8.4pt; } th, td { text-align: left; vertical-align: top; padding: 1.3mm 2mm; border-bottom: .5pt solid #d6dde3; } thead th { background: #eef4f1; }
.num { text-align: right; white-space: nowrap; } .counts { width: auto; min-width: 140mm; margin-top: 3mm; }
.flag { margin-top: 1mm; color: #8a4b00; font-size: 7.8pt; } .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6mm; align-items: start; }
.note { background: #f3f7f5; border: .6pt solid #c9d8d0; border-radius: 2mm; padding: 2.5mm 3.5mm; font-size: 8.6pt; }
</style></head><body>
<section class="first"><p class="kicker">Equalize · W07 · local review, not published</p><h1>Six financial tools: visual review</h1>
<p class="lede">Integrated development branch ${rev}, release-rehearsal build (preview pages shown as released), production font (Inter). Same format as the household review: interface, a populated result, colour and ink-saving printables, a complex example and the contextual promotion for each tool, then the proposed D-9 wording and D-10 page limits.</p>
<div class="grid2"><div><h3>Contents</h3><ol>${TOOLS.map(t => `<li>${esc(t.name)}</li>`).join('')}</ol><p>Followed by D-9 wording, D-10 page limits and open checks.</p></div>
<div class="note"><b>How this was made.</b> Screens captured in Chromium at 1280 and 390 px from the local rehearsal build. Printables are Chromium PDFs (A4 and US Letter, colour and ink-saving) from <code>scripts/review-evidence.cjs</code>, shown here as page images. PDF page counts do not certify physical output: paper samples, Firefox and Safari print dialogues, NVDA and VoiceOver remain open. Nothing here is published, and analytics are off.</div></div></section>
${sections}
<section><p class="kicker">Decision</p><h2>D-9: contextual promotion wording</h2><p class="lede">Each line is shown after a result with the shared closing "${esc(bridge['rent-split'].closing)}", the free-tool reassurance and "${esc(bridge['rent-split'].action)}". Claims are checked against the App Store description (\u201cCreate shared shopping lists\u201d, \u201cRecord shared and separate expenses\u201d, \u201cSplit costs equally or create custom splits\u201d, \u201cTrack household expenses, see what everyone has contributed and understand who owes what\u201d, \u201cKeep track of recurring expenses and settlements\u201d) and the shared shopping list you confirmed.</p>
<table><thead><tr><th>Tool</th><th>Status</th><th>Heading</th><th>Explanation</th><th>App screen</th></tr></thead><tbody>${d9rows}</tbody></table>
<p class="cap" style="margin-top:3mm">End-of-page app section on all six (money variant): \u201c${esc(nav.appSection.money.heading)}\u201d \u2014 ${nav.appSection.money.points.map(esc).join(' \u00b7 ')}. <span class="flag">Check: its first point also says \u201cby percentage\u201d.</span></p></section>
<section><p class="kicker">Decision</p><h2>D-10: printable page limits</h2><p class="lede">Proposed limits for A4 and US Letter, colour and ink-saving. Each is enforced by the tool's browser tests, measured in Inter. Observed counts are in each tool's printables table.</p>
<table style="width:auto;min-width:200mm"><thead><tr><th>Tool</th><th>Case</th><th>Limit (pages)</th></tr></thead><tbody>${d10rows}</tbody></table></section>
</body></html>`;
}
const appScreen = slug => {
  const id = { 'split-bills-by-income': 'bill-split', 'shared-expense-splitter': 'expense-split', 'rent-split-calculator': 'rent-split', 'household-bills-calculator': 'household-bills', 'grocery-budget-calculator': 'grocery-budget', 'monthly-bill-tracker': 'bill-tracker' }[slug];
  return nav.appPhones.images[nav.appPhones.tools[id] || nav.appPhones.categories.money][0];
};

(async () => {
  if (!process.argv.includes('--skip-evidence')) await evidence();
  const browser = await chromium.launch();
  await capture(browser);
  await browser.close();
  await rasterise();
  const file = path.join(WORK, 'money.html');
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(file, html());
  const b2 = await chromium.launch();
  const page = await b2.newPage();
  await page.route(/^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//, r => { const x = fontResponse(r.request().url()); return x ? r.fulfill(x) : r.abort(); });
  await page.goto('file:///' + file.replace(/\\/g, '/'), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const pdf = await page.pdf({ path: OUT, printBackground: true, preferCSSPageSize: true });
  await b2.close();
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g) || []).length;
  console.log(`review: ${pages} pages, ${(pdf.length / 1048576).toFixed(1)} MB → ${path.relative(REPO, OUT)}`);
})().catch(e => { console.error(e); process.exit(1); });
