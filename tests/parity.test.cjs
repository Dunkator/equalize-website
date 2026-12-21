/* Parity gate: W03, relaxed for Phase 1 as approved (W04 §6) and made
   checkout-independent (founder decision B2, 21 Dec 2026).

   - The 36 files the W02 static baseline (4f24a43) served must be present and
     byte-identical. Text files are compared after CRLF->LF normalisation of the
     build output (Windows checkouts use core.autocrlf; Vercel builds from LF).
     Binary files must match exactly.
   - Phase 1–2: any other output file must sit under an approved prefix
     (/tools/, /css/, /js/, /guides/); /dev/ never appears in this build.
   - Reference source: Git history where available (strict, as in W03), and the
     manifest must agree with it. In clean or shallow checkouts the reviewed
     manifest tests/fixtures/parity-manifest.json is used (see helpers/reference.cjs).

   Re-baseline deliberately when a later package changes a file on purpose:
   regenerate the manifest from the new reviewed reference, list the files and say why. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const paths = require('./helpers/paths.cjs');
const ref = require('./helpers/reference.cjs');
const legal = require('./helpers/legal-normalise.cjs');

const BASELINE = '4f24a43'; // W02 follow-up commit (static site, corrected baseline)
const SOURCE = ref.source(BASELINE);
const ALLOWED_NEW_PREFIXES = ['tools/', 'css/', 'js/', 'guides/'];
const NOT_SERVED = new Set(['.gitignore', '.vercelignore', 'vercel.json']);

function baselineServedFiles() {
  if (SOURCE === 'manifest') return Object.keys(ref.manifest.served).sort();
  const ignored = ref.git('show', BASELINE + ':.vercelignore').toString().split(/\r?\n/)
    .map(l => l.trim().replace(/\/$/, '')).filter(Boolean);
  return ref.git('ls-tree', '-r', '--name-only', BASELINE).toString().split('\n').filter(Boolean)
    .filter(f => !NOT_SERVED.has(f) && !ignored.includes(f.split('/')[0])).sort();
}

test('parity reference: manifest is the reviewed W02 reference and agrees with Git history where available', t => {
  const m = ref.manifest;
  assert.equal(m.baseline.short, BASELINE);
  assert.equal(Object.keys(m.served).length, 36);
  for (const f of ['index.html', '.well-known/apple-app-site-association', '.well-known/assetlinks.json']) assert.ok(f in m.served, f);
  for (const h of [...Object.values(m.served), ...Object.values(m.legal.normalisedSha256)]) assert.match(h, /^[0-9a-f]{64}$/);
  t.diagnostic('reference source: ' + SOURCE);
  if (SOURCE !== 'git') return;
  assert.equal(ref.git('rev-parse', BASELINE + '^{commit}').toString().trim(), m.baseline.commit);
  const files = baselineServedFiles();
  assert.deepEqual(Object.keys(m.served).sort(), files, 'manifest file list = history');
  for (const f of files) assert.equal(m.served[f], ref.sha256(ref.show(BASELINE, f)), 'manifest hash = history: ' + f);
  const vercel = JSON.parse(ref.show(BASELINE, 'vercel.json').toString());
  for (const key of ['redirects', 'rewrites', 'headers']) assert.deepEqual(m.vercel[key], vercel[key], 'manifest vercel.' + key);
  if (ref.hasCommit(legal.LEGAL_REFERENCE)) {
    assert.equal(ref.git('rev-parse', legal.LEGAL_REFERENCE + '^{commit}').toString().trim(), m.legal.reference.commit);
    for (const f of legal.LEGAL_FILES) {
      assert.equal(m.legal.normalisedSha256[f],
        ref.sha256(legal.normaliseReference(f, ref.show(legal.LEGAL_REFERENCE, f).toString('utf8'))), 'manifest legal hash = history: ' + f);
    }
  }
});

test('build output: the 36 W02 files are present; new files only under approved prefixes; no /dev/', () => {
  const expected = baselineServedFiles();
  const actual = paths.walk().sort();
  assert.ok(expected.includes('.well-known/apple-app-site-association') && expected.includes('index.html'));
  assert.deepEqual(expected.filter(f => !actual.includes(f)), [], 'missing W02 files');
  const extra = actual.filter(f => !expected.includes(f));
  assert.deepEqual(extra.filter(f => !ALLOWED_NEW_PREFIXES.some(p => f.startsWith(p))), [], 'new files outside ' + ALLOWED_NEW_PREFIXES.join(', '));
  assert.deepEqual(actual.filter(f => f.startsWith('dev/')), [], '/dev/ must be absent from this build');
});

test('every W02 file is byte-identical to the baseline', () => {
  const differing = [];
  for (const f of baselineServedFiles()) {
    const out = ref.comparable(f, fs.readFileSync(path.join(paths.SITE, f)));
    const same = SOURCE === 'git' ? out.equals(ref.show(BASELINE, f)) : ref.sha256(out) === ref.manifest.served[f];
    if (!same) differing.push(f);
  }
  assert.deepEqual(differing, []);
});

test('app-link association files and referral/invitation/campaign pages are copied, not templated', () => {
  const config = require('../eleventy.config.cjs');
  for (const p of ['.well-known', 'join', 'challenge', 'v']) assert.ok(config.PASSTHROUGH.includes(p), p);
  for (const f of ['.well-known/apple-app-site-association', '.well-known/assetlinks.json', 'join/index.html',
    'challenge/index.html', 'v/index.html', 'v/campaign.js', 'store-links.js', 'link-fallback.js', 'analytics.js']) {
    assert.ok(fs.existsSync(path.join(paths.root, 'src', f)), 'src/' + f);
    assert.ok(!/\.njk$/.test(f));
  }
});

test('vercel.json routing and headers are unchanged; only build settings were added', () => {
  const before = SOURCE === 'git' ? JSON.parse(ref.show(BASELINE, 'vercel.json').toString()) : ref.manifest.vercel;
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
