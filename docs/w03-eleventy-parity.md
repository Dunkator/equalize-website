# W03 — Eleventy parity migration (20 December 2026)

Branch `w03/eleventy-parity`, based on the corrected W02 commit `4f24a43`.
Not merged or deployed to production. No visual change, no new pages or tools.

## Result

The Eleventy build serves **exactly the same 36 files, byte-for-byte**, as the
W02 static site (`tests/parity.test.cjs`). Routing, redirects and security
headers in `vercel.json` are unchanged; only build settings were added.

## Structure

```
src/                      Eleventy input (everything served comes from here)
  index.njk               homepage template (prices + transitional notice from data)
  privacy.njk, terms.njk, account-deletion.njk, equalize-insights.njk, trust.njk
                          legal pages: front matter + the original <main> body, unchanged
  sitemap.njk             sitemap.xml generated from page front matter
  _includes/layouts/legal.njk          shared legal-page layout
  _includes/partials/icons.njk         favicon/manifest links
  _includes/partials/footer.njk        footer (homepage and legal variants)
  _includes/partials/privacy-analytics-choice.njk
                          privacy opt-out inline script (byte-exact: its SHA-256 is in the CSP)
  _data/site.js           canonical origin (https://equalizeapp.com)
  _data/pricing.js        data/pricing.json + derived values + store transition state
  .well-known/, join/, challenge/, v/, images/, *.js, *.css, icons, manifest, robots.txt
                          copied byte-for-byte (passthrough), never templated
data/pricing.json, data/pricing.cjs   single pricing source (also used by tests and the gate)
eleventy.config.cjs       passthrough list, sitemap filter, dirs (src -> _site)
_site/                    build output (git-ignored); Vercel serves only this
```

Only `.njk` files are templates. App-link files, invitation/referral pages,
campaign pages and scripts are passthrough copies, so the build cannot alter
them (asserted by tests).

## Commands

```
npm ci                    # install (Eleventy 3.1.8, pinned, lockfile)
npm run build             # src/ -> _site/
npm test                  # build, then parity + all regression tests
npm run preview           # build, then serve _site/ locally with vercel.json rules
npm run check:pricing     # pricing release gate against _site/index.html
```

The documented offline campaign-link generator now requires
`./src/v/campaign.js` and `./src/store-links.js` (see `docs/campaign-links.md`).

## Vercel

`vercel.json` adds `framework: null`, `installCommand: npm ci`,
`buildCommand: npm run build`, `outputDirectory: _site`. These are repository
settings; no dashboard or account setting was changed. `package.json` pins
Node `24.x` through `engines`. `.vercelignore` no longer excludes `data/`
(the build reads it) and now excludes `_site/` (always rebuilt).

### Lockfile caveat (npm 11)

`npm install` on this machine (npm 11.9) wrote nunjucks' *optional* peer
`chokidar@3` and its macOS-only `fsevents` into `package-lock.json` as
extraneous, non-optional entries, which makes `npm ci` fail with
`EBADPLATFORM` (on Vercel's Linux builders too). Eleventy uses its own nested
`chokidar@4`, so the fix was `npm prune`. A parity test now fails if such
entries return; after any `npm install`, run `npm prune` before committing.
A clean LF checkout + `npm ci` + `npm run build` was verified to produce all
36 files raw byte-identical to W02 (no line-ending normalisation).

## Pricing transition, now automatic

The homepage notice is rendered from `data/pricing.json`. When the Apple price
is confirmed live, set `stores.appStore.verifiedLiveOn` to the confirmation
date and rebuild: the notice disappears and `npm run check:pricing` reports
PASS (simulated and verified on 20 Dec). No HTML edit is needed. The template
supports one pending store at a time (a test enforces this).

## Verification

- `npm test`: 58/58 pass (6 new parity tests + 52 existing, now run against
  `_site/`).
- Preview: verify with the W02 reference commit, because W03 must serve
  identical bytes:
  `node scripts/make-preview-check.cjs 4f24a43 > .local/preview-check.js`,
  then follow docs/w02-production-baseline.md section 8 on the W03 Preview URL.
  A pass proves on Vercel itself that the build is byte-identical to W02.

## Preview verification

Closed on 21 December 2026: see
[`w03-preview-verification.md`](w03-preview-verification.md). The 36 files
are byte-identical to `4f24a43`, apart from Vercel's Preview-only feedback
script on six HTML pages.

## Retiring the parity gate

`tests/parity.test.cjs` pins `BASELINE = 4f24a43`. The first intentional
content change after W03 (for example new pages in a later package) must
re-baseline or retire it in the same reviewed change, stating why.

## Not changed

Page content, visuals, URLs, legal text, analytics behaviour and privacy
gates, referral/invitation behaviour and payloads, campaign handling,
association files, headers/CSP, crawler policy, repository visibility,
Flutter/Firebase/RevenueCat.
