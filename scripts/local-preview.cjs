#!/usr/bin/env node
/* Local review server and route resolver for this static site.

   It approximates how Vercel applies vercel.json: redirects, then static
   files (including directory index.html), then rewrites, with matching header
   rules added to every response. It is NOT Vercel. Use it for local review and
   regression tests only; production behaviour must still be confirmed on a
   protected Vercel Preview before promotion.

   Usage: npm run preview   (builds, then serves _site/ on port 4173)
      or: node scripts/local-preview.cjs [port]   (serves the existing _site/)
      or: EQUALIZE_SITE_ROOT=_site-dev node scripts/local-preview.cjs [port]
   No dependencies, no network calls, read-only. Excluded from deployments
   by .vercelignore. Analytics cannot send data locally because Vercel's
   /_vercel/insights endpoints do not exist here. Because the CSP includes
   upgrade-insecure-requests, browsers follow redirects (e.g. /index.html)
   to https:// locally and fail; that does not happen on HTTPS deployments. */
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const REPO = path.resolve(__dirname, '..');
// Vercel serves only the build output (vercel.json "outputDirectory").
const CONFIG = JSON.parse(fs.readFileSync(path.join(REPO, 'vercel.json'), 'utf8'));
// EQUALIZE_SITE_ROOT serves another build folder (the e2e dev build, _site-dev/).
const ROOT = process.env.EQUALIZE_SITE_ROOT
  ? path.resolve(REPO, process.env.EQUALIZE_SITE_ROOT)
  : path.join(REPO, CONFIG.outputDirectory || '.');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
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
  return !(top.startsWith('.') && top !== '.well-known');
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

// e2e only (playwright.config.cjs, dev server): WebKit applies the CSP's
// upgrade-insecure-requests even to loopback, which this plain-HTTP server
// cannot answer. That one directive is dropped; every other header and
// directive is served exactly as vercel.json sets it. Never used for review.
const PLAIN_HTTP_E2E = process.env.EQUALIZE_E2E_PLAIN_HTTP === '1';
const withoutUpgrade = csp => csp.split(';').map(d => d.trim()).filter(d => d && d !== 'upgrade-insecure-requests').join('; ');

function headersFor(pathname) {
  const out = {};
  for (const rule of CONFIG.headers || []) {
    if (toRegExp(rule.source).test(pathname)) {
      for (const h of rule.headers) out[h.key] = h.value;
    }
  }
  if (PLAIN_HTTP_E2E && out['Content-Security-Policy']) out['Content-Security-Policy'] = withoutUpgrade(out['Content-Security-Policy']);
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

module.exports = { toRegExp, resolve, headersFor, createServer, ROOT, withoutUpgrade };

if (require.main === module) {
  const port = Number(process.argv[2]) || 4173;
  createServer().listen(port, '127.0.0.1', () => {
    console.log(`Local preview (emulated, not Vercel): http://127.0.0.1:${port}/`);
  });
}
