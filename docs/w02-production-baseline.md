# W02 — Production baseline (prepared 20 December 2026)

Branch `w02/production-baseline`, based on production commit `2d1c504`. Local
commits only: nothing has been pushed, merged or deployed. The Eleventy
migration (W03) has not started.

## 1. Production branch reconciliation

**Verified state (20 Dec):** production serves `2d1c504` (all files
byte-identical; GitHub deployment `8629991207`, Vercel deployment
`equalize-website-br3opf086-duncan-scott-s-projects.vercel.app`, promoted from
a Preview on 17 Dec). `origin/main` is `28dac9a` (the pre-launch "Coming soon"
site), a strict ancestor of `2d1c504`: 4 commits behind, 0 ahead, so a
fast-forward is possible.

**Production branch:** every past push to `main` (local reflog) produced a
Vercel *Production* deployment within ~5 seconds; launch-branch pushes produced
only Previews. That strongly indicates `main` is the production branch. It has
not been read from Vercel settings (no CLI/token available). Confirm in Vercel:
Project → Settings → Environments → Production → Branch Tracking.

**Step 1: reconcile `main` (needs founder approval; outward-facing).**

1. In Vercel, note the current production deployment (`br3opf086…`) as the
   rollback target. Confirm Branch Tracking shows `main`.
2. Confirm `origin/main` is still `28dac9a` and production is still `2d1c504`
   (`git fetch` then `git rev-parse origin/main`; re-run the live comparison).
   Stop if either changed.
3. Fast-forward only, no force:
   `git push origin 2d1c504:refs/heads/main`
   Git rejects this if it is not a fast-forward. Vercel builds a new Production
   deployment of `2d1c504`, which has **identical content** to what is live.
4. Verify: live files still match `2d1c504`; `/.well-known/assetlinks.json` and
   `/.well-known/apple-app-site-association` return 200 JSON with no redirect;
   Google's Digital Asset Links check still returns `linked: true`.
5. If anything is wrong, use **Instant Rollback** to `br3opf086…` (Pro can roll
   back to any previous production deployment).

GitHub's merge button cannot fast-forward (it creates new commits); use the
command above, or a merge commit if a PR is preferred (same files, new SHA).
After this step, consider branch protection on `main` (founder decision; an
external setting).

**Step 2: review W02 on a Preview (needs approval; pushing creates a Preview).**
`git push origin w02/production-baseline` creates a protected Preview
deployment only. Run the Preview checks in section 5.

**Step 3: ship W02 (needs approval).** Merge `w02/production-baseline` into
`main` only when `node scripts/check-pricing-release.cjs` exits 0 (PASS, or
TRANSITIONAL with an accurate per-platform notice, see section 7) and the
Preview checks pass. Before merging, set the homepage `<lastmod>` in
`sitemap.xml` to the release date if it differs.

Status: `main` was fast-forwarded to `2d1c504` on 20 Dec 2026 (16:57 UTC);
production content was verified unchanged.

## 2. What changed

| Area | Change |
| --- | --- |
| Canonical host | Canonicals and `og:url` on the 6 indexable pages, `sitemap.xml` and the `robots.txt` sitemap line all use `https://equalizeapp.com`. The campaign page (noindex) no longer has a canonical pointing at the homepage. |
| Sitemap | Apex URLs; legal `lastmod` = each page's visible "Last updated" date; homepage = 2026-12-20. |
| Duplicate homepage | `vercel.json` redirect `/index.html` → `/` (308, keeps the query). Legal-page links changed from `index.html#…` to `/#…` so they don't go through the redirect. Legal text is unchanged (enforced by test). |
| Pricing | £2.99/month, £24.99/year; "Save 30%" (30.35% rounded **down**); "about £2.08 a month"; "Save £10.89 a year". Source: `data/pricing.json`, derived by `data/pricing.cjs`; prices are marked with `data-price` attributes; tests fail if the HTML drifts. |
| UK vs international | New pricing-terms paragraph: UK prices in GBP; elsewhere the App Store / Google Play sets local prices before purchase. |
| Trial | "for eligible new subscribers" on every trial claim; one-trial-per-account limits (matches `terms.html` §9); automatic start and renewal; cancel at least 24 hours before the trial ends; manage in store settings. |
| Removed claims | Priority support; "joins with one tap"; plan-change credit; "Unlimited household members" (now "Everyone in your household included"); "Reminder before billing" and the FAQ reminder promise; "No payment until day 8"; web-version roadmap; "switch from within the app". |
| Screenshot | `images/pricing.jpeg` (showing £2.66/£31.99/"Save 33%") removed from the page and the repo. |
| Contrast | New `--green-strong` (#307354) for text and for backgrounds behind white text; `--text-light` darkened to #5F6B7A; `--text-muted-strong` for text on mint. Brand `--green` is kept for decoration. Rendered check: 22/5/6 failing text styles (home/privacy/campaign) → 0. |
| Mobile menu | The closed menu uses `visibility: hidden`, so its links are out of the tab order and accessibility tree. The menu closes when focus leaves it; Escape closes it and returns focus. The button stays `hidden` until `script.js` runs, so no-JS visitors never see a control that can't work (the footer keeps every link reachable). |
| FAQ | Native `<details name="faq">`/`<summary>`: works without JavaScript, answers are never clipped, one open at a time where supported. The JS accordion was removed. |
| Images | `width`/`height` on every image; 11 below-the-fold screenshots use `loading="lazy" decoding="async"`; the 2 hero images stay eager; global `img { height: auto }`. |
| Security headers | All paths: CSP (`script-src 'self'` + the SHA-256 of the privacy opt-out inline script; Google Fonts allowed; `connect-src 'self'` for Vercel Analytics; `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` (household pages keep their stricter `no-referrer` meta tag), `Permissions-Policy`. The AASA `Content-Type` rule is unchanged and still last. |
| Tooling | `scripts/local-preview.cjs` (local emulation of `vercel.json`, for review and route tests); `scripts/check-pricing-release.cjs` (release gate). `scripts/` and `data/` are excluded from deployments. |

Unchanged by design: `.well-known/*`, all rewrites, `store-links.js`,
`v/campaign.js`, `analytics.js`, `link-fallback.*`, the join/challenge pages,
legal text, analytics privacy policy, crawler permissions,
repository visibility, Flutter/Firebase/RevenueCat.

## 3. Tests

```
node --test tests/launch.test.cjs tests/campaign-auto.test.cjs tests/baseline.test.cjs
node scripts/check-pricing-release.cjs   # exits 1 until both stores are verified
```

## 4. Local review

```
node scripts/local-preview.cjs        # http://127.0.0.1:4173/
```

This applies `vercel.json` redirects, rewrites and headers (including the CSP)
approximately. Analytics cannot send data locally. Because of
`frame-ancestors 'none'`, the pages cannot be shown inside iframes; open them
directly.

## 5. Preview checks before production

- `curl -sI <preview>/` shows the CSP, nosniff, X-Frame-Options,
  Referrer-Policy and Permissions-Policy headers; `/index.html?campaign=ig-x`
  returns 308 to `/?campaign=ig-x`; `/` returns 200 (no redirect loop).
- `/.well-known/apple-app-site-association` returns 200 `application/json`;
  `/.well-known/assetlinks.json` returns 200; `/join/<test>`,
  `/challenge/<test>` and `/v/<id>` return 200.
- In the browser console on `/`, `/privacy.html` and `/v/<id>`: no CSP
  violations; `/_vercel/insights/script.js` loads with 200 and pageview/event
  requests succeed; the privacy opt-out button appears and works.
- The Vercel Toolbar/comments on Previews may be blocked by the CSP (they load
  from `vercel.live`). That is acceptable; it does not affect production.
- Real devices: iPhone and Android menu, FAQ and store badges; Android
  `/challenge/<test>` still redirects to Play with the referral payload.
- Search Console URL Inspection (after release): the chosen canonical is the
  apex.

## 6. Remaining risks and open items

- Vercel's handling of the `/index.html` redirect and the headers is
  verified only by emulation and configuration tests until checked on a
  Preview.
- The pricing release gate is blocked: Play's public listing still showed
  £3.99–£34.99 on 20 Dec; Apple's change is scheduled for 22 Dec.
- The CSP hash must be updated whenever the privacy opt-out inline script
  changes (the test fails with the expected hash).
- Claims still needing product confirmation: the in-app trial screenshot
  (`images/trial.jpeg`) shows "We'll send you a reminder before your trial
  ends"; whether monthly/annual switching is configured in each store; the
  member-count limit (if any); data-encryption wording in the FAQ.
- Not addressed (out of scope): trailing-slash household/campaign links (404),
  branded 404 page, `og:image`, structured data, raw device status bars in
  screenshots.

## 7. Follow-up changes (20 December 2026, founder-approved)

- **Trial screenshot removed.** `images/trial.jpeg` showed pre-July 2026 app
  copy ("We'll send you a reminder before your trial ends"), which app commit
  `6a8ea76` removed; the release build has no trial-reminder code. No verified
  current screenshot exists (the app repo's untracked `design/` images are
  mock-ups or predate build 11), so the final CTA now has no phone image.
- **Data FAQ softened.** The unverified "industry-standard encryption… in
  transit and at rest" claim is replaced by statements that match the Privacy
  Policy: Google Firebase / Google Cloud for sign-in and storage; no sale of
  personal or household-level data; link to the policy. Policy text unchanged.
- **Transitional pricing.** Founder confirmed the Android prices are live
  (`googlePlay.verifiedLiveOn = 2026-12-20`); Apple's change is scheduled for
  22 December 2026 and stays unverified. The homepage shows a notice above the
  price cards: new prices live on Google Play; App Store scheduled from
  22 December 2026, currently £3.99/month or £34.99/year (observed on the public
  UK listing, 20 Dec). The release gate now returns TRANSITIONAL (exit 0) only
  while that notice matches `data/pricing.json`; it blocks if the notice is
  missing, inaccurate, or left in place after every store is verified.
- **When Apple is confirmed live:** set `appStore.verifiedLiveOn` (the date
  you confirmed it), remove the `pricing-availability` paragraph from
  `index.html`, run the tests and the gate (expect PASS).
- Note: the public Play listing still displayed "£3.99 – £34.99 if billed
  through Play" on 20 Dec 17:17 UTC despite the confirmed base-plan change;
  re-check it.

## 8. Verifying a protected Preview from your signed-in browser

No bypass tokens, shared links or protection changes are needed.

1. Generate the check script (prints to a file; no network access):
   `node scripts/make-preview-check.cjs <reference-commit> > .local/preview-check.js`
   (`.local/` is git-ignored). For W02 use the W02 commit; for W03 use the
   same W02 commit, because W03 must serve byte-identical files.
2. Sign in to Vercel in your normal browser and open the Preview URL.
3. Open DevTools (F12) → Console. If Chrome asks, type `allow pasting` first.
4. Open `.local/preview-check.js`, read it (same-origin GET requests only),
   paste it into the console and press Enter.
5. Expect `ALL CHECKS PASSED`: every served file byte-identical to the
   reference commit, security headers, `/index.html` redirect, Apple
   association content type, private files not served, noindex on household
   and campaign pages, no analytics on household pages, analytics script
   available.
6. Then check by hand: on a phone, open the menu and an FAQ answer; on
   Android, a test `/challenge/<code>` link should open Google Play with the
   referral payload (use a disposable test code; do not redeem real referrals).
Never paste cookies, tokens or Vercel session details into chats or reports.
