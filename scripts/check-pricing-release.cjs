#!/usr/bin/env node
/* Pricing release gate. Run before promoting any deployment that shows prices:
     npm run build && node scripts/check-pricing-release.cjs [path/to/index.html]
   PASS          every store has verifiedLiveOn and no transitional notice remains.
   TRANSITIONAL  at least one store is verified live, and the homepage notice
                 accurately states which stores have the new prices, the
                 scheduled date and the current prices elsewhere (founder-approved
                 transitional release, 20 Dec 2026). Exits 0, with a warning if a
                 scheduled date has passed without verification.
   BLOCKED       anything else (exit 1). A schedule is never verification. Read-only. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { derive, transition } = require('../data/pricing.cjs');

// Checks the built homepage (run `npm run build` first) unless a path is given.
const htmlPath = process.argv[2] || path.join(__dirname, '..', '_site', 'index.html');
if (!fs.existsSync(htmlPath)) { console.log(`BLOCKED: ${htmlPath} not found; run npm run build first.`); process.exit(1); }
const html = fs.readFileSync(htmlPath, 'utf8');
const d = derive();
const t = transition();
const notice = /<p class="pricing-availability[^"]*"[^>]*data-pricing-transition="([^"]+)"[^>]*>([\s\S]*?)<\/p>/.exec(html);
const text = notice ? notice[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : '';

console.log(`Website prices (UK): ${d.monthly}/month, ${d.annual}/year (save ${d.annualSavingPercent}%, about ${d.annualMonthlyEquivalent}/month)`);
console.log(`  live: ${t.live.join(', ') || 'none'}; pending: ${t.pending.map(p => p.label).join(', ') || 'none'}`);
const problems = [], warnings = [];
if (!t.active) {
  if (notice) problems.push('All stores are verified but the transitional availability notice is still on the page.');
} else if (!t.live.length) {
  problems.push('No store has the new prices verified live.');
} else if (!notice) {
  problems.push('A store is pending but the homepage has no transitional availability notice.');
} else {
  for (const label of t.live) if (!text.includes(`live on ${label}`)) problems.push(`Notice does not say the prices are live on ${label}.`);
  for (const p of t.pending) {
    if (!p.scheduledFromText || !p.currentMonthly || !p.currentAnnual) { problems.push(`${p.label}: missing scheduledFrom or currentPrices in data/pricing.json.`); continue; }
    for (const s of [p.label, p.scheduledFromText, p.currentMonthly, p.currentAnnual]) {
      if (!text.includes(s)) problems.push(`Notice is missing "${s}" for ${p.label}.`);
    }
    if (p.scheduleHasPassed) warnings.push(`${p.label} was scheduled from ${p.scheduledFromText} but is not verified: check the live listing, then record verifiedLiveOn or update the notice.`);
  }
}
for (const w of warnings) console.log('WARNING: ' + w);
if (problems.length) {
  for (const p of problems) console.log('  - ' + p);
  console.log('BLOCKED: do not promote until pricing on the page matches verified store availability.');
  process.exit(1);
}
console.log(t.active
  ? `TRANSITIONAL: new prices verified on ${t.live.join(', ')}; the page states the scheduled change and current prices for ${t.pending.map(p => p.label).join(', ')}.`
  : 'PASS: all store prices verified live.');
process.exit(0);
