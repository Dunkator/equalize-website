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
    return parsed;
  }
  var api = { CHANNELS: CHANNELS, MAX_LENGTH: MAX_LENGTH, validateId: validateId,
    parsePath: parsePath, analyticsPath: analyticsPath, fromLocation: fromLocation, init: init };
  root.EqualizeCampaign = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.document) {
    if (root.document.readyState === 'loading') {
      root.document.addEventListener('DOMContentLoaded', function () { init(); });
    } else { init(); }
  }
})(typeof window !== 'undefined' ? window : globalThis);
