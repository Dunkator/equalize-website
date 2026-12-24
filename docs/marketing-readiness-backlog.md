# Marketing readiness backlog

24 December 2026. For the founder and for any Claude or Codex session.
Target: marketing starts **4 January 2027**.

This repository is public. Keep influencer identities, budgets, revenue
figures and customer data out of it.

Status words used below:

- **Done**: finished and checked.
- **Open**: work remains.
- **Unverified**: built or assumed, but nobody has confirmed it.
- **Founder**: needs a founder decision or a signed-in account.

## 1. The short version

The live website is still the 17 December launch version (`2d1c504`). The
corrected homepage, the twelve tools and the twelve guides are on
`w05/framework` and are not live. Release in two steps:

| Release | Contents | Target | Why separate |
| --- | --- | --- | --- |
| **A. Corrected website** | Correct prices and trial wording, unsupported claims removed, correct canonical addresses, security headers | By 29 December | Fixes wrong information that is live today. The tools stay hidden: `preview` pages are never built in production |
| **B. Tools and guides** | Twelve tools, twelve guides, both hubs, homepage links to them | By 3 January if approved; otherwise shortly after | Needs the decisions in §3. Marketing can start on Release A without it |

If time runs short, protect Release A, campaign links and the weekly report.
Everything else can follow the launch.

## 2. Must be done before 4 January (P0)

| # | Item | Status | Owner |
| --- | --- | --- | --- |
| P0-1 | **Live prices are wrong.** The live homepage shows £3.99 a month and £34.99 a year. Both public UK store listings showed £2.99 and £24.99 on 24 December | Open | Release A |
| P0-2 | **Confirm the Apple price change**, then record it: set `appStore.status` to `live` and `verifiedLiveOn` in `data/pricing.json`. The homepage notice about a future Apple change then disappears by itself | Founder to confirm; Claude to edit | Both |
| P0-3 | **Live claims to remove.** "Reminder before billing" (twice, including the trial FAQ), "Priority support", "Unlimited household members". Already removed on `w05/framework` | Open | Release A |
| P0-4 | **"See who's buying what" looks inaccurate.** In the app source at `539ad41`, a shopping item stores who *added* it, not who will buy it. The claim is on the live homepage and in `src/index.njk`, `src/_data/nav.js` and `src/_data/bridge.js`. Suggested wording: "Add items and share one list with your whole household" | Founder to confirm; Claude to edit | Both |
| P0-5 | **Live canonical addresses are wrong.** Live pages and the sitemap name `www.equalizeapp.com`, which redirects to `equalizeapp.com`. Fixed on `w05/framework` | Open | Release A |
| P0-6 | **Check the protected Preview**, then authorise the merge to `main` (handover §9) | Founder | Founder |
| P0-7 | **Apple campaign links.** `appleProviderToken` in `src/store-links.js` is empty, so no iPhone download can be tied to a campaign. Create one campaign link in App Store Connect and supply the number after `pt=` | Founder | Founder, then Claude |
| P0-8 | **Vercel plan and event receipt.** Custom events need Vercel Pro. Confirm the current plan and that a test `store_click` appears in the dashboard. Do not upgrade without approval | Unverified | Founder |
| P0-9 | **Test campaign links on real phones**: one iPhone and one Android, with and without `?auto=1` | Unverified | Founder |

## 3. Website release readiness

### Done

- All twelve tools, twelve guides and both hubs are integrated, with Codex's
  household refinement (`feac2c2`) merged at `d5433f8`.
- Approved copy and design decisions D-1 to D-7, household D-9, E-1 to E-3.
- Automated accessibility, keyboard, reflow, print, privacy and performance
  suites in Chromium, Firefox and WebKit. Results are in the handover §6.

### Decisions for Release B

| # | Decision | Recommendation |
| --- | --- | --- |
| D-8 | Titles, addresses, H1s and descriptions of the ten new guides | Approve; address changes after release are costly |
| D-9 (money) | App promotion copy for household bills, grocery budget and bill tracker (`w07-release-readiness.md` §4) | Approve as proposed |
| D-10 (money) | Page limits for the six financial printables | Approve; tests enforce them |
| E-4 | Guide titles: seven are Title Case, five sentence case | Sentence case |
| E-5 | Guide depth: household 414 to 552 words, money 924 to 1,430 | Release as they are; extend using Search Console data |
| P-1 | Three product claims | "By percentage" is **supported** by the app's custom split code. Manual planning chores **appear supported** by the add-chore code; check in the app. "Who's buying what" **is not supported**: see P0-4 |
| Analytics | Whether Release B includes the events in §4 | Yes, if approved before the release |

The review PDFs behind D-8 to D-10 can be rebuilt on the Mac (handover §8).

### Open work

| Item | Priority | Notes |
| --- | --- | --- |
| Apply the decisions above, then make the release commit (`released` status, publication dates, updated assertions) | P1 | Release B |
| **Homepage links to the tools and guides hubs** | P1 | The homepage has none. Without them the hubs are found only through the sitemap |
| Intro copy for "Shopping & groceries" and "Household organisation" | P1 | Empty in `src/_data/categories.js` |
| Homepage conversion: put the free tools near the hero; keep one main action; keep the price and trial terms close to the store buttons | P1 | Small copy and layout change, not a redesign. Measure before going further |
| Social sharing image (`og:image`) | P1 | Missing everywhere, so shared links show no picture |
| Shared header on the homepage and legal pages | P2 | They still use their own menu |
| Change requests CR-8, CR-9, CR-10, CR-13 | P3 | Low value before launch. The next number is CR-19 |

### Unverified: needs a person or a device

- VoiceOver on Mac and iPhone; NVDA on Windows, which is off for the period.
- Real Safari on Mac and iPhone, including its print dialogue. **The Mac makes
  this possible now.** Also 400% zoom and the Firefox print dialogue.
- Physical printing in A4 and US Letter, colour and ink-saving.
- Protected Preview hash check on the release revision.
- After each release: live prices, redirects, headers, `/.well-known/` files,
  and `/join/`, `/challenge/` and `/v/` pages.

## 4. Analytics and acquisition tracking

### What exists

| Capability | Status |
| --- | --- |
| Cookieless Vercel Web Analytics on the homepage, legal and campaign pages; honours Global Privacy Control, Do Not Track and the site opt-out | Done, live |
| `store_click` and `store_auto_redirect` events, with store and campaign only | Built and live; dashboard receipt **unverified** |
| Campaign pages `/v/<id>`, no set-up per link | Done, live |
| Google Play campaign parameters | Built; Play Console reporting **unverified** |
| Apple campaign parameters | Built, switched off until P0-7 |
| Analytics on tools, guides and hubs | **None, by design.** Tests enforce it. No tool use or app-button click is measured today |

### Smallest useful addition (needs approval)

| Event | Properties | Answers |
| --- | --- | --- |
| Page view on tools, guides and hubs | Path only | Which pages attract visitors |
| `tool_result` | Tool | Do visitors finish the tool? |
| `tool_export` | Tool, format | Is the result useful enough to keep? |
| `store_click` (existing) with a new placement value | Store, campaign | Which pages send people to the store |

Rules: never send names, amounts, dates, item text or counts; at most two
properties per event; keep the opt-outs; no cookies. Send `tool_result` once
per page visit. Work involved: load `analytics.js` in the framework layout,
extend its allowlists, change the privacy tests, and update privacy policy
§18.1. Vercel's own pages disagree on properties per event (2 on its pricing
page, 32 in its documentation), so design for two.

### Campaign links for the three AI influencers

These work today without a code change (checked against `src/v/campaign.js`):

```
https://equalizeapp.com/v/<platform>-<persona>-<yyyymmdd>-p<nn>
https://equalizeapp.com/v/<platform>-<persona>-bio
```

| Part | Values |
| --- | --- |
| Platform | `tt` TikTok, `ig` Instagram, `yt` YouTube |
| Persona | `a1`, `a2`, `a3`. Keep the real names in a private sheet; campaign IDs are public |
| Date and post | First publication date, then `p01`, `p02` |

- Examples: `tt-a1-20270104-p01`, `ig-a2-bio`, `yt-a3-20270104-p01`.
- Stay within 30 characters, Apple's campaign name limit. Lowercase only.
- Nine permanent profile links (three personas, three platforms) cover most
  traffic, because many short-form posts have no clickable link.
- Add `?auto=1` only when the audience is on phones and ready to install.
- Keep one private sheet: link, persona, platform, post address, date, theme.
- Before relying on it, confirm that Apple accepts hyphens in a campaign name.

Disclosure is part of launch readiness:

- TikTok requires a label on realistic AI-generated content and its commercial
  disclosure setting for posts that promote a brand.
- UK advertising rules require ads to be obviously ads. The regulator has no
  blanket AI label rule, but an AI persona must not mislead, for example by
  claiming personal experience of the app.
- Instagram and YouTube rules were **not checked**. Check them before posting.

### What can and cannot be attributed

| Step | Android | iPhone |
| --- | --- | --- |
| Visit to a campaign link | Yes, Vercel | Yes, Vercel |
| Tap on a store button | Yes, if P0-8 passes | Yes, if P0-8 passes |
| Store visit or download by campaign | Play Console, by UTM source and campaign. Small numbers may be grouped as "Other" | After P0-7. Apple shows a campaign only after at least five first-time downloads, each within 24 hours of using the link, and after a delay of 24 hours or more |
| Trial or payment by campaign | **No** | **No** |

Why the last row is "No" (app source at `539ad41`):

- The app does not read the Play install referrer.
- Firebase Analytics is switched off natively on both platforms.
- RevenueCat receives no campaign attribute. It cannot work this out itself.
- iOS has no Associated Domains entitlement, so website links do not open the
  installed iPhone app and external referrals cannot be redeemed there.

Do not present campaign-level trial or revenue figures. Compare weekly totals
with the posting calendar instead.

Later options, all app work needing separate approval:

1. An optional "Where did you hear about us?" question in onboarding, saved to
   RevenueCat. **Recommended first**: it covers both platforms and influencer
   posts seen without a tap.
2. Read the Play install referrer and pass the campaign to RevenueCat. Android
   only. RevenueCat's attribution fields can be set only once per customer, so
   never write placeholders.
3. Paid attribution services: not justified at this scale.

### Measurement definitions

| Measure | Source | Definition |
| --- | --- | --- |
| Downloads | App Store Connect, Play Console | First-time downloads; never website clicks |
| Trials started | RevenueCat | New trials in the week |
| Paying households | RevenueCat | Active paid subscriptions, excluding trials. One subscription covers one household. Exclude test purchases |
| Trial conversion | RevenueCat | Trials that became paid, by the week they started. Allow at least 8 days |

### Privacy and store disclosures

| Change | Needed |
| --- | --- |
| Release A | Nothing new; policy §18.1 already covers it |
| Turning on Apple campaign links | Update the §18.1 sentence that says App Store links use the standard address |
| Tool events | Update §18.1 before release. The tool notice "entries are not sent to Equalize" stays true only if the rules above hold |
| Onboarding question or install referrer | Privacy policy, App Store privacy details and Play Data safety review |

## 5. SEO and AI search

### Checked on 24 December

Live site:

- `robots.txt` allows everything. The homepage returned 200 to Googlebot,
  Bingbot, GPTBot, OAI-SearchBot, ClaudeBot and PerplexityBot user agents.
  Tested by name only, not from those companies' networks.
- Canonicals and sitemap use the wrong host (P0-5).
- The domain has a Google verification record, so a Google service has been
  verified. **Unverified:** Search Console access, sitemap submission, indexing.

Rehearsal build of Release B:

- All 26 tool, guide and hub pages have the correct canonical, are indexable
  and carry structured data. No broken links between them.
- The sitemap has 32 addresses once development fixtures are excluded.
- Every description is between 110 and 156 characters.

### Search intent and internal links

| Tool | Intent it answers | Links in from other tools and guides |
| --- | --- | --- |
| Income-based bill splitter | Split bills fairly on different incomes | 5 |
| Split expenses calculator | Who owes whom | 3 |
| Rent split calculator | Split rent by room or income | 3 |
| Household bills calculator | Total monthly cost of bills | 6 |
| Grocery budget calculator | Set a food budget | 3 |
| Monthly bill tracker | Printable bills calendar | 3 |
| Household chores checklist | Printable chores list | 4 |
| Chore chart generator | Chore rota for adults | 4 |
| Cleaning schedule generator | Cleaning plan by room | 3 |
| Mental load checklist | Share the mental load | 2 |
| Printable shopping list | Printable grocery list | 3 |
| First apartment checklist | What to buy for a first home | 5 |

No two tools target the same intent. The closest pairs are bills calculator
and bill tracker, and chores checklist and chore chart; watch both in Search
Console. No search volumes have been checked.

| Gap | Priority |
| --- | --- |
| Homepage does not link to either hub | P1 |
| Eleven of twelve guides have only one link in outside the hub, from their own tool. Add two related guides to each | P1 |
| Homepage has no structured data. Add Organization and the app, without inventing ratings | P2 |
| "First apartment" (US) and "new flat" (UK) wording on one topic. Decided in E-3; watch impressions by country | P3 |
| `llms.txt` is missing. Little evidence that it helps; clear answers and normal crawling matter more | Not planned |

### Audience pages: at most three, after Release B

| Page | Built around | Priority |
| --- | --- | --- |
| Couples with different incomes | Income splitter, bills calculator, mental load | First |
| Housemates | Rent split, expenses, chore chart | Second |
| Moving in together | First apartment, bills, shopping list | Third |

Build one only when it has its own advice and examples. Thin copies of the
homepage would harm more than help.

### Tools and recurring workflow

- **Google Search Console**: founder confirms access to the
  `equalizeapp.com` domain property, submits the sitemap after each release
  and requests indexing of the two hubs. Free.
- **OpenSEO**: nothing in this repository connects to it, and its set-up is
  **unverified**. It can connect to Search Console. Keyword data usually comes
  from a paid third-party source, so agree a limit before using it.

| When | Step | Output |
| --- | --- | --- |
| Weekly, 20 minutes | Search Console: queries, pages, indexing problems | Up to three actions |
| Fortnightly | Improve one page ranking in positions 5 to 20 | One reviewed change |
| Monthly | OpenSEO: research one topic group and check competitors | One new or extended page, or a reasoned "no" |
| Monthly | Ask the main AI assistants five fixed questions; record whether Equalize appears | Short trend note |
| Quarterly | Merge, improve or remove pages without impressions | Smaller, stronger site |

## 6. Weekly acquisition report

One private spreadsheet, filled every Monday for the previous Monday to
Sunday. About 20 minutes. No dashboard to build.

| Section | Source | Figures |
| --- | --- | --- |
| Reach | TikTok, Instagram, YouTube | Views and profile visits by persona |
| Website | Vercel | Visitors; campaign page views; store clicks by store |
| Stores | App Store Connect, Play Console | Store page views, first-time downloads, campaign rows where shown |
| Revenue | RevenueCat | Trials started, trials converted, paying households, monthly recurring revenue, cancellations |
| Search | Search Console, OpenSEO | Impressions, clicks, top five queries, tracked positions |
| Decision | Judgement | One thing to repeat, one to stop, one to test |

Ratios worth watching: campaign visits to store clicks, store page views to
downloads, downloads to trials, trials to paid. Write "not shown" when a store
withholds a small number; never enter zero. Percentages mean little below
about 30 events, so read the counts first.

Record a baseline for 28 December to 3 January, before marketing starts.

## 7. Suggested order

| Dates | Work |
| --- | --- |
| 27 to 29 December | P0-2 and P0-4 confirmed; Release A prepared, Preview checked, released |
| 29 to 31 December | P0-7 to P0-9; Release B decisions; homepage links; guide links; sharing image |
| 1 to 3 January | Release B if approved; submit sitemap; baseline report; nine profile links |
| 4 January | Marketing starts |
| 11 January | First weekly report |

## 8. Not now

More tools, a bespoke dashboard, paid attribution, A/B testing software, email
capture, a blog system, or a redesign. None is needed to start on 4 January.

## Sources

Checked 24 December 2026, some through search extracts rather than the full
page. Confirm before relying on a limit.

- [Vercel Web Analytics limits](https://vercel.com/docs/analytics/limits-and-pricing) and [Vercel pricing](https://vercel.com/pricing)
- [Apple campaign links](https://developer.apple.com/help/app-store-connect-analytics/acquisition/campaign-links/)
- [RevenueCat customer attributes](https://www.revenuecat.com/docs/customers/customer-attributes)
- [Play store listing reports](https://support.google.com/googleplay/android-developer/answer/9859173), as cited in `campaign-links.md`
- [TikTok AI-generated content](https://support.tiktok.com/en/using-tiktok/creating-videos/ai-generated-content)
- [ASA guidance on AI disclosure](https://www.asa.org.uk/news/disclosure-of-ai-in-advertising-striking-the-balance-between-creativity-and-responsibility.html)
- [OpenSEO](https://github.com/every-app/open-seo)
