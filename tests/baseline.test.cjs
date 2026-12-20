/* W02 production-baseline regression tests: canonical host, sitemap, pricing,
   marketing accuracy, foundational accessibility, security headers and route
   preservation. Route checks use scripts/local-preview.cjs, an emulation of
   vercel.json, so they prove configuration intent, not Vercel's behaviour. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
const { derive, pricing, transition } = require('../data/pricing.cjs');
const preview = require('../scripts/local-preview.cjs');

const APEX = 'https://equalizeapp.com';
const INDEXABLE = {
  'index.html': '/', 'privacy.html': '/privacy.html', 'terms.html': '/terms.html',
  'account-deletion.html': '/account-deletion.html', 'equalize-insights.html': '/equalize-insights.html',
  'trust.html': '/trust.html'
};
const PRIVATE = ['v/index.html', 'join/index.html', 'challenge/index.html'];
const ALL_HTML = [...Object.keys(INDEXABLE), ...PRIVATE];
const MARKETING = ['index.html', 'v/index.html'];

function deployableTextFiles() {
  const ignored = read('.vercelignore').split('\n').map(l => l.trim().replace(/\/$/, '')).filter(Boolean);
  return execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' })
    .split('\n').filter(Boolean)
    .filter(f => fs.existsSync(path.join(root, f)))
    .filter(f => !ignored.includes(f.split('/')[0]) && !/^\.(git|vercelignore)/.test(f))
    .filter(f => /\.(html|xml|txt|js|json|webmanifest|css)$/.test(f) || f.endsWith('apple-app-site-association'));
}

/* ---------- Technical SEO ---------- */

test('every indexable page has an apex canonical and og:url equal to its own URL', () => {
  for (const [file, urlPath] of Object.entries(INDEXABLE)) {
    const html = read(file);
    const canonicals = [...html.matchAll(/<link rel="canonical" href="([^"]+)">/g)].map(m => m[1]);
    assert.deepEqual(canonicals, [APEX + urlPath], file);
    assert.match(html, new RegExp(`<meta property="og:url" content="${(APEX + urlPath).replace(/\./g, '\\.')}">`), file);
    assert.doesNotMatch(html, /name="robots" content="[^"]*noindex/, file);
  }
});

test('no deployable file references the redirecting www host', () => {
  const files = deployableTextFiles();
  assert.ok(files.includes('index.html') && files.includes('sitemap.xml') && files.includes('robots.txt'));
  for (const file of files) assert.doesNotMatch(read(file), /www\.equalizeapp\.com/, file);
});

test('household and campaign routes keep noindex; campaign page has no conflicting canonical', () => {
  for (const file of PRIVATE) {
    const html = read(file);
    assert.match(html, /<meta name="robots" content="noindex">/, file);
    assert.doesNotMatch(html, /rel="canonical"/, file);
  }
});

test('robots.txt keeps all crawlers allowed (policy unchanged) and references the apex sitemap', () => {
  const robots = read('robots.txt');
  assert.match(robots, /^User-agent: \*$/m);
  assert.match(robots, /^Allow: \/$/m);
  assert.doesNotMatch(robots, /Disallow/i, 'crawler permissions are a founder decision; W02 must not change them');
  assert.match(robots, /^Sitemap: https:\/\/equalizeapp\.com\/sitemap\.xml$/m);
});

test('sitemap lists exactly the indexable apex URLs with accurate lastmod dates', () => {
  const xml = read('sitemap.xml');
  const entries = [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>\s*<\/url>/g)]
    .map(m => ({ loc: m[1], lastmod: m[2] }));
  assert.deepEqual(entries.map(e => e.loc).sort(), Object.values(INDEXABLE).map(p => APEX + p).sort());
  const months = { January: '01', February: '02', March: '03', April: '04', May: '05', June: '06', July: '07',
    August: '08', September: '09', October: '10', November: '11', December: '12' };
  for (const { loc, lastmod } of entries) {
    assert.match(lastmod, /^\d{4}-\d{2}-\d{2}$/, loc);
    assert.ok(new Date(lastmod + 'T00:00:00Z').getTime() <= Date.now(), `${loc} lastmod is in the future`);
    const file = Object.keys(INDEXABLE).find(f => APEX + INDEXABLE[f] === loc);
    const visible = /Last updated: (\d{1,2}) (\w+) (\d{4})/.exec(read(file));
    if (visible) {
      const iso = `${visible[3]}-${months[visible[2]]}-${visible[1].padStart(2, '0')}`;
      assert.equal(lastmod, iso, `${file}: sitemap lastmod must match the page's "Last updated" date`);
    }
  }
});

test('/index.html permanently redirects to / and internal links avoid the redirect', () => {
  const config = JSON.parse(read('vercel.json'));
  assert.deepEqual(config.redirects, [{ source: '/index.html', destination: '/', permanent: true }]);
  for (const file of ALL_HTML) assert.doesNotMatch(read(file), /href="(?:\/)?index\.html/, file);
});

/* ---------- Pricing and marketing accuracy ---------- */

test('derived pricing values are mathematically correct for the configured UK prices', () => {
  assert.equal(pricing.region, 'UK');
  assert.equal(pricing.currency, 'GBP');
  const d = derive();
  const monthlyPence = Math.round(pricing.plans.monthly.amount * 100);
  const annualPence = Math.round(pricing.plans.annual.amount * 100);
  assert.equal(d.annualSavingPercent, Math.floor(100 * (monthlyPence * 12 - annualPence) / (monthlyPence * 12)));
  assert.equal(d.annualMonthlyEquivalent, '£' + (Math.round(annualPence / 12) / 100).toFixed(2));
  // Founder-approved W02 values, asserted literally as a guard against silent data edits.
  assert.deepEqual(d, { monthly: '£2.99', annual: '£24.99', annualSavingPercent: 30, annualSavingAmount: '£10.89',
    annualMonthlyEquivalent: '£2.08', trialDays: 7 });
  // Derivation edge cases: never overstate the saving.
  const sample = derive({ ...pricing, plans: { monthly: { amount: 3.99 }, annual: { amount: 34.99 } } });
  assert.equal(sample.annualSavingPercent, 26); // 26.92% rounds down, not up to 27%
  assert.equal(sample.annualMonthlyEquivalent, '£2.92');
});

test('homepage prices match data/pricing.json and no other amounts appear on marketing pages', () => {
  const d = derive();
  const home = read('index.html');
  const expected = { monthly: d.monthly, annual: d.annual, 'annual-saving-percent': String(d.annualSavingPercent),
    'annual-monthly-equivalent': d.annualMonthlyEquivalent, 'annual-saving-amount': d.annualSavingAmount };
  for (const [key, value] of Object.entries(expected)) {
    const found = [...home.matchAll(new RegExp(`data-price="${key}">([^<]+)<`, 'g'))].map(m => m[1]);
    assert.deepEqual(found, [value], key);
  }
  const allowed = new Set([d.monthly, d.annual, d.annualMonthlyEquivalent, d.annualSavingAmount]);
  // Current prices on stores still pending the change may appear only in the transitional notice.
  for (const p of transition().pending) { allowed.add(p.currentMonthly); allowed.add(p.currentAnnual); }
  for (const file of MARKETING) {
    for (const [amount] of read(file).matchAll(/£\d+(?:\.\d{2})?/g)) assert.ok(allowed.has(amount), `${file}: ${amount}`);
  }
  assert.match(home, new RegExp(`Save <span data-price="annual-saving-percent">${d.annualSavingPercent}</span>%`));
});

test('UK pricing is distinguished from store pricing elsewhere, with trial and renewal qualifications', () => {
  const home = read('index.html');
  const terms = /<p class="pricing-terms[^>]*>([\s\S]*?)<\/p>/.exec(home)[1];
  assert.match(terms, /Prices shown are for the UK, in pounds sterling/);
  assert.match(terms, /Outside the UK, the App Store or Google Play sets the price in your local currency/);
  assert.match(terms, /eligible new subscribers/);
  assert.match(terms, /renews each month or year until you cancel/);
  assert.ok(home.indexOf('class="pricing-terms') > home.indexOf('class="pricing-cards"'));
  for (const claim of home.match(/7-day free trial(?! welcome)[^<]*/g)) {
    if (/Start your free 7-day trial/.test(claim)) continue;
    assert.match(claim, /eligible new subscribers/, claim);
  }
});

test('outdated pricing and trial screenshots are removed from the site and repository', () => {
  for (const img of ['pricing', 'trial']) {
    assert.ok(!fs.existsSync(path.join(root, `images/${img}.jpeg`)), img);
    for (const file of deployableTextFiles()) assert.doesNotMatch(read(file), new RegExp(`${img}\\.jpe?g`), file);
  }
});

test('per-platform availability notice matches verified store status (transitional pricing)', () => {
  const t = transition();
  const home = read('index.html');
  const m = /<p class="pricing-availability[^"]*"[^>]*>([\s\S]*?)<\/p>/.exec(home);
  if (!t.active) { assert.equal(m, null, 'remove the transitional notice once every store is verified'); return; }
  assert.ok(m, 'a store is pending: the transitional notice must be present');
  const text = m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  assert.ok(t.live.length >= 1, 'transitional release needs at least one verified store');
  for (const label of t.live) assert.ok(text.includes(`live on ${label}`), label);
  for (const p of t.pending) {
    for (const s of [p.label, p.scheduledFromText, p.currentMonthly, p.currentAnnual]) assert.ok(text.includes(s), `${p.label}: ${s}`);
    assert.doesNotMatch(text, new RegExp(`live on ${p.label}`), `${p.label} must not be described as live`);
  }
  assert.ok(home.indexOf('id="pricing-availability"') < home.indexOf('class="pricing-cards"'), 'notice precedes the price cards');
  // Founder decision (20 Dec 2026): Android confirmed live; Apple scheduled, not verified.
  assert.equal(pricing.stores.googlePlay.verifiedLiveOn, '2026-12-20');
  assert.equal(pricing.stores.appStore.scheduledFrom, '2026-12-22');
});

test('store verification dates are never in the future or earlier than a schedule', () => {
  const today = new Date().toISOString().slice(0, 10);
  for (const [key, s] of Object.entries(pricing.stores)) {
    if (s.verifiedLiveOn === null) continue;
    assert.match(s.verifiedLiveOn, /^\d{4}-\d{2}-\d{2}$/, key);
    assert.ok(s.verifiedLiveOn <= today, `${key} verifiedLiveOn is in the future`);
    if (s.scheduledFrom) assert.ok(s.verifiedLiveOn >= s.scheduledFrom, `${key} verified before its scheduled date`);
  }
});

test('unsupported or unverified claims identified in W01 are no longer published', () => {
  const banned = [/priority support/i, /one tap/i, /credit any remaining/i, /unlimited household/i,
    /until day 8/i, /reminder before/i, /send you a reminder/i, /web version is on the roadmap/i,
    /switch plans at any time from within the app/i, /industry-standard encryption/i, /in transit and at rest/i,
    /we never sell your data/i];
  for (const file of MARKETING) for (const re of banned) assert.doesNotMatch(read(file), re, `${file}: ${re}`);
});

function runGate(htmlFile) {
  try {
    return { status: 0, out: execFileSync(process.execPath, ['scripts/check-pricing-release.cjs', ...(htmlFile ? [htmlFile] : [])], { cwd: root, encoding: 'utf8', stdio: 'pipe' }) };
  } catch (e) { return { status: e.status, out: e.stdout }; }
}

test('pricing release gate: transitional pass with an accurate notice, blocked without it', () => {
  const t = transition();
  const gate = runGate();
  if (!t.active) assert.match(gate.out, /PASS/);
  else if (t.live.length) { assert.equal(gate.status, 0, gate.out); assert.match(gate.out, /TRANSITIONAL/); }
  else { assert.equal(gate.status, 1, gate.out); }
  // Removing or falsifying the notice must block the release.
  const tmp = path.join(require('node:os').tmpdir(), `eq-gate-${process.pid}.html`);
  try {
    const home = read('index.html');
    fs.writeFileSync(tmp, home.replace(/<p class="pricing-availability[\s\S]*?<\/p>/, ''));
    if (t.active) assert.equal(runGate(tmp).status, 1, 'missing notice must block');
    fs.writeFileSync(tmp, home.replace('22 December 2026', '1 December 2026'));
    if (t.active) assert.equal(runGate(tmp).status, 1, 'wrong schedule must block');
  } finally { fs.rmSync(tmp, { force: true }); }
});

/* ---------- Foundational accessibility ---------- */

function cssTokens() {
  const css = read('styles.css');
  const rootBlock = /:root\s*\{([\s\S]*?)\n\}/.exec(css)[1];
  return Object.fromEntries([...rootBlock.matchAll(/(--[\w-]+):\s*(#[0-9A-Fa-f]{6})/g)].map(m => [m[1], m[2]]));
}
function contrast(a, b) {
  const lum = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

test('colour tokens used for text meet WCAG AA 4.5:1', () => {
  const t = cssTokens();
  const pairs = [
    ['#FFFFFF', t['--green-strong'], 'white on primary buttons / featured card / CTA'],
    [t['--green-strong'], t['--bg'], 'green text on page background'],
    [t['--green-strong'], '#FFFFFF', 'green text on white'],
    [t['--green-strong'], t['--green-light'], 'green text on mint'],
    [t['--green-deeper'], t['--green-light'], 'eyebrow / feature tags'],
    ['#FFFFFF', t['--green-deeper'], 'white on deeper green'],
    [t['--text-light'], '#FFFFFF', 'light text on white'],
    [t['--text-light'], t['--bg'], 'light text on background'],
    [t['--text-muted'], t['--bg'], 'muted text on background'],
    [t['--text-muted-strong'], t['--green-light'], 'body text on mint section']
  ];
  for (const [fg, bg, label] of pairs) assert.ok(contrast(fg, bg) >= 4.5, `${label}: ${contrast(fg, bg).toFixed(2)}`);
});

test('text-bearing components no longer sit on the low-contrast brand green', () => {
  const css = read('styles.css') + read('v/index.html');
  for (const selector of ['.btn-primary', '.pricing-card--featured', '.step-number']) {
    const block = new RegExp(selector.replace('.', '\\.') + '\\s*\\{([^}]*)\\}').exec(css)[1];
    assert.match(block, /background: var\(--green-strong\)/, selector);
  }
  assert.doesNotMatch(css, /linear-gradient\(135deg, var\(--green\) /, 'gradients behind white text start at --green-strong');
  assert.doesNotMatch(css, /color: var\(--green\);/, 'use --green-strong or --green-deeper for green text');
});

test('every image declares dimensions; below-the-fold screenshots lazy-load, hero images do not', () => {
  for (const file of ALL_HTML) {
    for (const [tag] of read(file).matchAll(/<img\b[^>]*>/g)) {
      assert.match(tag, /\swidth="\d+"/, `${file}: ${tag}`);
      assert.match(tag, /\sheight="\d+"/, `${file}: ${tag}`);
    }
  }
  const home = read('index.html');
  for (const [tag] of home.matchAll(/<img\b[^>]*class="(?:fp-img|ss-img|cta-img)"[^>]*>/g)) assert.match(tag, /loading="lazy"/, tag);
  for (const [tag] of home.matchAll(/<img\b[^>]*class="phone-screenshot"[^>]*>/g)) assert.doesNotMatch(tag, /loading="lazy"/, tag);
  assert.match(read('styles.css'), /img \{ display: block; max-width: 100%; height: auto; \}/);
});

test('FAQ uses native details/summary so answers work without JavaScript', () => {
  const home = read('index.html');
  const items = home.match(/<details class="faq-item[^"]*" name="faq">\s*<summary class="faq-q">/g) || [];
  assert.equal(items.length, 8);
  assert.equal((home.match(/<\/details>/g) || []).length, 8);
  assert.doesNotMatch(home, /class="faq-q" aria-expanded/);
  const css = read('styles.css');
  assert.doesNotMatch(css, /\.faq-a\s*\{[^}]*max-height/);
  assert.match(css, /\.faq-item\[open\] \.faq-icon/);
  assert.doesNotMatch(read('script.js'), /faq-a|\.faq-q/);
});

test('mobile menu: closed links are not focusable or exposed; button only shown when operable', () => {
  const home = read('index.html');
  assert.match(home, /<div class="mobile-menu" id="mobile-menu">/);
  assert.match(home, /<button class="hamburger" id="hamburger" type="button" aria-label="Menu" aria-expanded="false" aria-controls="mobile-menu" hidden>/);
  const css = read('styles.css');
  assert.match(/\.mobile-menu \{([^}]*)\}/.exec(css)[1], /visibility: hidden/);
  assert.match(/\.mobile-menu\.is-open \{([^}]*)\}/.exec(css)[1], /visibility: visible/);
  assert.match(css, /\.hamburger\[hidden\] \{ display: none !important; \}/);
  const js = read('script.js');
  assert.match(js, /hamburger\.hidden = false/);
  assert.match(js, /focusout/);
  assert.doesNotMatch(js, /aria-hidden/);
});

/* ---------- Security headers and preserved configuration ---------- */

const ORIGINAL_REWRITES = [
  { source: '/challenge/:code', destination: '/challenge/index.html' },
  { source: '/join/:code', destination: '/join/index.html' },
  { source: '/v/:campaign', destination: '/v/index.html' }
];

test('rewrites and Apple association content type are preserved exactly', () => {
  const config = JSON.parse(read('vercel.json'));
  assert.deepEqual(config.rewrites, ORIGINAL_REWRITES);
  const aasa = config.headers.filter(r => r.source === '/.well-known/apple-app-site-association');
  assert.deepEqual(aasa, [{ source: '/.well-known/apple-app-site-association', headers: [{ key: 'Content-Type', value: 'application/json' }] }]);
  assert.equal(config.headers[config.headers.length - 1], aasa[0], 'AASA rule stays last so its Content-Type wins');
});

function csp() {
  const config = JSON.parse(read('vercel.json'));
  const all = config.headers.find(r => r.source === '/(.*)');
  const map = Object.fromEntries(all.headers.map(h => [h.key, h.value]));
  return { map, directives: Object.fromEntries(map['Content-Security-Policy'].split(';').map(d => d.trim().split(/\s+/)).map(([k, ...v]) => [k, v])) };
}

test('baseline security headers apply to every path', () => {
  const { map, directives } = csp();
  assert.equal(map['X-Content-Type-Options'], 'nosniff');
  assert.equal(map['X-Frame-Options'], 'DENY');
  assert.equal(map['Referrer-Policy'], 'strict-origin-when-cross-origin');
  assert.match(map['Permissions-Policy'], /camera=\(\).*microphone=\(\).*geolocation=\(\)/);
  assert.deepEqual(directives['default-src'], ["'self'"]);
  assert.deepEqual(directives['frame-ancestors'], ["'none'"]);
  assert.deepEqual(directives['object-src'], ["'none'"]);
  assert.deepEqual(directives['connect-src'], ["'self'"], 'Vercel Analytics posts to same-origin /_vercel/insights only');
  assert.ok(!directives['script-src'].includes("'unsafe-inline'") && !directives['script-src'].includes("'unsafe-eval'"));
  // Household pages keep their stricter document-level policy.
  for (const file of ['join/index.html', 'challenge/index.html']) assert.match(read(file), /name="referrer" content="no-referrer"/);
});

test('CSP script hashes exactly match the inline scripts served from Git (LF)', () => {
  const { directives } = csp();
  const hashes = new Set();
  for (const file of ALL_HTML) {
    for (const [, body] of read(file).matchAll(/<script>([\s\S]*?)<\/script>/g)) {
      hashes.add(`'sha256-${crypto.createHash('sha256').update(body, 'utf8').digest('base64')}'`);
    }
    for (const [tag] of read(file).matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)) {
      assert.doesNotMatch(tag, /src="(?:https?:)?\/\//, `${file}: external scripts would be blocked by CSP`);
    }
    assert.doesNotMatch(read(file), /\son[a-z]+="/, `${file}: inline event handlers would be blocked by CSP`);
  }
  const allowed = new Set(directives['script-src'].filter(v => v.startsWith("'sha256-")));
  assert.deepEqual([...allowed].sort(), [...hashes].sort());
});

test('CSP allows the only third-party origins the pages use (Google Fonts)', () => {
  const { directives } = csp();
  const thirdParty = new Set();
  for (const file of ALL_HTML) {
    for (const [, url] of read(file).matchAll(/(?:src|href)="(https:\/\/[^"/]+)/g)) thirdParty.add(url);
  }
  const navigationOnly = ['https://apps.apple.com', 'https://play.google.com'];
  for (const origin of thirdParty) {
    if (navigationOnly.includes(origin) || origin === APEX) continue; // links/metadata, not loaded resources
    if (origin === 'https://fonts.googleapis.com') assert.ok(directives['style-src'].includes(origin));
    else if (origin === 'https://fonts.gstatic.com') assert.ok(directives['font-src'].includes(origin));
    else assert.fail(`Unexpected third-party origin ${origin}`);
  }
});

/* ---------- Critical routes (vercel.json emulation) ---------- */

test('critical routes resolve as configured, with headers, and private files are not deployed', () => {
  const cases = [
    ['/', 200, 'index.html'], ['/privacy.html', 200, 'privacy.html'], ['/terms.html', 200, 'terms.html'],
    ['/account-deletion.html', 200, 'account-deletion.html'], ['/equalize-insights.html', 200, 'equalize-insights.html'],
    ['/trust.html', 200, 'trust.html'], ['/robots.txt', 200, 'robots.txt'], ['/sitemap.xml', 200, 'sitemap.xml'],
    ['/join/ABCD2345', 200, 'join/index.html'], ['/challenge/ABCD2345', 200, 'challenge/index.html'],
    ['/v/ig-launch', 200, 'v/index.html'], ['/v/ph-launch-20261217-p01', 200, 'v/index.html'], ['/v/', 200, 'v/index.html'],
    ['/.well-known/assetlinks.json', 200, '.well-known/assetlinks.json'],
    ['/.well-known/apple-app-site-association', 200, '.well-known/apple-app-site-association'],
    ['/store-links.js', 200, 'store-links.js'], ['/v/campaign.js', 200, 'v/campaign.js'], ['/analytics.js', 200, 'analytics.js'],
    ['/link-fallback.js', 200, 'link-fallback.js'], ['/images/badges/app-store.svg', 200, 'images/badges/app-store.svg'],
    ['/docs/campaign-links.md', 404], ['/tests/baseline.test.cjs', 404], ['/scripts/local-preview.cjs', 404],
    ['/data/pricing.json', 404], ['/images/pricing.jpeg', 404], ['/.git/config', 404], ['/vercel.json', 404]
  ];
  for (const [p, status, file] of cases) {
    const r = preview.resolve(p);
    assert.equal(r.status, status, p);
    if (file) assert.equal(r.file, file, p);
    assert.equal(r.headers['X-Content-Type-Options'], 'nosniff', p);
    assert.ok(r.headers['Content-Security-Policy'], p);
  }
  assert.equal(preview.resolve('/.well-known/apple-app-site-association').headers['Content-Type'], 'application/json');
  const redirect = preview.resolve('/index.html', '?campaign=ig-launch');
  assert.deepEqual([redirect.status, redirect.location], [308, '/?campaign=ig-launch']);
});
