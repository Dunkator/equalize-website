/* Shared store destinations. Activate this revision by deployment promotion,
   never by the visitor's clock. No household identifiers are stored here. */
(function (root) {
  'use strict';
  var CONFIG = {
    appleUrl: 'https://apps.apple.com/app/id6822657088',
    googleUrl: 'https://play.google.com/store/apps/details?id=com.equalizehousehold.app',
    // Only populate from a real App Store Connect campaign link. Never guess.
    appleProviderToken: ''
  };
  function appleUrl(campaign) {
    // Before App Store Connect issues the real token, use the confirmed
    // standard listing URL. Website campaign/click measurement still works.
    if (!campaign || !/^[0-9]+$/.test(CONFIG.appleProviderToken)) return CONFIG.appleUrl;
    var params = new URLSearchParams({ ct: campaign.id, mt: '8' });
    if (/^[0-9]+$/.test(CONFIG.appleProviderToken)) params.set('pt', CONFIG.appleProviderToken);
    return CONFIG.appleUrl + '?' + params.toString();
  }
  function googleUrl(campaign) {
    if (!campaign) return CONFIG.googleUrl;
    var payload = 'utm_source=' + encodeURIComponent(campaign.source) +
      '&utm_medium=' + encodeURIComponent(campaign.medium || 'social') +
      '&utm_campaign=' + encodeURIComponent(campaign.id);
    return CONFIG.googleUrl + '&referrer=' + encodeURIComponent(payload);
  }
  function referralUrl(code) {
    if (!code) return CONFIG.googleUrl;
    // Existing app/backend contract: keep keys and values unchanged.
    var payload = 'referralCode=' + encodeURIComponent(code) +
      '&sourceType=household_referral&campaign=day7_challenge';
    return CONFIG.googleUrl + '&referrer=' + encodeURIComponent(payload);
  }
  var api = { CONFIG: CONFIG, appleUrl: appleUrl, googleUrl: googleUrl, referralUrl: referralUrl };
  root.EqualizeStores = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
