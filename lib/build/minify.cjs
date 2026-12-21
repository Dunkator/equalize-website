/* Build-time minification of the served ES modules (decision D-2, approved by
   the founder on 21 December 2026).

   Each module is minified on its own with esbuild's `transform`: no bundling,
   so the module graph, file names, per-file caching, the CSP and the privacy
   scans stay exactly as they are. Source files in src/ keep their comments,
   which are the parallel teams' documentation; only the copies in the output
   folder are rewritten.

   Scope: the module folders only (MODULE_DIRS). Everything else, including the
   legacy classic scripts at the site root and the byte-identical W02 files,
   is never touched. Every file there is an ES module (tool pages and the site
   module load with type="module"), so renaming top-level names is safe.

   Used by eleventy.config.cjs (after every build) and by the budget tests, so
   budgets are measured on what visitors download. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { transformSync } = require('esbuild');

const MODULE_DIRS = Object.freeze(['js', 'tools', 'dev']);
// No target: esbuild keeps the syntax as written and only minifies.
// charset utf8: module scripts are always decoded as UTF-8, and escaping
// non-ASCII text (£, €, curly quotes) would only add bytes.
const OPTIONS = Object.freeze({ loader: 'js', format: 'esm', minify: true, charset: 'utf8', legalComments: 'none' });

const isModule = name => /\.m?js$/.test(name);

/** Minified text of one ES module. Throws (failing the build) on a syntax error. */
function minifySource(code, file = 'module.js') {
  return transformSync(code, { ...OPTIONS, sourcefile: file }).code;
}

/** Minifies every .js/.mjs file under root's module folders in place.
    Returns { files, before, after } in bytes, for the build log. */
function minifyTree(root, dirs = MODULE_DIRS) {
  const total = { files: 0, before: 0, after: 0 };
  for (const dir of dirs) {
    const abs = path.join(root, dir);
    if (!fs.existsSync(abs)) continue;
    for (const entry of fs.readdirSync(abs, { withFileTypes: true, recursive: true })) {
      if (!entry.isFile() || !isModule(entry.name)) continue;
      const file = path.join(entry.parentPath || entry.path, entry.name);
      const code = fs.readFileSync(file, 'utf8');
      const minified = minifySource(code, path.relative(root, file));
      // esbuild rewrites `export { x } from` as an import plus a renamed export,
      // so a pure re-export index can grow. Keep whichever is smaller.
      const out = Buffer.byteLength(minified) < Buffer.byteLength(code) ? minified : code;
      if (out !== code) fs.writeFileSync(file, out);
      total.files += 1;
      total.before += Buffer.byteLength(code);
      total.after += Buffer.byteLength(out);
    }
  }
  return total;
}

module.exports = { MODULE_DIRS, OPTIONS, minifySource, minifyTree };
