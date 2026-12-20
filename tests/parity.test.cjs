/* W03 Eleventy parity gate.

   The Eleventy build (_site/) must serve exactly the files the W02 static
   baseline served, byte-for-byte, with unchanged routing and headers. Text
   files are compared after CRLF->LF normalisation (Windows checkouts use
   core.autocrlf; Vercel builds from LF). Binary files must match exactly.

   Retire or re-baseline this test deliberately when a later work package
   changes page content on purpose (update BASELINE and explain why). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const paths = require('./helpers/paths.cjs');

const BASELINE = '4f24a43'; // W02 follow-up commit (static site, corrected baseline)
const git = (...args) => execFileSync('git', args, { cwd: paths.root, maxBuffer: 64 * 1024 * 1024 });
const BINARY = /\.(png|ico|jpe?g|gif|webp)$/i;
const NOT_SERVED = new Set(['.gitignore', '.vercelignore', 'vercel.json']);

function baselineServedFiles() {
  const ignored = git('show', `${BASELINE}:.vercelignore`).toString().split(/\r?\n/)
    .map(l => l.trim().replace(/\/$/, '')).filter(Boolean);
  return git('ls-tree', '-r', '--name-only', BASELINE).toString().split('\n').filter(Boolean)
    .filter(f => !NOT_SERVED.has(f) && !ignored.includes(f.split('/')[0]));
}

test('build output contains exactly the files the W02 baseline served', () => {
  const expected = baselineServedFiles().sort();
  const actual = paths.walk().sort();
  assert.ok(expected.includes('.well-known/apple-app-site-association') && expected.includes('index.html'));
  assert.deepEqual(actual, expected);
});

test('every served file is byte-identical to the W02 baseline', () => {
  const differing = [];
  for (const f of baselineServedFiles()) {
    const ref = git('show', `${BASELINE}:${f}`);
    let out = fs.readFileSync(path.join(paths.SITE, f));
    if (!BINARY.test(f)) out = Buffer.from(out.toString('utf8').replace(/\r\n/g, '\n'), 'utf8');
    if (!out.equals(ref)) differing.push(f);
  }
  assert.deepEqual(differing, []);
});

test('app-link association files and referral/invitation/campaign pages are copied, not templated', () => {
  const config = require('../eleventy.config.cjs');
  for (const p of ['.well-known', 'join', 'challenge', 'v']) assert.ok(config.PASSTHROUGH.includes(p), p);
  for (const f of ['.well-known/apple-app-site-association', '.well-known/assetlinks.json', 'join/index.html',
    'challenge/index.html', 'v/index.html', 'v/campaign.js', 'store-links.js', 'link-fallback.js', 'analytics.js']) {
    assert.ok(fs.existsSync(path.join(paths.root, 'src', f)), `src/${f}`);
    assert.ok(!/\.njk$/.test(f));
  }
});

test('vercel.json routing and headers are unchanged; only build settings were added', () => {
  const before = JSON.parse(git('show', `${BASELINE}:vercel.json`).toString());
  const after = JSON.parse(fs.readFileSync(path.join(paths.root, 'vercel.json'), 'utf8'));
  for (const key of ['redirects', 'rewrites', 'headers']) assert.deepEqual(after[key], before[key], key);
  const added = Object.keys(after).filter(k => !(k in before)).sort();
  assert.deepEqual(added, ['buildCommand', 'framework', 'installCommand', 'outputDirectory']);
  assert.equal(after.outputDirectory, '_site');
  assert.equal(after.buildCommand, 'npm run build');
  assert.equal(after.installCommand, 'npm ci');
  assert.equal(after.framework, null);
});

test('Eleventy is pinned to an exact version with a lockfile', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(paths.root, 'package.json'), 'utf8'));
  assert.match(pkg.devDependencies['@11ty/eleventy'], /^\d+\.\d+\.\d+$/);
  const lock = JSON.parse(fs.readFileSync(path.join(paths.root, 'package-lock.json'), 'utf8'));
  assert.equal(lock.packages['node_modules/@11ty/eleventy'].version, pkg.devDependencies['@11ty/eleventy']);
  assert.equal(pkg.scripts.build, 'eleventy');
});

test('lockfile installs cleanly on Vercel (Linux): no extraneous or platform-only required packages', () => {
  // npm 11 records nunjucks' optional peer chokidar@3 (and macOS-only fsevents) as
  // extraneous entries without "optional", which makes `npm ci` fail with EBADPLATFORM.
  // If this fails after `npm install`, run `npm prune` and commit the lockfile.
  const lock = JSON.parse(fs.readFileSync(path.join(paths.root, 'package-lock.json'), 'utf8'));
  const entries = Object.entries(lock.packages).filter(([k]) => k);
  assert.deepEqual(entries.filter(([, v]) => v.extraneous).map(([k]) => k), [], 'extraneous lockfile entries');
  assert.deepEqual(entries.filter(([, v]) => (v.os || v.cpu) && !v.optional).map(([k]) => k), [], 'platform-restricted packages must be optional');
});

test('pricing and transitional notice are rendered from data, not hard-coded in the template', () => {
  const tpl = fs.readFileSync(path.join(paths.root, 'src', 'index.njk'), 'utf8');
  assert.doesNotMatch(tpl.replace(/<!--[\s\S]*?-->/g, ''), /£\d/, 'no literal prices in src/index.njk');
  assert.match(tpl, /\{\{ pricing\.derived\.monthly \}\}/);
  assert.match(tpl, /\{% if pricing\.transition\.active %\}/);
  // The notice template assumes a single pending store; refuse silently wrong output otherwise.
  assert.ok(require('../data/pricing.cjs').transition().pending.length <= 1, 'extend the notice template before adding a second pending store');
});
