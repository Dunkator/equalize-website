/* Phase 1 skeleton (plan §3, §16 step 2): build modes, release gating,
   categories, passthrough, layouts, scripts and dev dependencies. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const paths = require('../helpers/paths.cjs');
const { buildMode } = require('../../src/_data/build.js');
const { isBuilt, statusOf, effectiveStatus, builtToolFolders } = require('../../lib/content/release.cjs');
const categories = require('../../src/_data/categories.js');
const config = require('../../eleventy.config.cjs');

test('build mode: production by default; Preview only from Vercel or a local opt-in; dev never on Vercel', () => {
  assert.deepEqual(buildMode({}), { production: true, preview: false, dev: false, rehearse: false, minify: true, onVercel: false });
  assert.equal(buildMode({ EQUALIZE_PREVIEW: '1' }).preview, true);
  assert.equal(buildMode({ EQUALIZE_DEV: '1' }).dev, true);
  assert.equal(buildMode({ VERCEL: '1', VERCEL_ENV: 'preview' }).preview, true);
  // A stray variable on Vercel can never put preview or dev pages into production.
  assert.deepEqual(buildMode({ VERCEL: '1', VERCEL_ENV: 'production', EQUALIZE_PREVIEW: '1', EQUALIZE_DEV: '1', EQUALIZE_REHEARSE: '1' }),
    { production: true, preview: false, dev: false, rehearse: false, minify: true, onVercel: true });
  // D-2: minification can be turned off for local debugging only, never on Vercel.
  assert.equal(buildMode({ EQUALIZE_NO_MINIFY: '1' }).minify, false);
  assert.equal(buildMode({ VERCEL: '1', VERCEL_ENV: 'production', EQUALIZE_NO_MINIFY: '1' }).minify, true);
  assert.equal(buildMode({ EQUALIZE_REHEARSE: '1' }).rehearse, true);
  assert.equal(buildMode({ VERCEL: '1', VERCEL_ENV: 'preview', EQUALIZE_REHEARSE: '1' }).rehearse, false);
  assert.equal(buildMode({ VERCEL: '1', VERCEL_ENV: 'development' }).preview, false);
});

test('release gating: draft never built; preview only on Previews or local dev; released always', () => {
  const prod = buildMode({}), prev = buildMode({ VERCEL: '1', VERCEL_ENV: 'preview' }), dev = buildMode({ EQUALIZE_DEV: '1' });
  assert.deepEqual([prod, prev, dev].map(b => isBuilt('draft', b)), [false, false, false]);
  assert.deepEqual([prod, prev, dev].map(b => isBuilt('preview', b)), [false, true, true]);
  assert.deepEqual([prod, prev, dev].map(b => isBuilt('released', b)), [true, true, true]);
  assert.equal(isBuilt('live', prev), false);
  assert.equal(statusOf({}), 'draft');
  assert.equal(statusOf({ release: { status: 'released' } }), 'released');
});

test('release rehearsal (local only): preview is built as released; drafts and Vercel builds never change', () => {
  const rehearse = buildMode({ EQUALIZE_REHEARSE: '1' });
  assert.equal(effectiveStatus('preview', rehearse), 'released');
  assert.equal(effectiveStatus('draft', rehearse), 'draft');
  assert.equal(effectiveStatus('released', rehearse), 'released');
  assert.equal(effectiveStatus('preview', buildMode({})), 'preview');
  assert.equal(effectiveStatus('preview', buildMode({ VERCEL: '1', VERCEL_ENV: 'preview', EQUALIZE_REHEARSE: '1' })), 'preview');
  // Belt and braces: a hand-built mode object claiming both is still refused on Vercel.
  assert.equal(effectiveStatus('preview', { rehearse: true, onVercel: true }), 'preview');
});

function contrast(a, b) {
  const lum = hex => {
    const [r, g, bl] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

test('four categories, in order, with accessible accent text (W04 §2.3)', () => {
  assert.deepEqual(categories.map(c => [c.id, c.name]), [
    ['money', 'Money & bills'], ['chores', 'Chores & cleaning'],
    ['shopping', 'Shopping & groceries'], ['organisation', 'Household organisation']]);
  assert.deepEqual(categories.map(c => c.order), [...categories.map(c => c.order)].sort((a, b) => a - b));
  for (const c of categories) {
    assert.ok(contrast(c.accent.strong, '#FFFFFF') >= 4.5, c.id + ' strong on white');
    assert.ok(contrast(c.accent.strong, c.accent.tint) >= 4.5, c.id + ' strong on tint');
  }
});

test('framework passthrough is extension-limited and never copies templates, data files or _template', () => {
  assert.deepEqual(config.FRAMEWORK_PASSTHROUGH, ['src/css/**/*.{css,png,svg}', 'src/js/**/*.{js,mjs}']);
  assert.equal(config.toolPassthrough('rent'), 'src/tools/rent/**/*.{js,mjs,css}');
  const out = paths.walk();
  assert.deepEqual(out.filter(f => /\.(njk|md|cjs|json)$/.test(f) && /^(css|js|tools|guides)\//.test(f)), []);
  assert.deepEqual(out.filter(f => /(^|\/)(_template|_includes|_data)\//.test(f) || /\.11tydata\./.test(f)), []);
});

test('tool runtime files are copied only for tool pages built in this mode (Wave 1)', () => {
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'eq-tools-'));
  try {
    const page = (slug, status) => {
      fs.mkdirSync(path.join(dir, slug));
      fs.writeFileSync(path.join(dir, slug, 'index.njk'), status ? `---\nrelease: { status: ${status} }\n---\n` : '---\ntitle: x\n---\n');
      fs.writeFileSync(path.join(dir, slug, 'tool.js'), '');
    };
    page('live', 'released'); page('soon', 'preview'); page('idea', 'draft'); page('bare', null); page('_template', 'released');
    fs.mkdirSync(path.join(dir, 'no-page'));
    const mode = extra => ({ dev: false, preview: false, onVercel: false, rehearse: false, ...extra });
    assert.deepEqual(builtToolFolders(dir, mode()).sort(), ['live']);
    assert.deepEqual(builtToolFolders(dir, mode({ preview: true })).sort(), ['live', 'soon']);
    assert.deepEqual(builtToolFolders(dir, mode({ rehearse: true })).sort(), ['live', 'soon']);
    assert.deepEqual(builtToolFolders(dir, mode({ rehearse: true, onVercel: true })).sort(), ['live']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('framework layouts exist; the base layout is en-GB with no inline script or keywords meta', () => {
  for (const l of ['base', 'tool', 'hub']) assert.ok(fs.existsSync(path.join(paths.root, 'src/_includes/layouts', l + '.njk')), l);
  const base = fs.readFileSync(path.join(paths.root, 'src/_includes/layouts/base.njk'), 'utf8');
  assert.match(base, /<html lang="en-GB">/);
  assert.match(base, /<link rel="canonical" href="\{\{ site\.url \}\}\{\{ permalink \}\}">/);
  assert.match(base, /\{%- if release\.status != "released" or page\.url \| isDevUrl %\}\s*<meta name="robots" content="noindex">/);
  assert.doesNotMatch(base, /name="keywords"/);
  // The only scripts: JSON-LD data blocks and one same-origin module.
  const scripts = [...base.matchAll(/<script\b[^>]*>/g)].map(m => m[0]);
  assert.deepEqual(scripts, ['<script type="application/ld+json">', '<script type="module" src="/js/ui/site.js">']);
});

test('local preview serves .mjs and .js as JavaScript (nosniff)', () => {
  const src = fs.readFileSync(path.join(paths.root, 'scripts/local-preview.cjs'), 'utf8');
  assert.match(src, /'\.js': 'application\/javascript; charset=utf-8'/);
  assert.match(src, /'\.mjs': 'application\/javascript; charset=utf-8'/);
});

test('npm test discovers every *.test.{cjs,mjs} under tests/ (framework, core and tool suites); e2e is separate', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(paths.root, 'package.json'), 'utf8'));
  // Every run builds from empty output, as Vercel does (Eleventy never deletes stale files).
  assert.equal(pkg.scripts.test, 'node scripts/clean-site.cjs && eleventy --quiet && node --test "tests/**/*.test.{cjs,mjs}"');
  assert.equal(pkg.scripts['test:e2e'], 'node scripts/build-e2e.cjs && playwright test');
  assert.equal(pkg.scripts.build, 'eleventy');
});

test('dev dependencies are exactly the approved, pinned set (A11); no runtime dependencies', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(paths.root, 'package.json'), 'utf8'));
  const lock = JSON.parse(fs.readFileSync(path.join(paths.root, 'package-lock.json'), 'utf8'));
  assert.equal(pkg.dependencies, undefined);
  // esbuild added by decision D-2 (build-time minification), approved 21 December 2026.
  assert.deepEqual(Object.keys(pkg.devDependencies).sort(), ['@11ty/eleventy', '@axe-core/playwright', '@playwright/test', 'esbuild']);
  for (const [name, version] of Object.entries(pkg.devDependencies)) {
    assert.match(version, /^\d+\.\d+\.\d+$/, name + ' pinned exactly');
    assert.equal(lock.packages['node_modules/' + name].version, version, name + ' lockfile');
  }
  // Installs must not run package scripts (e.g. browser downloads on Vercel). The
  // project .npmrc enforces it for every install (npm ci locally, in CI and on
  // Vercel); esbuild is the only package that declares one, and it is optional
  // (the platform binary arrives as an optional dependency).
  assert.match(fs.readFileSync(path.join(paths.root, '.npmrc'), 'utf8'), /^ignore-scripts=true$/m);
  assert.deepEqual(Object.entries(lock.packages).filter(([, v]) => v.hasInstallScript).map(([k]) => k), ['node_modules/esbuild']);
  // Linux (CI, Vercel), Apple Silicon and Windows (local) binaries are all locked.
  for (const platform of ['linux-x64', 'darwin-arm64', 'win32-x64']) assert.ok(lock.packages['node_modules/@esbuild/' + platform], platform);
});

test('macOS workflow follows the same safety rules and tests the pinned install (Mac migration)', () => {
  const yml = fs.readFileSync(path.join(paths.root, '.github/workflows/macos.yml'), 'utf8').replace(/\r\n/g, '\n');
  assert.match(yml, /^permissions:\n {2}contents: read$/m);
  assert.doesNotMatch(yml, /secrets\.|pull_request_target|write-all|contents: write|https?:\/\//);
  for (const [, u] of yml.matchAll(/uses:\s*(\S+)/g)) assert.match(u, /^actions\/[a-z-]+@[0-9a-f]{40}$/, u);
  assert.match(yml, /run: npm ci\n\s+- run: npm test/);
  for (const engine of ['chromium', 'firefox', 'webkit']) assert.ok(yml.includes(`project: ${engine}`), engine);
});

test('CI workflow is minimal and safe: read-only token, no secrets, actions pinned to commit SHAs (P6)', () => {
  // Normalise CRLF: Windows checkouts convert line endings (CR-1 from Codex, 21 Dec 2026).
  const yml = fs.readFileSync(path.join(paths.root, '.github/workflows/ci.yml'), 'utf8').replace(/\r\n/g, '\n');
  assert.match(yml, /^permissions:\n {2}contents: read$/m);
  assert.doesNotMatch(yml, /secrets\.|pull_request_target|write-all|contents: write/);
  const uses = [...yml.matchAll(/uses:\s*(\S+)/g)].map(m => m[1]);
  assert.ok(uses.length >= 2);
  for (const u of uses) assert.match(u, /^actions\/[a-z-]+@[0-9a-f]{40}$/, u);
  assert.match(yml, /run: npm ci\n\s+- run: npm test/);
  // Playwright suites (plan §14.2) against local builds, all three engines.
  // One job per engine (the suite outgrew one 30-minute job), plus the lab timings alone.
  assert.match(yml, /project: \[chromium, firefox, webkit\]/);
  assert.match(yml, /run: npx playwright install --with-deps \$\{\{ matrix\.project \}\}\n\s+- run: npm run test:e2e -- --project=\$\{\{ matrix\.project \}\}/);
  assert.match(yml, /run: npm run test:e2e -- --project=lab --no-deps/);
  assert.doesNotMatch(yml, /https?:\/\/(?!127\.0\.0\.1)/, 'no deployment or external URL');
});
