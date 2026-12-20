/* Marketing campaigns only. Household invitation/referral codes never enter
   this module. Static badge links remain usable without JavaScript. */
(function (root) {
  'use strict';
  var CHANNELS = {
    ig: 'instagram', tt: 'tiktok', yt: 'youtube', fb: 'facebook',
    th: 'threads', x: 'x', li: 'linkedin', rd: 'reddit', pn: 'pinterest',
    ph: 'producthunt', hn: 'hackernews', pl: 'peerlist', un: 'uneed',
    ih: 'indiehackers', dir: 'app_directory', nl: 'newsletter', net: 'personal_network'
  };
  // Existing social campaigns retain their original medium.
  var CHANNEL_MEDIUMS = {
    ph: 'community', hn: 'community', pl: 'community', un: 'directory',
    ih: 'community', dir: 'directory', nl: 'email', net: 'referral'
  };
  var MAX_LENGTH = 32;
  var ID_PATTERN = /^([a-z]{1,3})-([a-z0-9]+(?:-[a-z0-9]+)*)$/;
  function validateId(raw) {
    if (typeof raw !== 'string' || !raw.length || raw.length > MAX_LENGTH) return null;
    var id = raw.toLowerCase();
    var match = ID_PATTERN.exec(id);
    if (!match || !Object.prototype.hasOwnProperty.call(CHANNELS, match[1])) return null;
    return { id: id, channel: match[1], source: CHANNELS[match[1]],
      medium: CHANNEL_MEDIUMS[match[1]] || 'social' };
  }
  function parsePath(pathname) {
    var m = /^\/v(?:\/([^/]*))?\/?$/i.exec(pathname || '');
    if (!m) return { state: 'invalid', campaign: null };
    var segment = m[1] || '';
    if (!segment || /^index\.html$/i.test(segment)) return { state: 'none', campaign: null };
    var campaign = validateId(segment);
    return campaign ? { state: 'valid', campaign: campaign } : { state: 'invalid', campaign: null };
  }
  function analyticsPath(pathname) {
    var parsed = parsePath(pathname);
    return parsed.state === 'valid' ? '/v/' + parsed.campaign.id :
      parsed.state === 'none' ? '/v/' : '/v/invalid';
  }
  function fromLocation(loc) {
    if (/^\/v(\/|$)/i.test(loc.pathname)) return parsePath(loc.pathname);
    // Carry only validated marketing campaigns from "See how Equalize works".
    // No cookies, storage, household codes or arbitrary query forwarding.
    var raw = new URLSearchParams(loc.search || '').get('campaign');
    var campaign = validateId(raw);
    return { state: campaign ? 'valid' : raw ? 'invalid' : 'none', campaign: campaign };
  }
  function storeForDevice(nav) {
    nav = nav || {};
    var ua = nav.userAgent || '';
    // Do not guess for bots, desktop/legacy platforms, or Android variants
    // without a reliable Play Store destination. Never send these signals.
    if (/bot|crawler|spider|Windows|CrOS|Silk|Kindle|Android TV/i.test(ua)) return null;
    var apple = /iPhone|iPad/i.test(ua) ||
      (/Macintosh/i.test(ua) && nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
    var android = /Android/i.test(ua);
    if (apple && android) return null;
    return apple ? 'apple' : android ? 'google' : null;
  }
  function autoRedirect(doc, loc, parsed) {
    if (!/^\/v\//i.test(loc.pathname) || !parsed.campaign || doc.__equalizeAutoStarted) return;
    var params = new URLSearchParams(loc.search || '');
    var auto = params.getAll('auto');
    if (auto.length !== 1 || auto[0] !== '1') return;
    var store = storeForDevice(root.navigator);
    if (!store) return;
    var status = doc.querySelector('[data-auto-status]');
    if (!status) return;
    doc.__equalizeAutoStarted = true;
    status.hidden = false;
    var fallback = 'If the store does not open, choose a download button above.';
    status.textContent = 'Opening ' + (store === 'apple' ? 'the App Store' : 'Google Play') + '. ' + fallback;
    // Keep a manual-selection history entry so Back/reload cannot redirect in
    // a loop. If history cannot be updated, safely retain the selection page.
    params.delete('auto');
    try {
      root.history.replaceState(root.history.state, '', loc.pathname +
        (params.toString() ? '?' + params.toString() : '') + (loc.hash || ''));
    } catch (e) {
      status.textContent = 'Choose a download button above to open your store.';
      return;
    }
    var pending = true;
    function cancel() {
      pending = false;
      root.clearTimeout(timer);
      status.textContent = 'Choose a download button above to open your store.';
    }
    // Give the fallback time to render and the existing analytics loader a
    // brief opportunity to load. Navigation never waits for analytics receipt.
    var timer = root.setTimeout(function () {
      if (!pending) return;
      pending = false;
      var stores = root.EqualizeStores;
      var destination = store === 'apple' ? stores.appleUrl(parsed.campaign) : stores.googleUrl(parsed.campaign);
      try {
        if (root.EqualizeAnalytics) root.EqualizeAnalytics.trackAutoRedirect(store, parsed.campaign.id);
      } catch (e) { /* Analytics failure must not prevent the store handoff. */ }
      try { loc.assign(destination); } catch (e) { status.textContent = fallback; }
    }, 600);
    function manualChoice(e) {
      if (pending && e.target && e.target.closest && e.target.closest('a')) cancel();
    }
    doc.addEventListener('click', manualChoice, true);
    doc.addEventListener('auxclick', manualChoice, true);
    root.addEventListener('pagehide', cancel, { once: true });
  }
  function init(doc, loc) {
    doc = doc || root.document;
    loc = loc || root.location;
    if (!/^(?:\/|\/index\.html|\/v(?:\/.*)?)$/i.test(loc.pathname)) return;
    var stores = root.EqualizeStores;
    if (!stores) return;
    var parsed = fromLocation(loc);
    doc.querySelectorAll('a[data-store]').forEach(function (link) {
      var store = link.getAttribute('data-store');
      if (store !== 'apple' && store !== 'google') return;
      link.href = store === 'apple' ? stores.appleUrl(parsed.campaign) : stores.googleUrl(parsed.campaign);
      if (link.__equalizeTracked) return;
      link.__equalizeTracked = true;
      function track(e) {
        if (e.type === 'auxclick' && e.button !== 1) return;
        if (root.EqualizeAnalytics) {
          root.EqualizeAnalytics.trackStoreClick(store, link.getAttribute('data-placement'),
            parsed.campaign ? parsed.campaign.id : parsed.state);
        }
      }
      link.addEventListener('click', track);
      link.addEventListener('auxclick', track);
    });
    var more = doc.querySelector('[data-campaign-home]');
    if (more && parsed.campaign) more.href = '/?campaign=' + encodeURIComponent(parsed.campaign.id);
    autoRedirect(doc, loc, parsed);
    return parsed;
  }
  var api = { CHANNELS: CHANNELS, MAX_LENGTH: MAX_LENGTH, validateId: validateId,
    parsePath: parsePath, analyticsPath: analyticsPath, fromLocation: fromLocation,
    storeForDevice: storeForDevice, init: init };
  root.EqualizeCampaign = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.document) {
    if (root.document.readyState === 'loading') {
      root.document.addEventListener('DOMContentLoaded', function () { init(); });
    } else { init(); }
  }
})(typeof window !== 'undefined' ? window : globalThis);
