#!/usr/bin/env node
/* Local review server and route resolver for this static site.

   It approximates how Vercel applies vercel.json: redirects, then static
   files (including directory index.html), then rewrites, with matching header
   rules added to every response. It is NOT Vercel. Use it for local review and
   regression tests only; production behaviour must still be confirmed on a
   protected Vercel Preview before promotion.

   Usage: node scripts/local-preview.cjs [port]   (default 4173, localhost only)
   No dependencies, no network calls, read-only. Excluded from deployments
   by .vercelignore. Analytics cannot send data locally because Vercel's
   /_vercel/insights endpoints do not exist here. */
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
const IGNORED = fs.readFileSync(path.join(ROOT, '.vercelignore'), 'utf8')
  .split(/\r?\n/).map(line => line.trim().replace(/\/$/, '')).filter(Boolean);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png',
  '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json; charset=utf-8'
};

// Vercel sources use path-to-regexp style: ":name" segments and regex groups.
function toRegExp(source) {
  const pattern = source
    .replace(/\.(?![*+])/g, '\\.')
    .replace(/:([A-Za-z_]\w*)/g, '([^/]+)');
  return new RegExp('^' + pattern + '$');
}

function deployable(rel) {
  const top = rel.split('/')[0];
  if (top.startsWith('.') && top !== '.well-known') return false;
  if (rel === 'vercel.json') return false; // Vercel never serves its config (404 in production).
  return !IGNORED.includes(top);
}

function staticFile(pathname) {
  const rel = decodeURIComponent(pathname).replace(/^\/+/, '');
  if (rel.split('/').some(part => part === '..')) return null;
  if (rel && !deployable(rel)) return null;
  const full = path.join(ROOT, rel);
  if (!full.startsWith(ROOT)) return null;
  if (fs.existsSync(full) && fs.statSync(full).isFile()) return rel;
  const index = path.join(full, 'index.html');
  if (fs.existsSync(index)) return path.posix.join(rel, 'index.html');
  return null;
}

function headersFor(pathname) {
  const out = {};
  for (const rule of CONFIG.headers || []) {
    if (toRegExp(rule.source).test(pathname)) {
      for (const h of rule.headers) out[h.key] = h.value;
    }
  }
  return out;
}

/* Returns { status, file?, location?, headers } for a request path and query. */
function resolve(pathname, search = '') {
  const headers = headersFor(pathname);
  for (const rule of CONFIG.redirects || []) {
    const m = toRegExp(rule.source).exec(pathname);
    if (m) {
      const location = rule.destination.replace(/:([A-Za-z_]\w*)/g, () => m[1] || '') + search;
      return { status: rule.permanent === false ? 307 : 308, location, headers };
    }
  }
  let file = staticFile(pathname);
  if (!file) {
    for (const rule of CONFIG.rewrites || []) {
      if (toRegExp(rule.source).test(pathname)) { file = staticFile(rule.destination); break; }
    }
  }
  if (!file) return { status: 404, headers };
  const type = TYPES[path.extname(file)] || 'application/octet-stream';
  return { status: 200, file, headers: Object.assign({ 'Content-Type': type }, headers) };
}

function createServer() {
  return http.createServer((req, res) => {
    let url;
    try { url = new URL(req.url, 'http://localhost'); } catch (e) { res.writeHead(400); return res.end(); }
    let result;
    try { result = resolve(url.pathname, url.search); } catch (e) { result = { status: 400, headers: {} }; }
    if (result.status === 404) {
      res.writeHead(404, Object.assign({ 'Content-Type': 'text/plain; charset=utf-8' }, result.headers));
      return res.end('404: NOT_FOUND (local preview)');
    }
    if (result.location) {
      res.writeHead(result.status, Object.assign({ Location: result.location }, result.headers));
      return res.end();
    }
    res.writeHead(200, result.headers);
    fs.createReadStream(path.join(ROOT, result.file)).pipe(res);
  });
}

module.exports = { toRegExp, resolve, headersFor, createServer, ROOT };

if (require.main === module) {
  const port = Number(process.argv[2]) || 4173;
  createServer().listen(port, '127.0.0.1', () => {
    console.log(`Local preview (emulated, not Vercel): http://127.0.0.1:${port}/`);
  });
}
