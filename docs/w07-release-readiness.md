# W07 release readiness: twelve tools

21 December 2026 · Claude (integrator) · for the founder, Codex and later agents

Development branch `w05/framework` at **61558ee**, pushed. Nothing merged to
`main`, no Preview promoted, nothing deployed. All twelve tools and their
guides are in preview: the production build contains none of them.

**Verdict.** Technically ready for founder review on the Preview. Not ready
to release: editorial decisions (§5), the bridge copy (§4) and the manual
checks (§6) are open, and release needs your separate authorisation.

## 1. What is integrated

| Group | Tool | Guide |
| --- | --- | --- |
| Money | Income-based bill splitter | /guides/how-to-split-bills-by-income/ |
| Money | Split expenses calculator | /guides/how-to-split-shared-expenses/ |
| Money | Rent split calculator (wave 1) | /guides/how-to-split-rent/ |
| Money | Household bills calculator | /guides/how-to-work-out-household-bills/ |
| Money | Grocery budget calculator | /guides/how-to-set-a-grocery-budget/ |
| Money | Monthly bill tracker | /guides/how-to-track-monthly-bills/ |
| Household | Household chores checklist (wave 1) | /guides/how-to-make-a-household-chores-list/ |
| Household | Chore chart generator | /guides/how-to-rotate-household-chores/ |
| Household | Cleaning schedule generator | /guides/how-to-plan-a-cleaning-routine/ |
| Household | Mental load checklist | /guides/how-to-share-the-mental-load/ |
| Household | Printable shopping list | /guides/how-to-organise-a-grocery-list/ |
| Household | First apartment checklist | /guides/what-to-buy-first-for-a-new-flat/ |

This wave: Codex's five household tools cross-reviewed and merged one at a
time; CR-11, CR-12 and CR-14 resolved; guide tables made accessible scroll
regions; related tools wired across all twelve. Detail and the requests to
Codex (CR-8, CR-9, CR-14 notice) are in `docs/w07-household-integration.md`.

## 2. Verification

| Check | Result |
| --- | --- |
| Node suite (`npm test`: cores, content schema, discovery, gating, release rehearsal, budgets, print, ownership) | 333 / 333 |
| Browser suite, Chromium, Firefox, WebKit and performance lab, **in the production font** | 1,484 passed, 0 failed, 166 skipped (engine-specific print checks), on 61558ee |
| Accessibility (axe at 320 px on every tool state and guide; keyboard and focus; 320 px with 200% text reflow; no-JavaScript reading) | Passed inside the browser suite |
| Print (page ceilings A4 and Letter, colour, ink and forced economy; 7.5 pt floor; stale-result notice) | Passed in Inter. One defect found and fixed: the reference fixture spilled to 3 Letter pages |
| Privacy (no new network, storage or tracking; the only clock reads format a print date) | Source review of all ten new tools; no findings |
| Performance (CLS < 0.1, LCP < 2.5 s, largest case < 100 ms; JS gzip budgets) | Passed |
| Production exclusion | Production `_site` holds only the six existing pages; no tool, guide or hub page and no tool slug anywhere in it; sitemap unchanged |
| Ownership | Every household head clean under the stricter checker |
| Linux CI on 61558ee | Green: Node, and 1,484 browser passes, 0 failures (§2.1) |
| Protected Vercel Preview | Deployed and protected (§2.1); founder check pending |

### 2.1 CI and Preview

- [CI run 50905593077](https://github.com/Dunkator/equalize-website/actions/runs/50905593077) on 61558ee: Node job passed; browser job passed, 1,484 passed and 166 skipped in 28.7 min, no failure annotations.
- The browser job took 29.4 of its 30 allowed minutes, so 072f1c7 splits it into one job per engine plus a separate lab-timing job (same read-only token, pinned actions, no secrets; guard test updated). CI on 072f1c7 is green on all six jobs: Node; Chromium 4.0 min, Firefox 7.9, WebKit 10.7; lab 0.6. The whole run takes about 11 minutes.
- Preview for 61558ee: `equalize-website-jshalubyd-duncan-scott-s-projects.vercel.app`. A signed-out request redirects to Vercel SSO, so protection is on.
- Preview for 072f1c7 (the same site code; check this one): `equalize-website-1hh6k1xxs-duncan-scott-s-projects.vercel.app`, also protected.
- Founder check: open the 072f1c7 Preview signed in, paste `.local/preview-check-072f1c7.js` (SHA-256 `17975d8d…b3bdcaee3e`) into the console. It is read-only (same-origin GET requests). It compares the six existing pages byte for byte with the production reference 4f24a43, checks headers, confirms every framework module is served as JavaScript and that dev pages are absent. Expect the known 163-byte Vercel feedback element difference only.

## 3. Review gallery (local)

- Gallery index, all twelve tools: http://127.0.0.1:4311/
- Interactive site (release-rehearsal build, production headers): http://127.0.0.1:4310/tools/ and /guides/

Evidence was regenerated on the trunk in Inter for the eleven tools with
scenario files. The chores checklist shows its wave 1 evidence. Each tool
has colour and ink-saving PDFs in A4 and Letter, print-view images, and
screens at 1280 and 375 px. Rebuild with
`node .local/gallery-w07-tools/build.cjs`.

## 4. Proposed promotional copy (D-9, app bridge after a result)

Claims use only features already in the approved bank (assign and track
tasks; log shared bills and spending; split equally, by percentage or by
custom amounts; running balance; settle up). **Product confirmation against
the live app is still needed for every entry before release.** Each keeps
the shared closing, reassurance and "See how the app helps".

| Tool | Heading | Explanation |
| --- | --- | --- |
| Household bills | You know what your bills cost. Want to share them fairly? | Log shared bills in Equalize and split them equally, by percentage or by custom amounts. |
| Monthly bill tracker | Your bills are scheduled. Want to share them fairly too? | Log shared bills as they arrive and see a running balance of who has paid what. |
| Grocery budget | Your grocery budget is ready. Want to share the cost fairly? | Log grocery spending as it happens and see a running balance, then settle up when it suits you. |
| Printable shopping list | Your list is ready. Sharing the cost of the shop? | Log what each person spends on groceries and see a running balance, then settle up when it suits you. |
| First apartment | Moving in together? Keep shared costs fair from day one. | Log shared bills and setup costs as they happen and split them equally, by percentage or by custom amounts. |
| Mental load | You've mapped who does what. Want to keep it shared? | Assign tasks to people in your household and track completion together. |

The grocery team's original wording mentioned "a shared shopping list"; I
have left that out because the bank does not yet confirm the app has one.
If it does, it is the stronger line for grocery and shopping.

## 5. Remaining editorial decisions

| # | Decision | Recommendation |
| --- | --- | --- |
| D-8 | Guide titles, URLs, H1s and descriptions for the ten new guides (five money, five household; table in `docs/w07-money-wave-checkpoint.md` §3 and §1 above) | Approve after reading them on the Preview |
| D-9 | Bridge copy for six Batch 2 tools (§4) | Approve §4, subject to product confirmation |
| E-1 | **H1 case is inconsistent.** Sentence case: rent, income, expenses, chores checklist, chore chart, cleaning. Title Case: grocery, household bills, tracker, first apartment, shopping list, mental load. One guide title is Title Case (mental load); the rest are sentence case | Sentence case everywhere, matching wave 1 and the guides. A routine edit once approved |
| E-2 | **Two SEO titles exceed the 60-character advisory** (build warning): household bills 69, mental load 63 | "Household Bills Calculator: Monthly & Yearly \| Equalize" (55); "Mental Load Checklist for Shared Homes \| Equalize" (49) |
| E-3 | **"First apartment" vs "new flat".** The tool uses the US term (URL and H1); its guide uses the UK one | Keep both: the tool URL targets the higher-volume search, and the guide reads naturally in British English. Confirm |
| D-10 | Batch 2 print ceilings (provisionally approved) | Confirm on the printed samples in the gallery |

## 6. Manual checks still required (unchanged)

- Screen readers: NVDA (Windows) and VoiceOver (macOS and iOS) on each tool's form, errors, result, calendar disclosure and export bar.
- Real Safari and iOS; actual 400% browser zoom.
- Browser print dialogues in Firefox and Safari (automated print runs only in Chromium).
- Physical printing: colour and ink-saving, A4 and US Letter, one normal and one long sample per tool.
- Protected Preview verification from your signed-in browser with the read-only check script.
- Product confirmation of every bridge claim against the live app.

## 7. Risks

- **Load flake.** One Firefox cleaning test timed out once under machine contention (passed alone in 2.1 s, and in both later full runs). Watch for it in CI.
- **Font fixture drift.** Tests now pin the exact Google Fonts URL. If the site's font link changes, a Node test fails until the fixture is refreshed; that is intended.
- **Deferred:** CR-7 (needs D-9), CR-8 and CR-9 (Codex, low), CR-10 and CR-13 (low; reasons in the integration record).

## 8. Next actions

1. Founder: review the gallery and the Preview; decide D-8, D-9 and E-1 to E-3.
2. Claude: apply the approved copy (bridge entries, titles, H1 case), re-run the suites, push.
3. Codex: CR-8 and CR-9 when convenient.
4. Then: manual accessibility and physical print passes, Preview verification, and a release plan for your authorisation.
