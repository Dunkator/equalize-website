# Equalize campaign link reference

## Make a link for each post

Use `https://equalizeapp.com/v/<channel>-<label>`. Choose a channel below and
replace the label with a short, unique post label. No code change, link registration
or deployment is needed for each new label after this revision launches.

Use lowercase letters, numbers and single hyphens; no spaces or punctuation.
The whole ID, including channel prefix, allows 32 characters. Prefer **30 or fewer**
to allow future Apple campaign compatibility. For example, `ph-launch-20261217-p01`
identifies one post; change `p01` to `p02` for another. Do not reuse a link when you
want separate results. Uppercase input is normalised to lowercase.

These are public marketing labels, not individual tracking IDs. Never include
names, email addresses, recipient IDs, household invitation codes or referral
codes, even after a valid channel prefix. Use a shared audience label for personal
networks. Validation checks syntax and channel; it cannot determine whether a
human-entered label contains personal information.

| Channel | Prefix | Play source | Play medium | Example link |
| --- | --- | --- | --- | --- |
| Product Hunt | `ph` | `producthunt` | `community` | https://equalizeapp.com/v/ph-launch-20261217-p01 |
| Hacker News | `hn` | `hackernews` | `community` | https://equalizeapp.com/v/hn-show-20261217-p01 |
| Peerlist | `pl` | `peerlist` | `community` | https://equalizeapp.com/v/pl-launch-20261217-p01 |
| Uneed | `un` | `uneed` | `directory` | https://equalizeapp.com/v/un-launch-20261217-p01 |
| Indie Hackers | `ih` | `indiehackers` | `community` | https://equalizeapp.com/v/ih-story-20261217-p01 |
| App directories | `dir` | `app_directory` | `directory` | https://equalizeapp.com/v/dir-example-20261217-p01 |
| Newsletters | `nl` | `newsletter` | `email` | https://equalizeapp.com/v/nl-december-20261217-p01 |
| Personal network | `net` | `personal_network` | `referral` | https://equalizeapp.com/v/net-launch-20261217-p01 |

For directories/newsletters, replace `example` or `december` with the publication
or issue label, keeping within the length limit. The exact campaign distinguishes
individual placements even when their source is shared. `net` is a marketing
channel; it does not grant household referral rewards.

Existing channels remain supported with medium `social`: `ig` Instagram, `tt`
TikTok, `yt` YouTube, `fb` Facebook, `th` Threads, `x` X, `li` LinkedIn, `rd` Reddit
and `pn` Pinterest. Example: https://equalizeapp.com/v/ig-launch-20261217-p01

Keep a simple list of link, post URL, publication date and description in your
existing launch notes. The website requires no per-post configuration. New
*channel prefixes*, unlike new post labels, do require a reviewed code change.

Before launch, use the same `/v/<id>` path on the latest protected Preview URL.
Public examples above will use this implementation only after approved production
activation. Do not distribute a protected preview as a public campaign link.

## Optional automatic store opening

Append `?auto=1` to a valid campaign page, for example:

https://equalizeapp.com/v/ph-launch-20261217-p01?auto=1

iPhone and iPad visitors are directed to the App Store; Android visitors to Google
Play. iPad's usual Mac-style browser signature is recognised with its multi-touch
signal. Desktop, conflicting/unknown device signals and recognised bots retain
the existing marketplace selection page. Device detection is best effort: browsers
that conceal their platform may need a manual store choice. Both badges remain
available. No raw device signals are added to the custom events.

The redirect starts after a brief 600 ms delay, with visible fallback instructions.
Selecting any page link before it starts cancels it. A blocked or failed handoff
leaves usable badges with the same campaign parameters. The `auto` option is
removed from the current history entry before opening the store, so Back or
reload returns to manual selection. If history cannot be updated, the page safely
keeps manual selection. No cookies or storage are used for this behavior.

Without `auto=1`, nothing changes. Other values, duplicate `auto` parameters,
invalid/missing campaigns, homepage links and household links do not activate this
mode. The homepage “See how Equalize works” link never carries `auto`. With
JavaScript disabled the static badges remain usable, without automatic redirects
or campaign attribution. Do not add `auto=1` to a marketplace URL; it is an Equalize
campaign-page option only.

## What the website measures

- A campaign landing page is recorded under `/v/<id>` in Vercel pageviews. Invalid
  IDs are grouped under `/v/invalid`; an unspecified campaign under `/v/`.
- A store button emits `store_click` with exactly two properties: `platform`
  (`app_store` or `google_play`) and `campaign` (the validated ID). Ordinary
  homepage clicks use `none`; invalid campaign input uses `invalid`.
- Automatic handoff attempts emit `store_auto_redirect` with the same two
  properties, separately from intentional `store_click` events. This measures an
  attempted navigation, not successful store opening or installation. A later
  manual fallback click correctly emits `store_click`. A cancelled attempt emits
  no redirect event. Analytics opt-outs suppress both event types without blocking
  downloads. Delivery is best effort: a slow/blocked script or rapid navigation
  can lose the pageview or event; the page does not wait for analytics receipt.
- “See how Equalize works” carries `?campaign=<id>` to the homepage; subsequent
  store clicks retain the campaign. The homepage pageview itself remains `/`
  because analytics strips query strings. Publish `/v/<id>` links when you need
  a campaign-specific pageview count, rather than `/?campaign=<id>` links.
- There is no persistent or cross-device attribution. Navigating away, returning
  through a plain homepage URL, or sharing the plain store URL loses this context.
  A shared campaign link attributes visits to that link, not necessarily the
  original social platform.
- Without JavaScript, download links still work but campaign parameters/events
  are unavailable. GPC, DNT, the website opt-out and blockers suppress measurement.
  Household invitation/referral pages do not load analytics. Queries and fragments
  are removed before sending page URLs. Household codes are never event properties.

Button placement remains allowlisted in code but is not an analytics property.
This keeps the event within standard Pro's two-property limit without an add-on.
Clicks are not unique people, downloads, completed installs, trials or purchases.
Repeated activations can produce multiple events.

## View website results and verify receipt

1. Open the existing `duncan-scott-s-projects / equalize-website` project in Vercel.
   Check the team's current plan in Settings / Billing, without changing it.
   Official documentation says custom events are unavailable on Hobby, available
   on Pro and Enterprise; standard Pro supports two properties. Pageviews do not
   require custom events. No paid plan or add-on is authorised by this work.
2. Open **Analytics / Web Analytics**, select a period containing the campaign and
   the relevant environment/hostname where those filters are offered. In Pages,
   find `/v/<id>` and select it to inspect visits. Use the launch production domain
   for launch results, keeping preview QA separate where filters permit.
3. In **Events**, select `store_click`. Inspect/filter `campaign` for the exact ID,
   then `platform` to compare App Store and Google Play outbound clicks. If custom
   events are unavailable on the existing plan, report pageviews only and record
   store-click collection as unavailable; do not infer zero clicks from no data.
4. For a receipt check, use a disposable marketing ID such as `ph-qa-20261208-p01`
   on the authenticated preview. In a browser with analytics enabled, load that
   page and click each badge once. Record the time, deployment and ID. Also follow
   the homepage link and click one homepage badge. Expected: one campaign-page
   path and three `store_click` activations with that ID (one Apple, two Google
   if the homepage click is Google). Homepage pageviews appear separately as `/`.
5. In browser Network tools, verify `/_vercel/insights/script.js` returns actual
   JavaScript, not login HTML, and inspect pageview/event requests. Check clean
   URLs and the two allowed properties. A client queue call or HTTP success alone
   is not proof of dashboard ingestion: confirm the ID and platform breakdown in
   Vercel after processing. Preview collection may differ by project settings;
   if absent, record that limitation and repeat after authorised launch. Do not
   disable deployment protection or promote production to perform this check.
6. Repeat with opt-out, GPC or DNT: no analytics script/event should be sent.
   Household links must generate no analytics traffic. Keep test codes private.
7. On iPhone, iPad and Android, repeat with `?auto=1`: expect one
   `store_auto_redirect` and no `store_click` unless a badge is deliberately used.
   Inspect this event separately in the Events panel, with `campaign` and
   `platform` filters. Test a blocked handoff, Back/reload, a manual click during
   the delay, and desktop/unknown devices. Plan eligibility and receipt limitations
   apply to both event names. Do not add automatic attempts to intentional clicks.

**Verification status, 8 December 2026:** local automated tests verify distinct
pageview paths, the actual click-handler-to-event flow, both stores, homepage
continuity, opt-outs and exact Play URL parameters. The browser host and native
connection are unavailable, so the account's plan, real event ingestion and
authenticated visual preview checks remain unverified. The prior preview requires
Vercel login. A successful Git deployment is not an authenticated browser test.
The owner subsequently accepted the preview's desktop design. Automatic store
handoffs still require real-device verification; automated device cases are
simulations and do not prove native store opening or dashboard receipt.

## Google Play parameters and reports

For `ph-launch-20261217-p01`, the generated store URL is:

```text
https://play.google.com/store/apps/details?id=com.equalizehousehold.app&referrer=utm_source%3Dproducthunt%26utm_medium%3Dcommunity%26utm_campaign%3Dph-launch-20261217-p01
```

After decoding the outer `referrer` once, its payload is:

```text
utm_source=producthunt&utm_medium=community&utm_campaign=ph-launch-20261217-p01
```

All three UTMs belong inside the encoded `referrer`; the app package remains the
top-level `id`. Existing social campaign values and the separate household payload
`referralCode={code}&sourceType=household_referral&campaign=day7_challenge` are
preserved. Marketing UTMs never replace or get appended to that household payload.

In Play Console, open Equalize's **Grow users / Store listing performance** reports.
Select the date range and traffic source for ads/referrals, then break down by
**UTM source** and **UTM campaign**. Find the exact campaign ID. Low-volume values
may be grouped as Other. Google documents store-listing click/intent metrics;
do not label them completed installs. Use the report's actual metric definition.
This is a URL-format verification, not proof that Play has received a live campaign.
No Play Console report or device installation has been verified in this session.

## Direct marketplace links without visiting the website

You can publish the Google Play URL shown above directly. It carries the campaign
to Play without a website visit. Change the three values according to the channel
table, encode the entire UTM payload once as the `referrer` value, and leave the
package ID unchanged. Do not put the UTMs outside `referrer` or encode the complete
store URL. Use the existing builders offline to avoid manual encoding errors:

```powershell
node -e "const c=require('./src/v/campaign.js').validateId(process.argv[1]); if(!c) throw Error('Invalid campaign ID'); const s=require('./src/store-links.js'); console.log('Google Play: '+s.googleUrl(c)); console.log('App Store: '+s.appleUrl(c));" ph-launch-20261217-p01
```

Run this from the website repository and replace the final argument with the
per-post ID. It prints URLs only, performs no network request and changes no files.
It uses the same validation and builders as both badges and automatic redirects.

For Apple, the current output is **https://apps.apple.com/app/id6822657088** with
no campaign attribution: the genuine provider token remains unavailable. After
launch, obtain a generated campaign link from App Store Connect, configure its
verified `pt` in the existing `store-links.js` setting, and use IDs of at most 30
characters. The same command will then include `pt`, `ct` (campaign ID) and `mt=8`.
Until then, do not invent a token or describe a standard Apple link as attributed.

Direct store links produce **no Equalize website pageviews, store clicks or auto
redirect events**, because the website is bypassed. Review their results in the
marketplace reports. They do not remove reporting thresholds or the outstanding
Android Install Referrer/iOS referral limitations. Use separate Apple and Google
links when bypassing the website; a direct URL cannot provide the website's device
selection or manual two-store fallback.

## Post-launch limitations to resolve separately

| Item | Current behavior | Follow-up |
| --- | --- | --- |
| Apple campaign provider token | Empty; every Apple badge uses the confirmed standard App Store URL. Website campaign pageviews/clicks remain prepared. No Apple campaign install attribution is claimed. | Obtain an actual App Store Connect campaign URL after launch; configure its real `pt`, check `ct` naming/length and report receipt. Never use a placeholder. |
| iOS external referral | Approved IPA lacks Associated Domains; no usable Equalize custom scheme or manual external-referral entry. No supported external-referral redemption alternative in this release. | Separate approved mobile release work. Do not claim Universal Links or deferred referral credit. |
| Household invitations on iOS | Visible invitation code can be entered in the app's existing join flow after installation. | Real-device join verification still required; invitation codes are not external referral codes. |
| Android Install Referrer | Website preserves marketing/referral payloads, but the inspected release has no Install Referrer reader. Installing alone does not restore or redeem an external referral. | Separate mobile follow-up and device tests. Installed users can reopen the original challenge link before household creation; handoff needs verification and pending state can be lost on restart. |
| Vercel plan and event receipt | Code fits standard Pro, but the account plan and received events are not verified. | Complete authenticated checks above without upgrading or adding services. If Hobby, pageviews remain the available metric; custom clicks are not supported. |

No new deferred deep-linking, analytics service, Firebase change or mobile change
is included. Activation and rollback are in [the launch runbook](launch-2026-12-17.md).

## Official references

- [Vercel plan capabilities](https://vercel.com/docs/analytics/limits-and-pricing)
- [Vercel custom events and dashboard](https://vercel.com/docs/analytics/custom-events)
- [Google's encoded Play referrer example](https://developers.google.com/authorized-buyers/rtb/mobile-app-best-practices)
- [Play Console store listing reports and UTM dimensions](https://support.google.com/googleplay/android-developer/answer/9859173)
- [Google Play Install Referrer API](https://developer.android.com/google/play/installreferrer)
- [Apple campaign links](https://developer.apple.com/help/app-store-connect-analytics/acquisition/campaign-links/)
