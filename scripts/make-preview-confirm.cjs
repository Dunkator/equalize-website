#!/usr/bin/env node
/* Generates a READ-ONLY browser-console script that confirms the only difference between a
   protected Preview and the reference commit is Vercel's injected feedback <script> element.

     node scripts/make-preview-confirm.cjs <reference-commit> > .local/preview-confirm.js

   Strict rule, applied per served file (same file list and URLs as scripts/make-preview-check.cjs):
     - raw SHA-256 equals the reference, OR
     - the response is text/html and contains EXACTLY ONE element matching
       <script ... src="https://vercel.live/...feedback..." ...></script>, and removing exactly
       those bytes (nothing else) gives the reference SHA-256.
   Additionally: the removed element must be byte-identical on every affected page and
   EXPECT_BYTES long. Any other difference => NOT CONFIRMED. */
'use strict';
const { execFileSync } = require('node:child_process');
const crypto = require('node:crypto');
const path = require('node:path');

const commit = process.argv[2];
const EXPECT_BYTES = 163; // observed on the W03 Preview, 21 Dec 2026 (docs/w03-preview-verification.md)
const EXPECT_AFFECTED = 6;  // HTML files served directly (not via a rewrite) at W03
if (!commit) { console.error('usage: make-preview-confirm.cjs <commit>'); process.exit(2); }
const repo = path.resolve(__dirname, '..');
const git = (...args) => execFileSync('git', args, { cwd: repo, maxBuffer: 64 * 1024 * 1024 });
const sha = git('rev-parse', '--short', commit).toString().trim();
const ignored = git('show', `${commit}:.vercelignore`).toString().split(/\r?\n/).map(l => l.trim().replace(/\/$/, '')).filter(Boolean);
const NOT_SERVED = new Set(['.gitignore', '.vercelignore', 'vercel.json', 'package.json', 'package-lock.json', 'eleventy.config.cjs', '.eleventyignore']);
const files = git('ls-tree', '-r', '--name-only', commit).toString().split('\n').filter(Boolean)
  .filter(f => !NOT_SERVED.has(f) && !ignored.includes(f.split('/')[0]) && !f.startsWith('src/'));
const urlFor = f => f === 'index.html' ? '/' : f === 'join/index.html' ? '/join/ABCD2345'
  : f === 'challenge/index.html' ? '/challenge/ABCD2345' : f === 'v/index.html' ? '/v/ig-launch' : '/' + f;
const expected = Object.fromEntries(files.map(f => [urlFor(f), crypto.createHash('sha256').update(git('show', `${commit}:${f}`)).digest('hex')]));

process.stdout.write(`// Equalize Preview CONFIRM (reference ${sha}). READ-ONLY: same-origin GET requests, no changes.
// Use exactly like preview-check.js: open the Preview URL signed in, DevTools > Console, paste, Enter.
(async () => {
  const EXPECTED = ${JSON.stringify(expected)};
  const EXPECT_BYTES = ${EXPECT_BYTES}, EXPECT_AFFECTED = ${EXPECT_AFFECTED};
  const FEEDBACK = /<script\\b[^<>]*\\bsrc="https:\\/\\/vercel\\.live\\/[^"]*feedback[^"]*"[^<>]*><\\/script>/g;
  const hex = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
  const find = (hay, needle) => { const at = []; outer: for (let i = 0; i <= hay.length - needle.length; i++) { for (let k = 0; k < needle.length; k++) if (hay[i + k] !== needle[k]) continue outer; at.push(i); } return at; };
  const rows = []; const snippets = new Set(); const problems = [];
  for (const [p, ref] of Object.entries(EXPECTED)) {
    const r = await fetch(p, { cache: 'no-store', credentials: 'include' });
    const bytes = new Uint8Array(await r.arrayBuffer());
    if (!r.ok || r.redirected) { problems.push(p + ': status ' + r.status + (r.redirected ? ' (redirected)' : '')); rows.push({ path: p, outcome: 'FAIL status' }); continue; }
    if (await hex(bytes) === ref) { rows.push({ path: p, outcome: 'identical' }); continue; }
    const type = r.headers.get('content-type') || '';
    const els = /text\\/html/.test(type) ? (new TextDecoder().decode(bytes).match(FEEDBACK) || []) : [];
    if (els.length !== 1) { problems.push(p + ': differs and has ' + els.length + ' Vercel feedback script elements (' + type + ')'); rows.push({ path: p, outcome: 'FAIL other difference' }); continue; }
    const el = new TextEncoder().encode(els[0]); const at = find(bytes, el);
    if (at.length !== 1) { problems.push(p + ': element bytes found ' + at.length + ' times'); rows.push({ path: p, outcome: 'FAIL' }); continue; }
    const stripped = new Uint8Array(bytes.length - el.length);
    stripped.set(bytes.subarray(0, at[0])); stripped.set(bytes.subarray(at[0] + el.length), at[0]);
    const ok = await hex(stripped) === ref;
    snippets.add(els[0]);
    rows.push({ path: p, outcome: ok ? 'identical after removing feedback script' : 'FAIL still differs after removal', removedBytes: el.length, atByte: at[0] });
    if (!ok) problems.push(p + ': still differs after removing the feedback script');
  }
  const affected = rows.filter(r => r.removedBytes);
  if (affected.length !== EXPECT_AFFECTED) problems.push(affected.length + ' pages carry the feedback script, expected ' + EXPECT_AFFECTED);
  if (snippets.size > 1) problems.push('the feedback script is not identical on every affected page (' + snippets.size + ' variants)');
  for (const s of snippets) if (new TextEncoder().encode(s).length !== EXPECT_BYTES) problems.push('feedback script is ' + new TextEncoder().encode(s).length + ' bytes, expected ' + EXPECT_BYTES);
  console.table(rows);
  for (const s of snippets) console.log('Removed element (' + new TextEncoder().encode(s).length + ' bytes, SHA-256 ' + await hex(new TextEncoder().encode(s)) + '):\\n' + s);
  const n = Object.keys(EXPECTED).length, same = rows.filter(r => r.outcome === 'identical').length;
  console.log(problems.length
    ? 'NOT CONFIRMED: ' + problems.join(' | ')
    : 'CONFIRMED: ' + same + '/' + n + ' files byte-identical to ${sha}; ' + affected.length + ' HTML files (' + affected.map(r => r.path).join(', ') + ') byte-identical after removing exactly one identical ' + EXPECT_BYTES + '-byte Vercel feedback script; no other difference.');
  console.log('Copy the table, the "Removed element" block and the final line into your reply.');
})();
`);
