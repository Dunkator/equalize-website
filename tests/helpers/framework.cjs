/* Helpers for the Phase 1 framework tests (no dependencies). The scanners are
   exported so each test can prove them on fixture input before applying them
   to the build, which has no framework pages until Phase 2. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

/** HTML files of framework pages in a built site (new prefixes only; never the 36 W02 files). */
const FRAMEWORK_PAGE_PREFIXES = ['tools/', 'guides/'];
const frameworkPages = files => files.filter(f => f.endsWith('.html') && FRAMEWORK_PAGE_PREFIXES.some(p => f.startsWith(p)));

/* ---------- CSP: no inline script or handlers (JSON-LD data blocks allowed) ---------- */
function cspIssues(html) {
  const issues = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1];
    const type = (attrs.match(/\btype\s*=\s*"([^"]*)"/i) || [])[1];
    const src = (attrs.match(/\bsrc\s*=\s*"([^"]*)"/i) || [])[1];
    if (type === 'application/ld+json') continue;
    if (!src) issues.push('inline <script>');
    else if (!src.startsWith('/') || src.startsWith('//')) issues.push('script from another origin: ' + src);
    if (m[2].trim()) issues.push('script element with inline content');
  }
  for (const m of html.matchAll(/<[a-z][^>]*\s(on[a-z]+)\s*=/gi)) issues.push('inline handler ' + m[1]);
  if (/\b(?:href|src|action)\s*=\s*"\s*javascript:/i.test(html)) issues.push('javascript: URL');
  return issues;
}

/* ---------- JSON-LD: parses, allowlisted @type, escaped so it can never close <script> ---------- */
const JSONLD_TYPES = ['BreadcrumbList', 'WebApplication', 'Article', 'Organization', 'WebSite'];
function jsonLdIssues(html) {
  const issues = [];
  for (const m of html.matchAll(/<script\b[^>]*type\s*=\s*"application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    const text = m[1];
    if (/[<>&\u2028\u2029]/.test(text)) issues.push('JSON-LD contains an unescaped <, >, & or line separator');
    let data;
    try { data = JSON.parse(text); } catch { issues.push('JSON-LD does not parse'); continue; }
    for (const block of Array.isArray(data) ? data : [data]) {
      if (!JSONLD_TYPES.includes(block['@type'])) issues.push('JSON-LD @type not allowed: ' + block['@type']);
    }
  }
  return issues;
}

/* ---------- Links: internal targets resolve; descriptive link text ---------- */
const VAGUE = /^(?:click here|here|read more|learn more|more)$/i;
const textOf = html => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
function linkIssues(html, exists) {
  const issues = [];
  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const href = (m[1].match(/\bhref\s*=\s*"([^"]*)"/i) || [])[1];
    const label = textOf(m[2]) || (m[1].match(/\baria-label\s*=\s*"([^"]*)"/i) || [])[1] || '';
    if (VAGUE.test(label)) issues.push(`vague link text "${label}"`);
    if (!href || /^(?:https?:|mailto:|tel:|#)/i.test(href)) continue;
    const target = href.split('#')[0].split('?')[0];
    if (target && !exists(target)) issues.push('broken internal link ' + href);
  }
  return issues;
}

/* ---------- Privacy static scan (plan §14.1) ---------- */
const BANNED_EVERYWHERE = [
  ['localStorage', /\blocalStorage\b/], ['sessionStorage', /\bsessionStorage\b/], ['indexedDB', /\bindexedDB\b/],
  ['document.cookie', /\bdocument\s*\.\s*cookie\b/], ['fetch()', /(?<![.\w])fetch\s*\(/], ['XMLHttpRequest', /\bXMLHttpRequest\b/],
  ['sendBeacon', /\bsendBeacon\b/], ['WebSocket', /\bWebSocket\b/], ['EventSource', /\bEventSource\b/],
  ['clipboard read', /\bclipboard\s*\.\s*read/]
];
const BANNED_IN_UI = [
  ['innerHTML', /\binnerHTML\b/], ['outerHTML', /\bouterHTML\b/], ['insertAdjacentHTML', /\binsertAdjacentHTML\b/],
  ['document.write', /\bdocument\s*\.\s*write(?:ln)?\s*\(/]
];
/** relPath: path under src/ with forward slashes, e.g. 'js/ui/copy.js'. */
function privacyIssues(relPath, source) {
  const issues = [];
  for (const [name, re] of BANNED_EVERYWHERE) if (re.test(source)) issues.push(name);
  if (!relPath.startsWith('js/core/')) for (const [name, re] of BANNED_IN_UI) if (re.test(source)) issues.push(name);
  if (/\bclipboard\s*\.\s*writeText\b/.test(source) && relPath !== 'js/ui/copy.js') issues.push('clipboard.writeText outside js/ui/copy.js');
  return issues;
}
// src/dev/ holds the reference fixture tool, which follows the same rules as real tools.
const SCANNED_DIRS = ['js/ui', 'js/adapters', 'js/core', 'tools', 'dev'];

/* ---------- Budgets (plan §13), gzip via zlib ---------- */
const gzipSize = buf => zlib.gzipSync(buf, { level: 9 }).length;
const KB = 1024;
const BUDGETS = Object.freeze({ toolHtml: 35 * KB, screenCss: 18 * KB, printCss: 14 * KB, toolJs: 40 * KB, toolJsWithCores: 70 * KB });

/** Follows static `import ... from '...'` / `export ... from '...'` / `import '...'` from an entry module (site-root paths or relative).
    Works on source and on minified output (D-2), where `from` follows `}` or `*` with no space. */
function moduleGraph(siteDir, entryUrl) {
  const seen = new Set();
  const visit = url => {
    if (seen.has(url)) return;
    seen.add(url);
    const src = fs.readFileSync(path.join(siteDir, url), 'utf8');
    for (const m of src.matchAll(/(?:^|[;\n])\s*(?:import|export)\s*(?:[^'";]*?\bfrom\s*)?['"]([^'"]+)['"]/g)) {
      const spec = m[1];
      if (!/^(?:\.{1,2}\/|\/)/.test(spec)) throw new Error(`bare or remote import "${spec}" in ${url}`);
      visit(spec.startsWith('/') ? spec.slice(1) : path.posix.normalize(path.posix.join(path.posix.dirname(url), spec)));
    }
  };
  visit(entryUrl.replace(/^\//, ''));
  return [...seen];
}

/** Plan §13 budgets (gzip) for every tool page in a built site folder; returns
    what is over, [] when all fit. Run on production _site/ and on the
    release-rehearsal build, so preview pages are measured before release. */
function budgetIssues(siteDir, files) {
  const issues = [];
  const size = f => gzipSize(fs.readFileSync(path.join(siteDir, f)));
  const over = (label, bytes, limit) => { if (bytes > limit) issues.push(`${label}: ${bytes} B > ${limit} B`); };
  over('tokens.css + content.css', ['css/tokens.css', 'css/content.css'].filter(f => files.includes(f)).reduce((n, f) => n + size(f), 0), BUDGETS.screenCss);
  for (const page of files.filter(f => /^tools\/[^/]+\/index\.html$/.test(f))) {
    const dir = path.posix.dirname(page);
    over(page + ' HTML', size(page), BUDGETS.toolHtml);
    over(page + ' print CSS', ['css/print.css', dir + '/tool-print.css'].filter(f => files.includes(f)).reduce((n, f) => n + size(f), 0), BUDGETS.printCss);
    if (!files.includes(dir + '/tool.js')) continue;
    const graph = moduleGraph(siteDir, dir + '/tool.js');
    over(page + ' JS excluding cores', graph.filter(f => !f.startsWith('js/core/')).reduce((n, f) => n + size(f), 0), BUDGETS.toolJs);
    over(page + ' JS including cores', graph.reduce((n, f) => n + size(f), 0), BUDGETS.toolJsWithCores);
  }
  return issues;
}

module.exports = {
  FRAMEWORK_PAGE_PREFIXES, frameworkPages, cspIssues, JSONLD_TYPES, jsonLdIssues, linkIssues,
  privacyIssues, SCANNED_DIRS, gzipSize, BUDGETS, moduleGraph, budgetIssues
};
