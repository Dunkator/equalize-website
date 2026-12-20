#!/usr/bin/env node
/* Pricing release gate. Run before promoting any deployment that shows prices:
     node scripts/check-pricing-release.cjs
   Exits 0 only when every store in data/pricing.json has a verifiedLiveOn date
   (YYYY-MM-DD, not in the future), recorded after checking the live UK store
   listing or purchase sheet. A schedule is not verification. Read-only. */
'use strict';
const { pricing, derive } = require('../data/pricing.cjs');

const d = derive();
const today = new Date().toISOString().slice(0, 10);
let blocked = false;
console.log(`Website prices (${pricing.region}): ${d.monthly}/month, ${d.annual}/year (save ${d.annualSavingPercent}%, about ${d.annualMonthlyEquivalent}/month)`);
for (const [store, info] of Object.entries(pricing.stores)) {
  const date = info.verifiedLiveOn;
  const ok = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= today;
  if (!ok) blocked = true;
  console.log(`  ${ok ? 'verified' : 'NOT VERIFIED'}  ${store}${ok ? ` on ${date}` : ''}${info.scheduledFrom ? ` (scheduled from ${info.scheduledFrom})` : ''}`);
}
console.log(blocked
  ? 'BLOCKED: do not promote pricing changes until both stores show these prices live.'
  : 'PASS: both store prices verified live.');
process.exit(blocked ? 1 : 0);
