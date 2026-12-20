/* Derived pricing values from data/pricing.json, shared by tests, release
   checks and (from W03) Eleventy templates. Pure functions, no I/O beyond
   reading the JSON next to this file. */
'use strict';
const pricing = require('./pricing.json');

// Work in pence to avoid floating-point drift.
const pence = amount => Math.round(amount * 100);

function format(amountPence) {
  return pricing.currencySymbol + (amountPence / 100).toFixed(2);
}

function derive(data = pricing) {
  const monthly = pence(data.plans.monthly.amount);
  const annual = pence(data.plans.annual.amount);
  const twelveMonthly = monthly * 12;
  const savingPence = twelveMonthly - annual;
  return {
    monthly: format(monthly),
    annual: format(annual),
    // Rounded DOWN so the advertised saving is never overstated (30.35% -> 30%).
    annualSavingPercent: Math.floor((savingPence / twelveMonthly) * 100),
    annualSavingAmount: format(savingPence),
    // Nearest penny, always shown as approximate ("about").
    annualMonthlyEquivalent: format(Math.round(annual / 12)),
    trialDays: data.trialDays
  };
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December'];
const isIsoDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
// "2026-12-22" -> "22 December 2026" (UK style, no timezone dependence).
function longDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/* Store availability of the new prices. A store counts as live only with a
   verifiedLiveOn date; a schedule never counts. */
function transition(data = pricing, today = new Date().toISOString().slice(0, 10)) {
  const stores = Object.entries(data.stores).map(([key, s]) => ({ key, ...s }));
  const live = stores.filter(s => isIsoDate(s.verifiedLiveOn) && s.verifiedLiveOn <= today);
  const pending = stores.filter(s => !live.includes(s)).map(s => ({
    key: s.key, label: s.label, slug: s.key.replace(/[A-Z]/g, c => '-' + c.toLowerCase()),
    scheduledFrom: s.scheduledFrom || null,
    scheduledFromText: isIsoDate(s.scheduledFrom) ? longDate(s.scheduledFrom) : null,
    scheduleHasPassed: isIsoDate(s.scheduledFrom) && s.scheduledFrom < today,
    currentMonthly: s.currentPrices ? format(pence(s.currentPrices.monthly)) : null,
    currentAnnual: s.currentPrices ? format(pence(s.currentPrices.annual)) : null
  }));
  return { active: pending.length > 0, live: live.map(s => s.label), pending };
}

module.exports = { pricing, derive, format, transition, longDate, isIsoDate };
