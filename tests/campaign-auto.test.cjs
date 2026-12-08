const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const campaigns = require('../v/campaign.js');
const stores = require('../store-links.js');

// Exercise production script order, DOM readiness, history, timer, link handlers
// and the real analytics wrapper together, without contacting any marketplace.
function page(options = {}) {
  const timers = new Map(), events = [], navigations = [], history = [], scripts = [];
  const docListeners = {}, windowListeners = {};
  let timerId = 0;
  const on = registry => (name, fn) => { (registry[name] ||= []).push(fn); };
  const status = { hidden: true, textContent: '' }, more = { href: '/' };
  const links = ['apple', 'google'].map(store => ({
    href: '', handlers: {}, getAttribute: key => ({ 'data-store': store, 'data-placement': 'campaign' })[key],
    addEventListener(name, fn) { this.handlers[name] = fn; }
  }));
  const pathname = options.pathname || '/v/ph-launch-20261217-p01';
  const search = options.search === undefined ? '?auto=1' : options.search;
  const location = { pathname, search, hash: '#download', href: 'https://equalizeapp.com' + pathname + search,
    assign(url) { if (options.navigationFails) throw Error('Blocked'); navigations.push(url); } };
  const document = {
    readyState: 'loading',
    querySelectorAll: () => links,
    querySelector: selector => selector === '[data-campaign-home]' ? more : selector === '[data-auto-status]' ? status : null,
    addEventListener: on(docListeners), createElement: () => ({}), head: { appendChild: s => scripts.push(s) }
  };
  const window = {
    document, location, navigator: options.navigator || { userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9)' },
    localStorage: { getItem: () => options.optOut ? '1' : null },
    va: (...args) => events.push(args), addEventListener: on(windowListeners),
    setTimeout(fn, delay) { assert.equal(delay, 600); timers.set(++timerId, fn); return timerId; },
    clearTimeout: id => timers.delete(id),
    history: { state: { existing: true }, replaceState(state, title, url) {
      if (options.historyFails) throw Error('History unavailable');
      history.push({ state, url });
      const parsed = new URL(url, location.href);
      Object.assign(location, { pathname: parsed.pathname, search: parsed.search, hash: parsed.hash, href: parsed.href });
    } }
  };
  const context = vm.createContext({ window, document, URL, URLSearchParams });
  for (const file of ['store-links.js', 'v/campaign.js', 'analytics.js']) vm.runInContext(read(file), context);
  (docListeners.DOMContentLoaded || []).forEach(fn => fn());
  return { window, document, context, status, links, more, history, events, scripts, navigations,
    flush() { const pending = [...timers.values()]; timers.clear(); pending.forEach(fn => fn()); },
    manual(index = 0, type = 'click') {
      const e = { type, button: type === 'auxclick' ? 1 : 0, target: { closest: () => links[index] } };
      (docListeners[type] || []).forEach(fn => fn(e));
      links[index].handlers[type](e);
    },
    pagehide() { (windowListeners.pagehide || []).forEach(fn => fn()); },
    customEvents() { return events.filter(e => e[0] === 'event').map(e => e[1]); }
  };
}

test('device routing includes iPad desktop mode and leaves uncertain/desktop signals alone', () => {
  for (const nav of [{ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' },
    { userAgent: 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)' },
    { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15', platform: 'MacIntel', maxTouchPoints: 5 }]) {
    assert.equal(campaigns.storeForDevice(nav), 'apple');
    const p = page({ navigator: nav });
    assert.equal(p.status.hidden, false);
    assert.equal(p.navigations.length, 0);
    p.flush();
    assert.deepEqual(p.navigations, [stores.CONFIG.appleUrl]);
    assert.equal(p.customEvents()[0].data.platform, 'app_store');
  }
  for (const nav of [{}, { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', maxTouchPoints: 10 },
    { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)', platform: 'MacIntel', maxTouchPoints: 0 },
    { userAgent: 'Mozilla/5.0 (X11; Linux x86_64)' }, { userAgent: 'Android iPhone' },
    { userAgent: 'Windows Phone Android' }, { userAgent: 'Android Googlebot' },
    { userAgent: 'Android Silk' }, { userAgent: 'Android TV' }]) {
    assert.equal(campaigns.storeForDevice(nav), null);
    const p = page({ navigator: nav });
    p.flush();
    assert.equal(p.navigations.length, 0);
    assert.equal(p.customEvents().length, 0);
    assert.equal(p.status.hidden, true);
    assert.equal(p.history.length, 0);
  }
});

test('Android phones/tablets reuse attributed badge URL and emit only one separate attempt event', () => {
  for (const ua of ['Mozilla/5.0 (Linux; Android 15; Pixel 9) Mobile', 'Mozilla/5.0 (Linux; Android 14; Tablet)']) {
    const p = page({ navigator: { userAgent: ua }, search: '?auto=1&invite=ABCD2345' });
    assert.equal(p.more.href, '/?campaign=ph-launch-20261217-p01');
    assert.equal(p.history.length, 1);
    assert.ok(!p.window.location.search.includes('auto'));
    assert.deepEqual(p.history[0].state, { existing: true });
    p.window.EqualizeCampaign.init(p.document, p.window.location);
    p.flush();
    p.flush();
    assert.deepEqual(p.navigations, [p.links[1].href]);
    const payload = new URL(p.navigations[0]).searchParams.get('referrer');
    assert.equal(payload, 'utm_source=producthunt&utm_medium=community&utm_campaign=ph-launch-20261217-p01');
    assert.equal(JSON.stringify(p.customEvents()), JSON.stringify([{ name: 'store_auto_redirect',
      data: { platform: 'google_play', campaign: 'ph-launch-20261217-p01' } }]));
    assert.ok(!JSON.stringify(p.customEvents()).includes('ABCD2345'));
    const beforeSend = p.events.find(e => e[0] === 'beforeSend')[1];
    assert.equal(beforeSend({ url: p.window.location.href }).url,
      'https://equalizeapp.com/v/ph-launch-20261217-p01');
    // A fresh page at the history entry (Back/reload) stays manual.
    const back = page({ search: p.window.location.search });
    back.flush();
    assert.equal(back.navigations.length, 0);
  }
});

test('automatic mode requires a valid campaign path and exactly one auto=1 parameter', () => {
  for (const options of [{ search: '' }, { search: '?auto=0' }, { search: '?auto=true' },
    { search: '?auto=1&auto=1' }, { search: '?auto=1&auto=0' }, { search: '?Auto=1' },
    { pathname: '/', search: '?campaign=ph-launch&auto=1' }, { pathname: '/v/' },
    { pathname: '/v/ABCD2345' }, { pathname: '/v/unknown-launch' },
    { pathname: '/join/ABCD2345' }, { pathname: '/challenge/ABCD2345' }]) {
    const p = page(options);
    p.flush();
    assert.equal(p.navigations.length, 0, JSON.stringify(options));
    assert.equal(p.customEvents().length, 0);
    assert.equal(p.status.hidden, true);
  }
  const manual = page({ search: '' });
  manual.manual(1);
  assert.equal(manual.customEvents()[0].name, 'store_click');
});

test('failed navigation keeps attributed manual badges; a fallback click is an intentional click', () => {
  const p = page({ navigationFails: true });
  p.flush();
  assert.match(p.status.textContent, /choose a download button/i);
  assert.equal(p.navigations.length, 0);
  p.manual(1);
  assert.deepEqual(p.customEvents().map(e => e.name), ['store_auto_redirect', 'store_click']);
  assert.equal(p.links[1].href, stores.googleUrl(campaigns.validateId('ph-launch-20261217-p01')));
  assert.equal(p.links[0].href, stores.CONFIG.appleUrl);
  const noHistory = page({ historyFails: true });
  noHistory.flush();
  assert.equal(noHistory.navigations.length, 0);
  assert.equal(noHistory.customEvents().length, 0);
  assert.match(noHistory.status.textContent, /Choose a download button/);
});

test('manual activation and page exit cancel pending redirects without recording an attempt', () => {
  for (const type of ['click', 'auxclick']) {
    const p = page();
    p.manual(0, type);
    p.flush();
    assert.equal(p.navigations.length, 0);
    assert.deepEqual(p.customEvents().map(e => e.name), ['store_click']);
  }
  const p = page();
  p.pagehide();
  p.flush();
  assert.equal(p.navigations.length, 0);
  assert.equal(p.customEvents().length, 0);
});

test('privacy opt-outs suppress redirect events without disabling store navigation', () => {
  for (const options of [{ optOut: true }, { navigator: { userAgent: 'Android', globalPrivacyControl: true } },
    { navigator: { userAgent: 'iPhone', doNotTrack: '1' } }]) {
    const p = page(options);
    p.flush();
    assert.equal(p.navigations.length, 1);
    assert.equal(p.events.length, 0);
    assert.equal(p.scripts.length, 0);
  }
  for (const pathname of ['/join/ABCD2345', '/challenge/ABCD2345']) {
    const p = page({ pathname });
    p.window.EqualizeAnalytics.trackAutoRedirect('google', 'ph-launch');
    assert.equal(p.events.length, 0);
  }
  const p = page({ search: '' });
  p.window.EqualizeAnalytics.trackAutoRedirect('google', 'ABCD2345');
  p.window.EqualizeAnalytics.trackAutoRedirect('arbitrary', 'ph-launch');
  assert.equal(p.customEvents().length, 0);
});

test('missing or failing analytics never blocks automatic handoff', () => {
  for (const replacement of [undefined, { trackAutoRedirect() { throw Error('Unavailable'); } }]) {
    const p = page();
    p.window.EqualizeAnalytics = replacement;
    p.flush();
    assert.equal(p.navigations.length, 1);
    assert.equal(p.customEvents().length, 0);
  }
});

test('documented offline generator uses the same validated destination builders', () => {
  const command = /node -e "([^"]+)" ph-launch-20261217-p01/.exec(read('docs/campaign-links.md'))[1];
  const output = execFileSync(process.execPath, ['-e', command, 'ph-launch-20261217-p01'], { cwd: root, encoding: 'utf8' });
  const c = campaigns.validateId('ph-launch-20261217-p01');
  assert.equal(output.trim(), 'Google Play: ' + stores.googleUrl(c) + '\nApp Store: ' + stores.appleUrl(c));
  assert.throws(() => execFileSync(process.execPath, ['-e', command, 'ABCD2345'], { cwd: root, stdio: 'pipe' }));
});
