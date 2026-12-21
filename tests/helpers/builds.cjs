/* Extra Eleventy builds for tests, in temporary output folders, with a chosen
   environment (build mode is read from the environment at start-up, so each
   mode needs its own process). The main _site/ build (npm test) is production. */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..', '..');
const CLI = path.join(root, 'node_modules', '@11ty', 'eleventy', 'cmd.cjs');
const CLEAR = ['VERCEL', 'VERCEL_ENV', 'EQUALIZE_PREVIEW', 'EQUALIZE_DEV', 'EQUALIZE_REHEARSE', 'EQUALIZE_NO_MINIFY'];

/** Builds into a fresh temp folder; returns { dir, read(rel), exists(rel), files(), cleanup() }. */
function buildSite(env, label = 'build') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `eq-${label}-`));
  const childEnv = { ...process.env };
  for (const k of CLEAR) delete childEnv[k];
  Object.assign(childEnv, env);
  execFileSync(process.execPath, [CLI, '--quiet', `--output=${dir}`], { cwd: root, env: childEnv, stdio: ['ignore', 'pipe', 'pipe'] });
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory()
    ? walk(path.join(d, e.name)) : [path.relative(dir, path.join(d, e.name)).split(path.sep).join('/')]);
  return {
    dir,
    read: rel => fs.readFileSync(path.join(dir, rel), 'utf8'),
    exists: rel => fs.existsSync(path.join(dir, rel)),
    files: () => walk(dir),
    cleanup: () => fs.rmSync(dir, { recursive: true, force: true })
  };
}

/** Resolves a site-root URL against a built folder (directory URLs → index.html). */
function urlExists(site, url) {
  const p = decodeURI(url).replace(/^\//, '');
  const candidates = p === '' || p.endsWith('/') ? [p + 'index.html'] : [p, p + '/index.html'];
  return candidates.some(c => site.exists(c));
}

module.exports = { buildSite, urlExists };
