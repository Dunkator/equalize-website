/* Print layer (plan §10; W04-P03 §2, Direction B). Static and pure checks here;
   rendered page counts, ink mode and the stale notice in a real browser are in
   the Playwright framework suites (step 10). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const paths = require('../helpers/paths.cjs');
const { cssRules, classesIn } = require('../helpers/css.cjs');
const fw = require('../helpers/framework.cjs');
const { buildSite } = require('../helpers/builds.cjs');

const read = rel => fs.readFileSync(path.join(paths.root, rel), 'utf8');
const printCss = read('src/css/print.css');
const printJs = read('src/js/ui/print.js');
const partial = read('src/_includes/partials/print-primitives.njk');
const load = rel => import('file:///' + path.join(paths.root, 'src/js', rel).replace(/\\/g, '/'));

test('print assets: committed files match the generator byte for byte (real greyscale, sized footer marks)', () => {
  const assets = require(path.join(paths.root, 'scripts/make-print-assets.cjs'));
  const built = assets.build();
  assert.deepEqual(Object.keys(built).sort(), ['logo-ink-128.png', 'mark-ink.svg', 'mark.svg']);
  for (const [name, bytes] of Object.entries(built)) {
    assert.ok(fs.readFileSync(path.join(assets.OUT, name)).equals(bytes), name + ' is out of date: node scripts/make-print-assets.cjs');
  }
  const grey = built['logo-ink-128.png'];
  assert.equal(grey[25], 4, 'colour type 4 (greyscale + alpha)');
  assert.equal(grey.readUInt32BE(16), 128);
  const logo64 = fs.readFileSync(path.join(paths.root, 'src/images/brand/equalize-logo-64.png'));
  const mark = built['mark.svg'].toString();
  assert.match(mark, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="15" height="15" viewBox="0 0 64 64">/);
  assert.ok(mark.includes(logo64.toString('base64')), 'colour mark embeds the official 64 px logo');
  assert.doesNotMatch(built['mark-ink.svg'].toString(), /filter/, 'grey mark is a greyscale file, not a filter');
  // Every pixel of the ink logo is grey.
  const raw = zlib.inflateSync(grey.subarray(41, 41 + grey.readUInt32BE(33)));
  assert.equal(raw.length, 128 * (128 * 2 + 1));
});

test('print.css: within budget, shared primitives only, every class prefixed p-', () => {
  assert.ok(fw.gzipSize(Buffer.from(printCss)) <= fw.BUDGETS.printCss, 'print.css gzip');
  const rules = cssRules(printCss);
  const classes = new Set(rules.flatMap(r => [...classesIn(r.selector)]));
  const outside = [...classes].filter(c => !c.startsWith('p-') && !['print-root', 'ico'].includes(c)).sort();
  assert.deepEqual(outside, []);
  assert.doesNotMatch(printCss, /@import|https?:\/\//, 'no imports or remote resources');
  // Tool layouts stay in tool-print.css files.
  for (const tool of ['p-week', 'p-chore', 'p-trk', 'p-area', 'p-settle']) assert.ok(!classes.has(tool), tool);
});

test('print.css: only the print root prints; portrait and landscape pages with footer boxes', () => {
  const rules = cssRules(printCss);
  const hide = rules.find(r => r.selector === 'body > :not(.print-root)');
  assert.ok(hide && /display:\s*none\s*!important/.test(hide.body));
  assert.ok(rules.some(r => r.selector === '.print-root' && /display:\s*block\s*!important/.test(r.body)));
  const pages = rules.filter(r => r.selector.startsWith('@page'));
  assert.ok(pages.some(r => r.selector === '@page' && /margin:\s*13mm 13mm 16mm/.test(r.body)));
  assert.ok(pages.some(r => r.selector === '@page landscape' && /size:\s*landscape/.test(r.body) && /margin:\s*10mm 12mm 14mm/.test(r.body)));
  assert.ok(!/size:\s*(A4|letter)/i.test(printCss), 'paper size is never forced');
  assert.match(printCss, /print-color-adjust:\s*exact/);
});

test('print.css: ink-saving removes every fill and neutralises every hue; grey logo swaps in', () => {
  const ink = cssRules(printCss).find(r => r.selector === 'html[data-mode="ink"] .print-root');
  assert.ok(ink);
  for (let i = 1; i <= 8; i++) {
    assert.match(ink.body, new RegExp(`--p${i}t:\\s*transparent`), `hue ${i} tint`);
    assert.match(ink.body, new RegExp(`--p${i}s:\\s*var\\(--ink\\)`), `hue ${i} strong`);
  }
  assert.match(ink.body, /--at:\s*transparent/);
  assert.match(ink.body, /--wash:\s*transparent/);
  assert.match(printCss, /html\[data-mode="ink"\] \.p-logo--ink \{ display: block !important; \}/);
  for (let i = 1; i <= 8; i++) assert.match(printCss, new RegExp(`\\.p-h${i} \\{ --hs: var\\(--p${i}s\\)`));
});

test('print.css: meaning survives "Background graphics" off (tick boxes, accents and grid are borders)', () => {
  const rule = sel => cssRules(printCss).find(r => r.selector === sel);
  assert.match(rule('.p-cb').body, /border:/);
  assert.match(rule('.p-mast-bar::after').body, /border-top:/);
  assert.match(rule('.p-cal td').body, /border-bottom:/);
  assert.match(rule('table.p-t thead').body, /table-header-group/);
  assert.match(rule('table.p-t tfoot').body, /table-row-group/);
});

test('primitives: every primitive and slot print.js uses exists in the template partial', () => {
  const used = new Set([...printJs.matchAll(/primitive\('([a-z-]+)'\)/g)].map(m => m[1]));
  for (const notice of ['stale', 'empty', 'no-format']) used.add(notice);
  const defined = new Set([...partial.matchAll(/data-primitive="([a-z-]+)"/g)].map(m => m[1]));
  assert.deepEqual([...used].filter(n => !defined.has(n)).sort(), []);
  const slots = new Set([...printJs.matchAll(/slot\(el, '([a-z]+)'\)/g)].map(m => m[1]));
  const fills = [...printJs.matchAll(/fill\(primitive\('[a-z-]+'\), \{ ([^}]+) \}\)/g)].flatMap(m => m[1].split(',').map(s => s.trim().split(':')[0]));
  for (const s of fills) slots.add(s);
  const definedSlots = new Set([...partial.matchAll(/data-slot="([a-z]+)"/g)].map(m => m[1]));
  assert.deepEqual([...slots].filter(s => !definedSlots.has(s)).sort(), []);
  assert.match(partial, /Entries were processed in your browser\./);
  assert.doesNotMatch(partial, /£|\$|price|subscri|trial|qr|apps\.apple|play\.google/i, 'no prices, sales or store links in print');
});

test('print.js: text only, and the generated page style cannot be escaped', async () => {
  assert.doesNotMatch(printJs, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  const { cssString, pageStyle, printNotice, initials } = await load('ui/print.js');
  assert.equal(cssString('Rent split'), '"Rent split"');
  const evil = cssString('x"}@page{@top-left{content:url(http://e/)}}</style><script>');
  assert.doesNotMatch(evil.slice(1, -1), /["{}()<>:\/;@]/);
  assert.equal(cssString('Zoë'), '"Zo\\eb "');
  assert.equal(cssString('a\\b\n'), '"a\\5c b\\a "');

  assert.equal(pageStyle({}), '');
  const ink = pageStyle({ mode: 'ink' });
  assert.match(ink, /^@page\{@bottom-left\{content:url\("\/css\/print\/mark-ink\.svg"\) "  Equalize"\}\}@page landscape\{/);
  const run = pageStyle({ running: 'Cleaning schedule · March 2027' });
  assert.match(run, /@page\{@top-left\{content:"Cleaning schedule \\b7  March 2027  \\b7   continued"\}@top-right\{content:"Equalize"\}\}/);
  assert.match(run, /@page:first\{@top-left\{content:none\}@top-right\{content:none\}\}@page landscape:first\{/);

  const choices = (formats, hasFormats = true) => ({ mode: 'colour', formats, options: [], hasFormats });
  assert.equal(printNotice({ state: 'stale', choices: choices(['overview']) }), 'stale');
  assert.equal(printNotice({ state: 'empty', choices: choices(['overview']) }), 'empty');
  assert.equal(printNotice({ state: 'editing', choices: choices(['overview']) }), 'empty');
  assert.equal(printNotice({ state: 'result', choices: choices([]) }), 'no-format');
  assert.equal(printNotice({ state: 'result', choices: choices([], false) }), null);
  assert.equal(printNotice({ state: 'result', choices: choices(['detailed']) }), null);
  assert.equal(printNotice({ state: 'empty', blankTemplate: true, choices: choices([], false) }), null);
  assert.equal(printNotice({ state: 'stale', blankTemplate: true, choices: choices([], false) }), 'stale');

  assert.equal(initials('Alex Morgan'), 'AM');
  assert.equal(initials('  zoë  '), 'Z');
  assert.equal(initials('Ünal de la Cruz'), 'ÜD');
});

test('footer: built per page from front matter, escaped, on portrait and landscape pages', () => {
  const { printPageStyle } = require(path.join(paths.root, 'eleventy.config.cjs'));
  const css = printPageStyle({ printName: 'rent split calculator' }, '/tools/rent-split-calculator/', 'Rent split calculator');
  assert.match(css, /^@page\{@bottom-left\{content:url\("\/css\/print\/mark\.svg"\) "  Equalize"\}@bottom-center\{content:"equalizeapp\.com\/tools\/rent-split-calculator\/ · Made with Equalize’s free rent split calculator"\}@bottom-right\{content:"Page " counter\(page\) " of " counter\(pages\)\}\}@page landscape\{/);
  const odd = printPageStyle({ printName: 'a "quoted" \\ name</style>' }, '/tools/x/', 'X');
  assert.match(odd, /a \\"quoted\\" \\\\ name\\3C \/style>/);
  assert.equal(printPageStyle({}, '/tools/x/', 'Bill splitter').includes('free bill splitter'), true);
});

test('built pages: primitives, icons, print root and assets on a dev build', () => {
  const dev = buildSite({ EQUALIZE_DEV: '1' }, 'print');
  try {
    const html = dev.read('dev/tools/fixture-rota/index.html');
    assert.match(html, /<div class="print-root" data-print-root data-cat="chores"><\/div>/);
    assert.match(html, /<template id="print-primitives">/);
    assert.match(html, /data-slot="descriptor">Cleaning schedule</);
    assert.match(html, /<span class="p-cat"><svg[^>]*>.*?<\/svg>Chores &amp; cleaning<\/span>/);
    // CR-18: the endnote's address is the fallback for engines without margin boxes.
    assert.match(html, /<span class="p-url-fallback">equalizeapp\.com\/dev\/tools\/fixture-rota\/<br><\/span>Entries were processed in your browser\.</);
    assert.match(html, /<style id="print-page-footer">@page\{/);
    assert.match(html, /name="print-format" value="overview" checked> Monthly overview/);
    assert.match(html, /name="print-format" value="detailed"> Detailed schedule/);
    assert.match(html, /<link rel="stylesheet" href="\/css\/print\.css" media="print">/);
    for (const f of ['css/print.css', 'css/print/logo-ink-128.png', 'css/print/mark.svg', 'css/print/mark-ink.svg']) assert.ok(dev.exists(f), f);
    const split = dev.read('dev/tools/fixture-split/index.html');
    assert.match(split, /data-slot="descriptor">Free household tools</);
    assert.match(split, /data-cat="money"/);
  } finally {
    dev.cleanup();
  }
});

/* CR-14: the e2e font fixture must stay in step with the production font link. */
test('the e2e font fixture serves the exact Inter stylesheet production links to', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.join(__dirname, '..', '..');
  const base = fs.readFileSync(path.join(root, 'src/_includes/layouts/base.njk'), 'utf8');
  const href = /href="(https:\/\/fonts\.googleapis\.com\/css2\?[^"]+)"/.exec(base)[1];
  assert.equal(href, 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
  const { fontResponse } = require('../e2e/helpers/site.cjs');
  const css = fontResponse(href);
  assert.equal(css.status, 200);
  const urls = [...css.body.matchAll(/url\(([^)]+)\)/g)].map(m => m[1]);
  assert.ok(urls.length >= 2);
  for (const url of new Set(urls)) {
    const file = fontResponse(url);
    assert.ok(file && file.body.subarray(0, 4).toString() === 'wOF2', url);
  }
  assert.ok(fs.existsSync(path.join(root, 'tests/fixtures/fonts/inter/OFL.txt')));
  assert.equal(fontResponse('https://fonts.gstatic.com/s/other/v1/x.woff2'), null);
});
