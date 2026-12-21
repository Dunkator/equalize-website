#!/usr/bin/env node
/* Generates a READ-ONLY browser-console diagnostic: for each templated page, hashes what the
   Preview serves, and for any mismatch prints exactly what was inserted/removed relative to
   the reference commit (see docs/w03-preview-verification.md).

     node scripts/make-preview-diff.cjs 4f24a43 > .local/preview-diff.js */
'use strict';
const { execFileSync } = require('node:child_process');
const crypto = require('node:crypto');
const commit = process.argv[2];
if (!commit) { console.error('usage: make-preview-diff.cjs <commit>'); process.exit(2); }
const repo = require('node:path').resolve(__dirname, '..');
const git = (...a) => execFileSync('git', a, { cwd: repo, maxBuffer: 64 << 20 });
const sha = git('rev-parse', '--short', commit).toString().trim();
const FILES = { '/': 'index.html', '/account-deletion.html': 'account-deletion.html',
  '/equalize-insights.html': 'equalize-insights.html', '/privacy.html': 'privacy.html',
  '/terms.html': 'terms.html', '/trust.html': 'trust.html', '/sitemap.xml': 'sitemap.xml',
  '/join/ABCD2345': 'join/index.html' /* control: copied, not templated */ };
const REF = {};
for (const [u, f] of Object.entries(FILES)) {
  const b = git('show', `${commit}:${f}`);
  REF[u] = { sha256: crypto.createHash('sha256').update(b).digest('hex'), b64: b.toString('base64') };
}
process.stdout.write(`// Equalize Preview DIFF diagnostic (reference ${sha}). READ-ONLY: same-origin GET requests, no changes.
// Use exactly like preview-check.js: open the Preview URL signed in, DevTools > Console, paste, Enter.
(async () => {
  const REF = ${JSON.stringify(REF)};
  const dec = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const hex = async buf => [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map(b => b.toString(16).padStart(2, '0')).join('');
  const td = new TextDecoder('utf-8');
  const cut = (s, n = 700) => s.length > n ? s.slice(0, n) + ' …[' + (s.length - n) + ' more chars]' : s;
  const summary = []; const details = [];
  for (const [p, ref] of Object.entries(REF)) {
    const r = await fetch(p, { cache: 'no-store', credentials: 'include' });
    const buf = await r.arrayBuffer(); const got = await hex(buf);
    const same = r.ok && !r.redirected && got === ref.sha256;
    const a = td.decode(dec(ref.b64)); let b = td.decode(buf);
    summary.push({ path: p, status: r.status, match: same ? 'yes' : 'NO', refBytes: dec(ref.b64).length, servedBytes: buf.byteLength,
      servedCRLF: (b.match(/\\r\\n/g) || []).length, contentType: r.headers.get('content-type'), xVercelCache: r.headers.get('x-vercel-cache') });
    if (same) continue;
    const refCR = (a.match(/\\r\\n/g) || []).length, gotCR = (b.match(/\\r\\n/g) || []).length;
    if (gotCR !== refCR) {
      const nb = b.replace(/\\r\\n/g, '\\n'), na = a.replace(/\\r\\n/g, '\\n');
      details.push('=== ' + p + ' — LINE ENDINGS differ (reference CRLF: ' + refCR + ', served CRLF: ' + gotCR + '); after CRLF->LF normalisation the content is ' + (na === nb ? 'IDENTICAL' : 'STILL DIFFERENT (diff below is of normalised text)'));
      if (na === nb) continue;
      b = nb;
    }
    if (a === b) { details.push('=== ' + p + ' — decoded text identical; difference is at byte/encoding level (e.g. BOM)'); continue; }
    let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
    let j = 0; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    const line = a.slice(0, i).split('\\n').length;
    details.push('=== ' + p + ' — first difference at char ' + i + ' (reference line ' + line + ')' +
      '\\n--- context before:\\n' + a.slice(Math.max(0, i - 160), i) +
      '\\n--- REMOVED from reference (' + (a.length - i - j) + ' chars):\\n' + cut(a.slice(i, a.length - j)) +
      '\\n--- INSERTED by Preview (' + (b.length - i - j) + ' chars):\\n' + cut(b.slice(i, b.length - j)) +
      '\\n--- context after:\\n' + a.slice(a.length - j, a.length - j + 160));
  }
  console.table(summary);
  for (const d of details) console.log(d);
  console.log('DONE. Copy the table and every "===" block into your reply. Before pasting, check the text contains no cookie, token or session value; if anything looks like one, replace it with [redacted].');
})();
`);
