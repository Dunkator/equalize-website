/* Household links: deliberately no analytics and no persistent storage. */
(function (root) {
  'use strict';
  function parsePath(pathname) {
    var match = /^\/(join|challenge)\/([^/]+)\/?$/.exec(pathname || '');
    if (!match || match[2] === 'index.html') return null;
    var code;
    try { code = decodeURIComponent(match[2]); } catch (e) { return null; }
    // Release-generated eight-character codes. Preserve referral case.
    if (!/^[A-HJ-NP-Z2-9]{8}$/i.test(code)) return null;
    return { kind: match[1], code: code };
  }
  function init(doc, loc, nav) {
    doc = doc || root.document;
    loc = loc || root.location;
    nav = nav || root.navigator;
    var parsed = parsePath(loc.pathname);
    if (!parsed || !root.EqualizeStores) return;
    var code = doc.getElementById('link-code');
    var details = doc.getElementById('link-details');
    if (code && details) { code.textContent = parsed.code; details.hidden = false; }
    var google = doc.querySelector('[data-store="google"]');
    var destination = parsed.kind === 'challenge'
      ? root.EqualizeStores.referralUrl(parsed.code) : root.EqualizeStores.googleUrl();
    if (google) google.href = destination;
    // Preserve the Android challenge redirect and its exact payload.
    // Invitations stay visible so visitors can retain the code before installing.
    // iOS stays on the fallback: current release entitlements do not prove
    // that reopening the link can hand off to the installed app.
    if (parsed.kind === 'challenge' && /android/i.test(nav.userAgent || '')) loc.replace(destination);
    return parsed;
  }
  var api = { parsePath: parsePath, init: init };
  root.EqualizeLinkFallback = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.document) {
    if (root.document.readyState === 'loading') {
      root.document.addEventListener('DOMContentLoaded', function () { init(); });
    } else { init(); }
  }
})(typeof window !== 'undefined' ? window : globalThis);
