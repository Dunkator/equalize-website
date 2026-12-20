// W04 printable review: renders real browser-generated PDFs (and PNG page
// previews) of pages/*.html with headless Chrome over the DevTools protocol.
// No dependencies: Node 24 built-in WebSocket + fetch. Prototype only.
// Usage: node render.mjs [path-to-chrome]   (ONLY=rent-a4,bills-a4 to re-render some jobs)
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const CHROME = process.argv[2] || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const HERE = fileURLToPath(new URL('.', import.meta.url));
const PDF = join(HERE, 'pdf'); const PNG = join(HERE, 'png');
mkdirSync(PDF, { recursive: true }); mkdirSync(PNG, { recursive: true });

const PAPER = { a4: [8.27, 11.69], letter: [8.5, 11] };
// name, source page, paper, landscape, printBackground (false = "Background graphics" off)
const ALL_JOBS = [
  ['rent-a4', 'rent.html', 'a4'], ['rent-letter', 'rent.html', 'letter'], ['rent-ink-a4', 'rent-ink.html', 'a4'],
  ['rent-a4-no-backgrounds', 'rent.html', 'a4', false, false],
  ['bills-a4', 'bills.html', 'a4'],
  ['settlement-a4', 'settlement.html', 'a4'],
  ['settlement-long-letter', 'settlement-long.html', 'letter'],
  ['chores-a4-landscape', 'chores.html', 'a4', true],
  ['chores-a4-landscape-no-backgrounds', 'chores.html', 'a4', true, false],
  ['cleaning-a4', 'cleaning.html', 'a4'], ['cleaning-ink-a4', 'cleaning-ink.html', 'a4'],
  ['checklist-a4', 'checklist.html', 'a4'], ['checklist-long-letter', 'checklist-long.html', 'letter']
];
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
const JOBS = ONLY ? ALL_JOBS.filter(j => ONLY.includes(j[0])) : ALL_JOBS;

const port = 9300 + Math.floor(Math.random() * 500);
const profile = join(tmpdir(), `eq-print-${port}`);
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  '--allow-file-access-from-files', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function connect() {
  for (let i = 0; i < 60; i++) {
    try { const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find(t => t.type === 'page'); if (page) return page.webSocketDebuggerUrl; } catch {}
    await sleep(250);
  }
  throw new Error('Chrome did not start');
}
const ws = new WebSocket(await connect());
await new Promise(r => ws.addEventListener('open', r, { once: true }));
let seq = 0; const pending = new Map(); const waiters = [];
ws.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); }
  else if (m.method) for (const w of waiters.splice(0)) w(m);
});
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
const eventually = name => new Promise(r => { const f = m => (m.method === name ? r(m) : waiters.push(f)); waiters.push(f); });

await send('Page.enable'); await send('Runtime.enable');
const report = [];
for (const [name, file, paper, landscape = false, printBackground = true] of JOBS) {
  const url = pathToFileURL(join(HERE, 'pages', file)).href;
  const loaded = eventually('Page.loadEventFired');
  await send('Page.navigate', { url }); await loaded;
  await send('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => document.fonts.check("12px Inter"))', awaitPromise: true });
  // Background graphics off: also neutralise print.css's print-color-adjust: exact, which would
  // otherwise force Chrome to print backgrounds anyway. This is the honest worst case.
  if (!printBackground) await send('Runtime.evaluate', { expression: "document.head.insertAdjacentHTML('beforeend','<style>html,html *{-webkit-print-color-adjust:economy!important;print-color-adjust:economy!important}</style>')" });
  const [w, h] = PAPER[paper];
  const { data } = await send('Page.printToPDF', { paperWidth: landscape ? h : w, paperHeight: landscape ? w : h, landscape: false,
    printBackground, preferCSSPageSize: false, marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0, displayHeaderFooter: false });
  const buf = Buffer.from(data, 'base64');
  writeFileSync(join(PDF, `${name}.pdf`), buf);
  const pages = (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  report.push({ name, paper, orientation: landscape ? 'landscape' : 'portrait', backgrounds: printBackground ? 'on' : 'off', pages, kb: Math.round(buf.length / 1024) });
}

// PNG previews: open each PDF in Chrome's own PDF viewer is not available headless, so
// capture the print-media rendering of the first sheet height for the board thumbnails.
for (const [name, file, paper, landscape = false, printBackground = true] of JOBS) {
  const url = pathToFileURL(join(HERE, 'pages', file)).href;
  const [w, h] = PAPER[paper]; const pxW = Math.round((landscape ? h : w) * 96), pxH = Math.round((landscape ? w : h) * 96);
  await send('Emulation.setDeviceMetricsOverride', { width: pxW, height: pxH, deviceScaleFactor: 2, mobile: false });
  await send('Emulation.setEmulatedMedia', { media: 'print' });
  const loaded = eventually('Page.loadEventFired');
  await send('Page.navigate', { url }); await loaded;
  await send('Runtime.evaluate', { expression: 'document.fonts.ready', awaitPromise: true });
  if (!printBackground) await send('Runtime.evaluate', { expression: `document.documentElement.style.setProperty('-webkit-print-color-adjust','economy');document.querySelectorAll('*').forEach(e=>{e.style.backgroundColor='transparent'})` });
  const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true,
    clip: { x: 0, y: 0, width: pxW, height: pxH * (name.includes('long') ? 2 : 1), scale: 1 } });
  writeFileSync(join(PNG, `${name}.png`), Buffer.from(data, 'base64'));
}

const MAN = join(HERE, 'pdf', 'manifest.json');
const prev = ONLY && existsSync(MAN) ? JSON.parse(readFileSync(MAN, 'utf8')) : [];
const merged = ALL_JOBS.map(j => report.find(x => x.name === j[0]) ?? prev.find(x => x.name === j[0])).filter(Boolean);
console.table(report);
writeFileSync(MAN, JSON.stringify(merged, null, 2));
ws.close(); chrome.kill();
await sleep(500); try { rmSync(profile, { recursive: true, force: true }); } catch {}
