#!/usr/bin/env node
/* Generates a read-only browser-console script that verifies a protected Vercel
   Preview from the founder's signed-in browser, without bypass tokens or
   changes to Deployment Protection.

     node scripts/make-preview-check.cjs <reference-commit> > .local/preview-check.js

   The script embeds the SHA-256 of every file the reference commit deploys and
   the expected response headers from its vercel.json, then compares them with
   what the Preview serves (same-origin GET requests only; prints a table). */
'use strict';
const { execFileSync } = require('node:child_process');
const crypto = require('node:crypto');
const path = require('node:path');

const commit = process.argv[2];
if (!commit) { console.error('usage: make-preview-check.cjs <commit>'); process.exit(2); }
const repo = path.resolve(__dirname, '..');
const git = (...args) => execFileSync('git', args, { cwd: repo, maxBuffer: 64 * 1024 * 1024 });
const sha = git('rev-parse', '--short', commit).toString().trim();
if (git('ls-tree', '--name-only', commit).toString().split('\n').includes('eleventy.config.cjs')) {
  console.error(`${sha} is an Eleventy-source commit; its served files exist only after a build. ` +
    'Use the static W02 baseline (4f24a43) as the reference: W03 must serve byte-identical files.');
  process.exit(2);
}
const ignored = git('show', `${commit}:.vercelignore`).toString().split(/\r?\n/).map(l => l.trim().replace(/\/$/, '')).filter(Boolean);
const NOT_SERVED = new Set(['.gitignore', '.vercelignore', 'vercel.json', 'package.json', 'package-lock.json', 'eleventy.config.cjs', '.eleventyignore']);
const files = git('ls-tree', '-r', '--name-only', commit).toString().split('\n').filter(Boolean)
  .filter(f => !NOT_SERVED.has(f) && !ignored.includes(f.split('/')[0]) && !f.startsWith('src/'));
const urlFor = f => f === 'index.html' ? '/' : f === 'join/index.html' ? '/join/ABCD2345'
  : f === 'challenge/index.html' ? '/challenge/ABCD2345' : f === 'v/index.html' ? '/v/ig-launch' : '/' + f;
const expected = Object.fromEntries(files.map(f => [urlFor(f), crypto.createHash('sha256').update(git('show', `${commit}:${f}`)).digest('hex')]));
const cfg = JSON.parse(git('show', `${commit}:vercel.json`).toString());
const headers = Object.fromEntries((cfg.headers.find(r => r.source === '/(.*)') || { headers: [] }).headers.map(h => [h.key.toLowerCase(), h.value]));

process.stdout.write(`// Equalize Preview check (reference commit ${sha}). READ-ONLY: same-origin GET requests, no changes.
// Use: sign in to Vercel, open the Preview URL, open DevTools > Console, paste this whole script, press Enter.
(async () => {
  const EXPECTED = ${JSON.stringify(expected)};
  const HEADERS = ${JSON.stringify(headers)};
  const rows = []; const ok = (pass, check) => rows.push({ result: pass ? 'PASS' : 'FAIL', check });
  const get = p => fetch(p, { cache: 'no-store', credentials: 'include' });
  const hex = async r => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await r.arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join('');
  let same = 0; const diff = [];
  for (const [p, h] of Object.entries(EXPECTED)) { const r = await get(p); if (r.ok && !r.redirected && await hex(r) === h) same++; else diff.push(p + ' (' + r.status + ')'); }
  ok(!diff.length, same + '/' + Object.keys(EXPECTED).length + ' served files byte-identical to ${sha}' + (diff.length ? ': ' + diff.join(', ') : ''));
  for (const p of ['/', '/privacy.html', '/join/ABCD2345', '/challenge/ABCD2345', '/v/ig-launch', '/.well-known/apple-app-site-association']) {
    const r = await get(p); const bad = Object.keys(HEADERS).filter(k => r.headers.get(k) !== HEADERS[k]);
    ok(!bad.length, p + ' security headers' + (bad.length ? ' mismatch: ' + bad.join(', ') : ''));
  }
  const red = await get('/index.html?campaign=ig-launch');
  ok(red.redirected && new URL(red.url).pathname === '/' && new URL(red.url).search === '?campaign=ig-launch', '/index.html redirects to / keeping the query');
  const aasa = await get('/.well-known/apple-app-site-association');
  ok(aasa.headers.get('content-type') === 'application/json' && !aasa.redirected, 'Apple association file served as application/json, no redirect');
  for (const p of ['/scripts/local-preview.cjs', '/data/pricing.json', '/docs/campaign-links.md', '/tests/baseline.test.cjs', '/vercel.json', '/package.json', '/src/index.njk', '/images/trial.jpeg', '/images/pricing.jpeg']) {
    ok((await get(p)).status === 404, p + ' is not served');
  }
  const text = async p => (await get(p)).text();
  for (const p of ['/join/ABCD2345', '/challenge/ABCD2345', '/v/ig-launch']) ok(/<meta name="robots" content="noindex">/.test(await text(p)), p + ' keeps noindex');
  for (const p of ['/join/ABCD2345', '/challenge/ABCD2345']) ok(!/analytics\\.js|_vercel\\/insights/.test(await text(p)), p + ' loads no analytics');
  const ins = await get('/_vercel/insights/script.js');
  ok(ins.status === 200 && /javascript/.test(ins.headers.get('content-type') || ''), '/_vercel/insights/script.js returns JavaScript (analytics available on this deployment)');
  console.table(rows);
  console.log(rows.every(r => r.result === 'PASS') ? 'ALL CHECKS PASSED' : 'SOME CHECKS FAILED: copy this table into your reply');
})();
`);
