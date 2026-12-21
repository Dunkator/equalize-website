/* Test path helpers. Since W03 the deployed site is the Eleventy build output
   (_site/), so tests read served files from there; repository files (docs,
   data, config, scripts, sources) are read from the repo root. Run tests with
   `npm test`, which builds first. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const SITE = path.join(root, '_site');
const REPO_FILE = /^(?:docs|tests|data|scripts|src|lib|node_modules)\/|^(?:vercel\.json|\.vercelignore|\.gitignore|package(?:-lock)?\.json|eleventy\.config\.cjs|playwright\.config\.cjs)$/;

if (!fs.existsSync(path.join(SITE, 'index.html'))) {
  throw new Error('_site/ has not been built. Run `npm test` (or `npm run build` first).');
}

const file = name => path.join(REPO_FILE.test(name) ? root : SITE, name);
const read = name => fs.readFileSync(file(name), 'utf8');
function walk(dir = SITE) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory()
    ? walk(path.join(dir, e.name)) : [path.relative(SITE, path.join(dir, e.name)).split(path.sep).join('/')]);
}

module.exports = { root, SITE, file, read, walk };
