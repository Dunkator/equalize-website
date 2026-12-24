#!/usr/bin/env node
/* Consolidated editorial review of all twelve guides (local only).
   Metadata from each guide's front matter; text from the release-rehearsal
   build served at http://127.0.0.1:4310 (the W07 gallery site). Output:
   .local/output/pdf/Equalize-guides-editorial-review.pdf and a Markdown index.
   Needs the release-rehearsal site on http://127.0.0.1:4310 (docs/mac-development-handover.md §8).
   Usage: node scripts/review-packs/guides.cjs */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const REPO = path.resolve(__dirname, '..', '..');
const matter = require(path.join(REPO, 'node_modules', 'gray-matter'));
const { chromium } = require(path.join(REPO, 'node_modules', '@playwright', 'test'));
const { fontResponse } = require(path.join(REPO, 'tests', 'e2e', 'helpers', 'site.cjs'));

const SITE = 'http://127.0.0.1:4310';
const OUT = path.join(REPO, '.local', 'output', 'pdf', 'Equalize-guides-editorial-review.pdf');
const WORK = path.join(REPO, '.local', 'review-packs');
fs.mkdirSync(WORK, { recursive: true });
const MD = path.join(WORK, 'guides-index.md');
const ORDER = [
  ['split-bills-by-income', 'Money'], ['shared-expense-splitter', 'Money'], ['rent-split-calculator', 'Money'],
  ['household-bills-calculator', 'Money'], ['grocery-budget-calculator', 'Money'], ['monthly-bill-tracker', 'Money'],
  ['household-chores-checklist', 'Household'], ['chore-chart-generator', 'Household'], ['cleaning-schedule-generator', 'Household'],
  ['mental-load-checklist', 'Household'], ['printable-shopping-list', 'Household'], ['first-apartment-checklist', 'Household']
];
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmtDate = d => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d || ''));

(async () => {
  const guides = ORDER.map(([slug, group]) => {
    const g = matter(fs.readFileSync(path.join(REPO, 'src', 'tools', slug, 'guide.njk'), 'utf8')).data;
    const t = matter(fs.readFileSync(path.join(REPO, 'src', 'tools', slug, 'index.njk'), 'utf8')).data;
    return {
      slug, group, url: g.permalink, title: g.seo.title, description: g.seo.description, h1: g.seo.h1,
      intent: g.seo.primaryIntent, category: g.guide.category, summary: g.guide.summary, status: (g.release || {}).status,
      reviewed: fmtDate((g.editorial || {}).reviewed), tool: t.seo.h1, toolUrl: `/tools/${slug}/`, toolStatus: (t.release || {}).status,
      wave: ['rent-split-calculator', 'household-chores-checklist'].includes(slug) ? 'Wave 1 (copy approved earlier)' : 'New this wave'
    };
  });

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
  await page.route(/^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//, r => { const x = fontResponse(r.request().url()); return x ? r.fulfill(x) : r.abort(); });
  for (const g of guides) {
    await page.goto(SITE + g.url, { waitUntil: 'networkidle' });
    g.body = await page.evaluate(() => {
      const main = document.querySelector('main[data-layout="guide"]');
      const keep = ['header', 'keypoints', 'body', 'faqs'].map(r => main.querySelector(`[data-region="${r}"]`)).filter(Boolean);
      const html = keep.map(el => {
        const c = el.cloneNode(true);
        c.querySelectorAll('svg, img, script, button, [aria-hidden="true"]').forEach(n => n.remove());
        c.querySelectorAll('h1').forEach(n => n.remove()); // the H1 is shown in the panel
        c.querySelectorAll('details').forEach(d => d.setAttribute('open', ''));
        c.querySelectorAll('[class]').forEach(n => { if (!/^(example|inline-tool|guide-meta|faq|lede|sources)/.test(n.className)) n.removeAttribute('class'); });
        return c.innerHTML;
      }).join('\n');
      const words = main.querySelector('[data-region="body"]').innerText.split(/\s+/).filter(Boolean).length;
      return { html, words };
    });
  }

  const row = (k, v, note = '') => `<tr><th scope="row">${k}</th><td>${v}${note ? ` <span class="n">${note}</span>` : ''}</td></tr>`;
  const flag = (n, warn, max) => (n > max ? `${n} characters, over ${max}` : n > warn ? `${n} characters, over the ${warn} advisory` : `${n} characters`);
  const html = `<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><title>Equalize guides: editorial review</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap">
<style>
@page { size: A4; margin: 16mm 15mm 18mm; @bottom-center { content: "Equalize guides · editorial review · local, not published"; font: 500 7.5pt Inter, sans-serif; color: #667; } @bottom-right { content: counter(page) " / " counter(pages); font: 500 7.5pt Inter, sans-serif; color: #667; } }
body { font: 10pt/1.5 Inter, system-ui, sans-serif; color: #17212b; margin: 0; }
h1 { font-size: 24pt; letter-spacing: -0.02em; margin: 0 0 4mm; } h2 { font-size: 15pt; margin: 0 0 3mm; letter-spacing: -0.01em; }
h3 { font-size: 11.5pt; margin: 5mm 0 1.5mm; } h4 { font-size: 10.5pt; margin: 4mm 0 1mm; }
.cover p { max-width: 150mm; } .kicker { text-transform: uppercase; letter-spacing: .12em; font-size: 8pt; font-weight: 700; color: #1d6b55; }
table { border-collapse: collapse; width: 100%; font-size: 8.6pt; } th, td { text-align: left; vertical-align: top; padding: 1.4mm 2mm; border-bottom: .5pt solid #d6dde3; }
thead th { background: #eef4f1; } .idx td:nth-child(1) { white-space: nowrap; }
section.guide { break-before: page; } .panel { background: #f3f7f5; border: .6pt solid #c9d8d0; border-radius: 2.5mm; padding: 3mm 4mm; margin-bottom: 5mm; break-inside: avoid; }
.panel th { width: 36mm; color: #45535f; font-weight: 600; } .n { color: #6b7782; font-size: 8pt; }
.text p, .text li { orphans: 2; widows: 2; } .text ul, .text ol { padding-left: 5mm; }
.text table { font-size: 8.4pt; margin: 2mm 0; } .text th { background: #f2f4f6; }
.example { border-left: 2pt solid #1d6b55; padding-left: 3mm; margin: 3mm 0; } .inline-tool { border: .6pt dashed #9bb; padding: 2mm 3mm; margin: 3mm 0; font-size: 9pt; }
.inline-tool::before { content: "In-page tool card: "; font-weight: 600; color: #1d6b55; } .inline-tool small { display: block; }
.guide-meta { color: #6b7782; font-size: 8.5pt; } a { color: #17212b; text-decoration: none; }
.check { margin-top: 4mm; font-size: 8.6pt; color: #45535f; }
</style></head><body>
<section class="cover">
<p class="kicker">Equalize · W07 · local review copy, not published</p>
<h1>Twelve guides for editorial review</h1>
<p>Every guide that supports a free tool, with its search metadata and full text as the release-rehearsal build renders it (development branch, ${new Date().toISOString().slice(0, 10)}). Ten guides are new this wave (D-8). The rent and chores guides were approved in wave 1 and are included for consistency. All twelve are in preview: none is on equalizeapp.com.</p>
<p>For each guide, please check the title and description against the intended search, the H1, factual accuracy, British English, tone, and whether the worked example earns its place.</p>
<h2>Index</h2>
<table class="idx"><thead><tr><th>#</th><th>URL</th><th>SEO title</th><th>Search intent</th><th>Words</th></tr></thead><tbody>
${guides.map((g, i) => `<tr><td>${i + 1}</td><td>${esc(g.url)}</td><td>${esc(g.title)} <span class="n">(${g.title.length})</span></td><td>${esc(g.intent)}</td><td>${g.body.words}</td></tr>`).join('')}
</tbody></table>
<p class="check">Limits used by the build validator: title advisory 60 characters, maximum 70; description 110 to 165 characters. Open editorial point: guide title case is mixed (seven Title Case, five sentence case); see the release-readiness report.</p>
</section>
${guides.map((g, i) => `<section class="guide">
<p class="kicker">Guide ${i + 1} of 12 · ${esc(g.group)} · ${esc(g.wave)}</p>
<h2>${esc(g.h1)}</h2>
<div class="panel"><table>
${row('URL', esc('equalizeapp.com' + g.url))}
${row('SEO title', esc(g.title), flag(g.title.length, 60, 70))}
${row('Meta description', esc(g.description), flag(g.description.length, 165, 165))}
${row('Search intent', esc(g.intent))}
${row('H1', esc(g.h1))}
${row('Summary (cards)', esc(g.summary))}
${row('Supports', `${esc(g.tool)} <span class="n">${esc(g.toolUrl)}</span>`)}
${row('Category · status', `${esc(g.category)} · ${esc(g.status)}`, `last reviewed ${esc(g.reviewed)} · ${g.body.words} words in the body`)}
</table></div>
<div class="text">${g.body.html}</div>
</section>`).join('\n')}
</body></html>`;
  const tmp = path.join(WORK, 'guides.html');
  fs.writeFileSync(tmp, html);
  await page.goto('file:///' + tmp.replace(/\\/g, '/'), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const pdf = await page.pdf({ path: OUT, format: 'A4', printBackground: true, preferCSSPageSize: true });
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g) || []).length;
  fs.writeFileSync(MD, `| # | URL | SEO title | Chars | Description chars | Search intent | H1 |\n| --- | --- | --- | ---: | ---: | --- | --- |\n` +
    guides.map((g, i) => `| ${i + 1} | ${g.url} | ${g.title.replace(/\|/g, '\\|')} | ${g.title.length} | ${g.description.length} | ${g.intent} | ${g.h1} |`).join('\n') + '\n');
  console.log(`guides: ${guides.length}, ${pages} pages → ${path.relative(REPO, OUT)}`);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
