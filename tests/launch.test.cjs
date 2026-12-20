const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const paths = require('./helpers/paths.cjs'); // served files: _site/; repo files: root
const { root, read } = paths;
const stores = require('../src/store-links.js');
const campaigns = require('../src/v/campaign.js');
const fallback = require('../src/link-fallback.js');
const apple = 'https://apps.apple.com/app/id6822657088';
const google = 'https://play.google.com/store/apps/details?id=com.equalizehousehold.app';

function link(store, placement) {
  return { href: '', handlers: {}, getAttribute: name => ({ 'data-store': store, 'data-placement': placement })[name],
    addEventListener(name, fn) { this.handlers[name] = fn; } };
}
function analytics(options = {}) {
  const scripts = [], events = [];
  const window = {
    location: { href: 'https://equalizeapp.com' + (options.pathname || '/'), pathname: options.pathname || '/' },
    navigator: options.navigator || {}, EqualizeCampaign: campaigns,
    localStorage: { getItem: () => options.optOut ? '1' : null,
      setItem: () => { options.optOut = true; }, removeItem: () => { options.optOut = false; } },
    va: (...args) => events.push(args)
  };
  const document = { createElement: () => ({}), head: { appendChild: s => scripts.push(s) } };
  const context = vm.createContext({ window, document, URL });
  vm.runInContext(read('analytics.js'), context);
  return { window, scripts, events, context, api: window.EqualizeAnalytics };
}

test('confirmed store destinations; Apple uses standard URL until a real token is configured', () => {
  assert.equal(stores.appleUrl(), apple);
  assert.equal(stores.appleUrl(campaigns.validateId('ig-launch')), apple);
  assert.equal(stores.CONFIG.appleProviderToken, '');
  assert.equal(stores.googleUrl(), google);
});

test('Google marketing attribution retains its existing nested UTM contract', () => {
  const url = new URL(stores.googleUrl(campaigns.validateId('ig-launch')));
  assert.equal(url.searchParams.get('id'), 'com.equalizehousehold.app');
  assert.equal(url.searchParams.get('referrer'), 'utm_source=instagram&utm_medium=social&utm_campaign=ig-launch');
});

const launchChannels = [
  ['ph', 'producthunt', 'community'], ['hn', 'hackernews', 'community'],
  ['pl', 'peerlist', 'community'], ['un', 'uneed', 'directory'],
  ['ih', 'indiehackers', 'community'], ['dir', 'app_directory', 'directory'],
  ['nl', 'newsletter', 'email'], ['net', 'personal_network', 'referral']
];

test('all launch channels support arbitrary per-post IDs and correctly encoded Play attribution', () => {
  for (const [prefix, source, medium] of launchChannels) {
    for (const post of ['p01', 'p02']) {
      const id = `${prefix}-launch-20261217-${post}`;
      const campaign = campaigns.validateId(id);
      assert.equal(campaign.source, source);
      assert.equal(campaign.medium, medium);
      assert.equal(campaigns.parsePath('/v/' + id).campaign.id, id);
      const url = new URL(stores.googleUrl(campaign));
      assert.equal(url.origin + url.pathname, 'https://play.google.com/store/apps/details');
      assert.deepEqual([...url.searchParams.keys()], ['id', 'referrer']);
      assert.equal(url.searchParams.get('id'), 'com.equalizehousehold.app');
      assert.equal(url.searchParams.get('referrer'), `utm_source=${source}&utm_medium=${medium}&utm_campaign=${id}`);
      assert.equal(stores.appleUrl(campaign), apple);
    }
  }
  for (const prefix of ['ig', 'tt', 'yt', 'fb', 'th', 'x', 'li', 'rd', 'pn']) {
    assert.equal(campaigns.validateId(prefix + '-launch').medium, 'social');
  }
});

test('each post retains a distinct scrubbed pageview and two-property store events through the homepage', () => {
  for (const [prefix] of launchChannels) {
    for (const post of ['p01', 'p02']) {
      const id = `${prefix}-launch-20261217-${post}`;
      const a = analytics({ pathname: '/v/' + id });
      const beforeSend = a.events.find(e => e[0] === 'beforeSend')[1];
      const page = beforeSend({ type: 'pageview', url: `https://equalizeapp.com/v/${id.toUpperCase()}/?invite=ABCD2345#secret` });
      assert.equal(page.url, 'https://equalizeapp.com/v/' + id);
      global.EqualizeAnalytics = a.api;
      try {
        const more = {}, appleLink = link('apple', 'campaign'), googleLink = link('google', 'campaign');
        campaigns.init({ querySelectorAll: () => [appleLink, googleLink], querySelector: () => more },
          { pathname: '/v/' + id, search: '' });
        appleLink.handlers.click({ type: 'click', button: 0 });
        googleLink.handlers.click({ type: 'click', button: 0 });
        assert.equal(more.href, '/?campaign=' + id);
        const home = link('google', 'final');
        campaigns.init({ querySelectorAll: () => [home], querySelector: () => null },
          { pathname: '/', search: more.href.slice(1) + '&referralCode=ABCD2345' });
        assert.equal(home.href, googleLink.href);
        home.handlers.click({ type: 'click', button: 0 });
        const emitted = a.events.filter(e => e[0] === 'event').map(e => e[1]);
        assert.equal(emitted.length, 3);
        assert.deepEqual(emitted.map(e => e.data.platform), ['app_store', 'google_play', 'google_play']);
        for (const event of emitted) {
          assert.equal(event.name, 'store_click');
          assert.equal(event.data.campaign, id);
          assert.equal(Object.keys(event.data).length, 2);
          assert.ok(!JSON.stringify(event).includes('ABCD2345'));
        }
        // Homepage pageviews intentionally have no campaign query; events keep it.
        assert.equal(beforeSend({ type: 'pageview', url: 'https://equalizeapp.com' + more.href }).url,
          'https://equalizeapp.com/');
      } finally { delete global.EqualizeAnalytics; }
    }
  }
});

test('new channel IDs cannot bypass privacy opt-outs or household-page exclusion', () => {
  for (const [prefix] of launchChannels) {
    for (const config of [{ optOut: true }, { navigator: { globalPrivacyControl: true } },
      { navigator: { doNotTrack: '1' } }, { pathname: '/join/ABCD2345' }, { pathname: '/challenge/ABCD2345' }]) {
      const a = analytics(config);
      a.api.trackStoreClick('google', 'campaign', prefix + '-launch');
      assert.equal(a.events.length, 0);
      assert.equal(a.scripts.length, 0);
    }
  }
});

test('published campaign guide examples validate and use the existing wildcard rewrite', () => {
  const examples = [...read('docs/campaign-links.md').matchAll(/https:\/\/equalizeapp\.com\/v\/([a-z0-9-]+)/g)];
  assert.ok(examples.length >= 8);
  for (const [, id] of examples) {
    assert.ok(campaigns.validateId(id), id);
    assert.ok(id.length <= 30, id);
  }
  assert.ok(JSON.parse(read('vercel.json')).rewrites.some(r => r.source === '/v/:campaign' && r.destination === '/v/index.html'));
});

test('household referrals retain exact payload; no marketing parameters replace it', () => {
  const expected = google + '&referrer=referralCode%3DABCD2345%26sourceType%3Dhousehold_referral%26campaign%3Dday7_challenge';
  assert.equal(stores.referralUrl('ABCD2345'), expected);
  assert.equal(stores.referralUrl(), google);
});

test('marketing campaign validation rejects household codes and untrusted values', () => {
  for (const invalid of ['ABCD2345', 'join/ABCD2345', '<script>', 'xx-launch', 'ig-a--b', 'ig-%41', 'ig-' + 'a'.repeat(30)]) {
    assert.equal(campaigns.validateId(invalid), null, invalid);
  }
  assert.equal(campaigns.parsePath('/v/IG-LAUNCH/').campaign.id, 'ig-launch');
  assert.equal(campaigns.parsePath('/v/index.html').state, 'none');
  assert.equal(campaigns.analyticsPath('/v/ABCD2345'), '/v/invalid');
  assert.equal(campaigns.fromLocation({ pathname: '/', search: '?campaign=ig-launch&invite=ABCD2345' }).campaign.id, 'ig-launch');
  assert.equal(campaigns.fromLocation({ pathname: '/', search: '?referralCode=ABCD2345' }).campaign, null);
});

test('campaign page and homepage links keep attribution and emit one event per activation', () => {
  const appleLink = link('apple', 'campaign'), googleLink = link('google', 'campaign'), more = {};
  const events = [];
  global.EqualizeAnalytics = { trackStoreClick: (...args) => events.push(args) };
  const doc = { querySelectorAll: () => [appleLink, googleLink], querySelector: () => more };
  const loc = { pathname: '/v/ig-launch', search: '' };
  campaigns.init(doc, loc);
  campaigns.init(doc, loc);
  assert.equal(appleLink.href, apple);
  assert.equal(more.href, '/?campaign=ig-launch');
  googleLink.handlers.click({ type: 'click', button: 0 });
  googleLink.handlers.auxclick({ type: 'auxclick', button: 2 });
  googleLink.handlers.auxclick({ type: 'auxclick', button: 1 });
  assert.equal(events.length, 2);
  assert.deepEqual(events[0], ['google', 'campaign', 'ig-launch']);
  const homeLink = link('google', 'hero');
  campaigns.init({ querySelectorAll: () => [homeLink], querySelector: () => null }, { pathname: '/', search: '?campaign=ig-launch' });
  assert.equal(homeLink.href, googleLink.href);
  delete global.EqualizeAnalytics;
});

test('invitation code is visible after DOM readiness; iOS and Android retain manual join instructions', () => {
  for (const userAgent of ['iPhone', 'Android', 'Macintosh']) {
    const code = {}, details = { hidden: true }, googleLink = {};
    const doc = { getElementById: id => id === 'link-code' ? code : details, querySelector: () => googleLink };
    fallback.init(doc, { pathname: '/join/ABCD2345', replace: () => assert.fail('Invitation must remain visible') }, { userAgent });
    assert.equal(code.textContent, 'ABCD2345');
    assert.equal(details.hidden, false);
    assert.equal(googleLink.href, google);
  }
  assert.match(read('join/index.html'), /link-fallback\.js" defer/);
  assert.match(read('join/index.html'), /choose to join a household and enter the code/);
});

test('Android challenge redirect and visible badge use identical referral payload; iOS stays on fallback', () => {
  for (const userAgent of ['Android', 'iPhone', 'Macintosh']) {
    let redirected;
    const googleLink = {}, code = {}, details = {};
    const doc = { getElementById: id => id === 'link-code' ? code : details, querySelector: () => googleLink };
    fallback.init(doc, { pathname: '/challenge/ABCD2345', replace: url => { redirected = url; } }, { userAgent });
    assert.equal(googleLink.href, stores.referralUrl('ABCD2345'));
    assert.equal(redirected, userAgent === 'Android' ? googleLink.href : undefined);
  }
  assert.match(read('challenge/index.html'), /referral credit is not supported in this release/);
});

test('invalid and missing household codes never redirect or inject arbitrary data', () => {
  for (const pathname of ['/join/', '/challenge/index.html', '/join/%ZZ', '/join/%3Cscript%3E', '/challenge/ABCD2345/extra']) {
    assert.equal(fallback.parsePath(pathname), null);
    fallback.init({}, { pathname, replace: () => assert.fail('Unexpected redirect') }, { userAgent: 'Android' });
  }
});

test('analytics strips query/fragment, buckets invalid campaigns, excludes household paths', () => {
  const a = analytics();
  assert.equal(a.api.scrubUrl('/?invite=ABCD2345#secret'), 'https://equalizeapp.com/');
  assert.equal(a.api.scrubUrl('/v/ig-launch?referralCode=ABCD2345'), 'https://equalizeapp.com/v/ig-launch');
  assert.equal(a.api.scrubUrl('/v/ABCD2345'), 'https://equalizeapp.com/v/invalid');
  assert.equal(a.api.scrubUrl('/join/ABCD2345'), null);
  assert.equal(a.api.scrubUrl('/challenge/ABCD2345'), null);
  vm.runInContext(read('analytics.js'), a.context);
  assert.equal(a.scripts.length, 1);
});

test('GPC, DNT, opt-out and household pages prevent analytics loading AND events', () => {
  for (const config of [{ navigator: { globalPrivacyControl: true } }, { navigator: { doNotTrack: '1' } },
    { optOut: true }, { pathname: '/join/ABCD2345' }, { pathname: '/challenge/ABCD2345' }]) {
    const a = analytics(config);
    a.api.trackStoreClick('google', 'hero', 'ig-launch');
    assert.equal(a.scripts.length, 0);
    assert.equal(a.events.length, 0);
  }
});

test('outbound event properties are allowlisted and codes never appear in event data', () => {
  const a = analytics();
  a.api.trackStoreClick('google', 'hero', 'ABCD2345');
  const event = a.events.find(e => e[0] === 'event')[1];
  assert.equal(JSON.stringify(event), JSON.stringify({ name: 'store_click', data: { platform: 'google_play', campaign: 'none' } }));
  a.api.trackStoreClick('apple', 'ABCD2345', 'ig-launch');
  assert.equal(a.events.filter(e => e[0] === 'event').length, 1);
  a.api.setOptOut(true);
  a.api.trackStoreClick('apple', 'hero', 'ig-launch');
  const beforeSend = a.events.find(e => e[0] === 'beforeSend')[1];
  assert.equal(beforeSend({ url: 'https://equalizeapp.com/' }), null);
});

test('static download links survive JavaScript failure; all local assets and anchors exist', () => {
  for (const file of ['index.html', 'v/index.html', 'join/index.html', 'challenge/index.html']) {
    const html = read(file);
    assert.ok(html.includes(apple), file);
    assert.ok(html.includes(google), file);
    assert.doesNotMatch(html, /coming soon|launching soon|PLACEHOLDER/i);
    for (const match of html.matchAll(/(?:src|href)="(\/[^"?#]*|images\/[^"?#]*|[a-z-]+\.(?:js|css|html|svg))"/g)) {
      const asset = match[1];
      if (asset === '/') continue;
      assert.ok(fs.existsSync(path.join(paths.SITE, asset.replace(/^\//, ''))), `${file}: ${asset}`);
    }
  }
  const home = read('index.html');
  assert.ok(home.indexOf('id="download"') < home.indexOf('class="hero-visual"'));
  assert.doesNotMatch(home, /href="#pricing" class="btn/);
  assert.equal((home.match(/data-placement="hero"/g) || []).length, 2);
  assert.equal((home.match(/data-placement="final"/g) || []).length, 2);
  // W02: prices come from data/pricing.json (full checks in tests/baseline.test.cjs).
  const prices = require('../data/pricing.cjs').derive();
  assert.ok(home.includes(`data-price="monthly">${prices.monthly}<`));
  assert.ok(home.includes(`data-price="annual">${prices.annual}<`));
  // Old prices may appear only inside the transitional App Store notice (see baseline tests).
  const outsideNotice = home.replace(/<p class="pricing-availability[\s\S]*?<\/p>/, '');
  assert.doesNotMatch(outsideNotice, /£3\.99|£34\.99|£2\.92|£2\.66|£31\.99/);
  for (const match of home.matchAll(/href="#([^"#]+)"/g)) assert.ok(home.includes(`id="${match[1]}"`), match[1]);
});

test('household pages load no analytics and suppress referral headers', () => {
  for (const file of ['join/index.html', 'challenge/index.html']) {
    const html = read(file);
    assert.doesNotMatch(html, /analytics\.js|campaign\.js|window\.va|googleapis|wikimedia/);
    assert.match(html, /name="referrer" content="no-referrer"/);
    assert.match(html, /<noscript>/);
  }
});

test('association files match verified identifiers and preserve the Play certificate', () => {
  const appleAssociation = JSON.parse(read('.well-known/apple-app-site-association'));
  assert.equal(appleAssociation.applinks.details[0].appID, '95G9V7LVH9.com.equalizehousehold.app');
  assert.deepEqual(appleAssociation.applinks.details[0].paths, ['/challenge/*', '/join/*']);
  const android = JSON.parse(read('.well-known/assetlinks.json'));
  assert.equal(android[0].target.package_name, 'com.equalizehousehold.app');
  assert.ok(android[0].target.sha256_cert_fingerprints.includes('54:F6:2E:63:CC:85:F9:B6:5C:4A:C9:E0:7D:69:2E:55:E9:3D:53:8D:36:82:F9:09:96:C0:CD:4A:54:C5:ED:04'));
});

test('legal content is unchanged except shared CTA destination and the analytics disclosure', () => {
  for (const file of ['privacy.html', 'terms.html', 'account-deletion.html', 'equalize-insights.html', 'trust.html']) {
    const before = execFileSync('git', ['show', '28dac9a:' + file], { cwd: root, encoding: 'utf8' }).replace(/\r\n/g, '\n');
    let after = read(file).replace(/\r\n/g, '\n')
      // W02 (approved scope): apex canonical/og:url and root-relative homepage
      // links (because /index.html now redirects). Legal text must not change.
      .replace(/(<link rel="canonical" href="|<meta property="og:url" content=")https:\/\/equalizeapp\.com\//g, '$1https://www.equalizeapp.com/')
      .replace(/href="\/#/g, 'href="index.html#').replace(/href="\/"/g, 'href="index.html"')
      .replace(/href="index.html#download" class="btn/g, 'href="index.html#pricing" class="btn');
    // Brand-only normalisation: the header/footer logo and favicon links may change.
    const brand = html => html
      .replace(/<svg class="logo-icon"[^]*?<\/svg>|<img class="logo-icon"[^>]*>/g, '<LOGO>')
      .replace(/^[ \t]*<link rel="(?:icon|apple-touch-icon|manifest)"[^>]*>\n/gm, '');
    const stripDisclosure = html => file === 'privacy.html' ? html
      .replace(/<p>Some links we share on social media[^]*?<\/p>/, '')
      .replace(/<p>(?:When you follow a campaign link|Google Play links from marketing campaigns)[^]*?<\/p>/, '') : html;
    assert.equal(brand(stripDisclosure(after)), brand(stripDisclosure(before)), file);
  }
});

test('every page uses the official logo and icon set; no legacy logo or favicon remains', () => {
  const pages = ['index.html', 'privacy.html', 'terms.html', 'account-deletion.html', 'equalize-insights.html',
    'trust.html', 'v/index.html', 'join/index.html', 'challenge/index.html'];
  for (const file of pages) {
    const html = read(file);
    assert.doesNotMatch(html, /favicon\.svg|<svg class="logo-icon"/, file);
    for (const href of ['/favicon.ico', '/favicon-96x96.png', '/apple-touch-icon.png', '/site.webmanifest']) {
      assert.ok(html.includes(`href="${href}"`), `${file}: ${href}`);
    }
    for (const match of html.matchAll(/<img class="logo-icon"[^>]*>/g)) {
      assert.match(match[0], /width="36" height="36" alt=""/, file);
      for (const src of match[0].matchAll(/\/images\/brand\/[\w.-]+\.png/g)) {
        assert.ok(fs.existsSync(path.join(paths.SITE, src[0].slice(1))), `${file}: ${src[0]}`);
      }
    }
  }
  const manifest = JSON.parse(read('site.webmanifest'));
  for (const icon of manifest.icons) assert.ok(fs.existsSync(path.join(paths.SITE, icon.src.slice(1))), icon.src);
  assert.ok(!fs.existsSync(path.join(paths.SITE, 'favicon.svg')));
});
