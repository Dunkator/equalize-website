#!/usr/bin/env node
/* Founder review evidence for one tool: real-browser screenshots and the
   printable PDFs, generated from the tool's shared scenario file
   (tests/e2e/tools/<slug>.scenarios.cjs, which must export URL, SCENARIOS,
   fill and EVIDENCE). Local only; nothing is uploaded.

     node scripts/review-evidence.cjs <slug> [--out <dir>]

   It makes its own release-rehearsal build (EQUALIZE_REHEARSE=1: preview
   pages built as released, so hubs and related links show the tool as they
   will on release), serves it with the local Vercel emulation (headers and
   CSP as production) and writes to .local/review/<slug>/ (git-ignored):
     screen-*.png   pages and states at 1280 and 375 px wide
     print-*.pdf    A4 and US Letter, colour and ink-saving (Chromium PDF)
     print-*.png    the print view, as Chromium lays it out for A4
     index.md       what each file is, with PDF page counts
   Fonts: the production Inter, served locally exactly as in the e2e suites (CR-14), so page counts here and in the specs agree.

   Port: 4191 unless EQUALIZE_EVIDENCE_PORT is set. Parallel teams use their
   own (docs/w05-tool-playbook.md §9). A port already in use stops the run
   with a clear message rather than photographing another site. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn, spawnSync } = require('node:child_process');
const { chromium } = require('@playwright/test');
const { fontResponse } = require('../tests/e2e/helpers/site.cjs');

const REPO = path.resolve(__dirname, '..');
const slug = process.argv[2];
if (!slug || slug.startsWith('-')) { console.error('Usage: node scripts/review-evidence.cjs <slug> [--out <dir>]'); process.exit(2); }
const outArg = process.argv.indexOf('--out');
const OUT = path.resolve(REPO, outArg > 0 ? process.argv[outArg + 1] : path.join('.local', 'review', slug));
const SITE = path.join(OUT, '_site');
const PORT = Number(process.env.EQUALIZE_EVIDENCE_PORT) || 4191;
const BASE = `http://127.0.0.1:${PORT}`;
const tool = require(path.join(REPO, 'tests', 'e2e', 'tools', `${slug}.scenarios.cjs`));
const { EVIDENCE } = tool;

const pageCount = pdf => (pdf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g) || []).length;
const rows = [];
const note = (file, what, extra = '') => { rows.push(`| ${file} | ${what} | ${extra} |`); console.log(`  ${file}${extra ? ` (${extra})` : ''}`); };

function build() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const env = { ...process.env, EQUALIZE_DEV: '1', EQUALIZE_PREVIEW: '1', EQUALIZE_REHEARSE: '1' };
  for (const k of ['VERCEL', 'VERCEL_ENV', 'CI', 'EQUALIZE_NO_MINIFY']) delete env[k];
  const run = spawnSync(process.execPath, [path.join(REPO, 'node_modules', '@11ty', 'eleventy', 'cmd.cjs'), '--quiet', `--output=${SITE}`],
    { cwd: REPO, env, stdio: 'inherit' });
  if (run.status !== 0) throw new Error('rehearsal build failed');
}

const portInUse = () => new Promise(resolve => http.get(`${BASE}/`, res => { res.resume(); resolve(true); }).on('error', () => resolve(false)));

async function serve() {
  const child = spawn(process.execPath, [path.join(REPO, 'scripts', 'local-preview.cjs'), String(PORT)],
    { cwd: REPO, env: { ...process.env, EQUALIZE_SITE_ROOT: SITE, EQUALIZE_E2E_PLAIN_HTTP: '1' }, stdio: 'ignore' });
  const ready = () => new Promise(resolve => http.get(`${BASE}/robots.txt`, res => { res.resume(); resolve(res.statusCode === 200); }).on('error', () => resolve(false)));
  for (let i = 0; i < 100; i++) { if (await ready()) return child; await new Promise(r => setTimeout(r, 100)); }
  child.kill(); throw new Error('server did not start');
}

async function open(browser, url, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, locale: 'en-GB', timezoneId: 'Europe/London', colorScheme: 'light' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.errors = errors;
  await page.route(/^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//, route => { const r = fontResponse(route.request().url()); return r ? route.fulfill(r) : route.abort(); });
  const res = await page.goto(BASE + url, { waitUntil: 'networkidle' });
  if (res.status() !== 200) throw new Error(`${url}: HTTP ${res.status()}`);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

/* CR-17 (Codex's CR-pending-cleaning-schedule-generator-2): network idle does
   not mean a lazy image has loaded, decoded or painted, so a full-page capture
   could show an empty phone frame. Before each full-page capture, every visible
   lazy image (the app-section phone, below the fold at 1280 x 900) is scrolled
   into view, must load with a non-zero natural size and decode, then the
   scroll is restored and two frames pass. Hidden artwork (the phone is not shown
   on narrow screens) is skipped. Native lazy loading stays in the product. */
async function imagesReady(page) {
  const results = await page.evaluate(async () => {
    const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const shown = img => { const box = img.getBoundingClientRect(); return box.width > 0 && box.height > 0 && getComputedStyle(img).visibility !== 'hidden'; };
    const imgs = [...document.querySelectorAll('img[loading="lazy"]')].filter(shown);
    const out = [];
    const x = scrollX, y = scrollY;
    for (const img of imgs) {
      img.scrollIntoView({ block: 'center' });
      const start = performance.now();
      while (!(img.complete && img.naturalWidth > 0) && performance.now() - start < 10000) await new Promise(r => setTimeout(r, 50));
      try { await img.decode(); } catch { /* reported below */ }
      out.push({ src: img.currentSrc || img.src, width: img.naturalWidth, height: img.naturalHeight });
    }
    scrollTo(x, y);
    await frames();
    return out;
  });
  const missing = results.filter(r => !(r.width > 0 && r.height > 0));
  if (missing.length) throw new Error('images did not load: ' + missing.map(r => r.src).join(', '));
  return results;
}

async function fullShot(page, file) {
  await imagesReady(page);
  await page.screenshot({ path: path.join(OUT, file), fullPage: true, animations: 'disabled' });
}

async function calculate(page, scenario) {
  await tool.fill(page, scenario);
  await page.click('#workspace button[type="submit"]');
  await page.locator('#result').waitFor({ state: 'visible' });
}

async function run(browser) {
  for (const width of [1280, 375]) {
    for (const { name, url } of EVIDENCE.pages) {
      const page = await open(browser, url, width);
      const file = `screen-${name}-${width}.png`;
      await fullShot(page, file);
      note(file, `${url} at ${width} px`);
      await page.close();
    }
    for (const { name, scenario, what } of EVIDENCE.results) {
      const page = await open(browser, tool.URL, width);
      await calculate(page, scenario);
      const file = `screen-${name}-${width}.png`;
      await fullShot(page, file);
      note(file, what);
      if (page.errors.length) throw new Error(`${name}: ${page.errors.join('; ')}`);
      await page.close();
    }
    for (const { name, scenario, what } of EVIDENCE.errors) {
      const page = await open(browser, tool.URL, width);
      await tool.fill(page, scenario);
      await page.click('#workspace button[type="submit"]');
      await page.locator('#error-summary').waitFor({ state: 'visible' });
      const file = `screen-${name}-${width}.png`;
      await page.locator('#workspace').screenshot({ path: path.join(OUT, file) });
      note(file, what);
      await page.close();
    }
  }
  for (const { name, scenario, options = [], what } of EVIDENCE.print) {
    const page = await open(browser, tool.URL, 1280);
    await calculate(page, scenario);
    for (const id of options) await page.check(`input[name="print-option"][value="${id}"]`);
    for (const mode of ['colour', 'ink']) {
      await page.check(`input[name="print-mode"][value="${mode}"]`);
      await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
      for (const format of ['A4', 'Letter']) {
        const pdf = await page.pdf({ format, preferCSSPageSize: false });
        const file = `print-${name}-${format.toLowerCase()}-${mode}.pdf`;
        fs.writeFileSync(path.join(OUT, file), pdf);
        const n = pageCount(pdf);
        note(file, `${what}; ${format}, ${mode === 'ink' ? 'ink-saving' : 'colour'}`, `${n} page${n === 1 ? '' : 's'}`);
      }
      await page.emulateMedia({ media: 'print' });
      await page.setViewportSize({ width: 794, height: 1123 });
      const file = `print-${name}-${mode}.png`;
      await page.screenshot({ path: path.join(OUT, file), fullPage: true });
      note(file, `${what}; print view, ${mode === 'ink' ? 'ink-saving' : 'colour'} (A4 width, page breaks not shown)`);
      await page.emulateMedia({ media: null });
      await page.setViewportSize({ width: 1280, height: 900 });
    }
    await page.close();
  }
}

(async () => {
  // Checked before the build, which empties the output folder.
  if (await portInUse()) throw new Error(`port ${PORT} is already in use: set EQUALIZE_EVIDENCE_PORT to a free port`);
  console.log(`Rehearsal build for ${slug} → ${path.relative(REPO, OUT)}`);
  build();
  const server = await serve();
  const browser = await chromium.launch();
  const version = browser.version();
  try {
    await run(browser);
  } finally {
    await browser.close();
    server.kill();
  }
  fs.rmSync(SITE, { recursive: true, force: true });
  const head = `# Review evidence: ${slug}\n\nGenerated ${new Date().toISOString()} by scripts/review-evidence.cjs from a local release-rehearsal build (headless Chromium ${version}).\n\n| File | What it shows | Pages |\n| --- | --- | --- |\n`;
  fs.writeFileSync(path.join(OUT, 'index.md'), head + rows.join('\n') + '\n');
  console.log(`Done: ${rows.length} files in ${path.relative(REPO, OUT)}`);
})().catch(err => { console.error(err); process.exit(1); });
