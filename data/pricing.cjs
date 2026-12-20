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

module.exports = { pricing, derive, format };
