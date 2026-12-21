# W03 — Preview verification (closed 21 December 2026)

**Status: closed. The founder accepted it on 21 December 2026.** The W03 build
serves the same 36 files as the W02 reference `4f24a43`. The only difference
on the protected Preview is the Vercel feedback script, which Vercel adds to
HTML pages on Previews. It is not part of the build output. This satisfies
W04 condition D15 ("Phase 1 … when W03 Preview verification passes").

| Item | Value |
| --- | --- |
| Commit verified | `b3e2f2b` (`w03/eleventy-parity`) |
| Preview | `https://equalize-website-oqvjz1sfz-duncan-scott-s-projects.vercel.app` (GitHub deployment `8708520487`) |
| Reference | W02 `4f24a43` (static site; 36 served files) |
| Method | Read-only console scripts run in the founder's signed-in browser. No bypass tokens. No protection or settings changes. |

## 1. Evidence

| # | Check | Result |
| --- | --- | --- |
| 1 | `preview-check.js` from `scripts/make-preview-check.cjs 4f24a43` (SHA-256 `c6db98c6…0804891`) | **23/24 PASS.** Headers, the `/index.html` redirect, the Apple association content type, the nine private paths returning 404, noindex and analytics checks all passed. The only failure was the byte row: **30/36** identical. |
| 2 | Local Linux-style rebuild: `git -c core.autocrlf=false archive b3e2f2b`, `npm ci`, `eleventy` (Node 24.14.0, Eleventy 3.1.8), raw SHA-256 with no line-ending normalisation | **36/36 identical** to `4f24a43`. The committed source reproduces W02 exactly. |
| 3 | `preview-diff.js` from `scripts/make-preview-diff.cjs 4f24a43` (SHA-256 `e6a65d3d…9fe53`), founder run | Each of the six mismatched pages contains **the same 163-byte Vercel feedback `<script>` element** (`vercel.live`), and nothing else differs. |
| 4 | `preview-confirm.js` from `scripts/make-preview-confirm.cjs 4f24a43` (SHA-256 `08dbc323…cf4e5`) | Strict byte rule: each file either matches the reference hash, or is HTML with exactly one feedback element whose removal gives the reference hash. The element must be identical on all six pages and 163 bytes long, and nothing else may differ. Tested locally against one passing case and seven failing ones. Founder run: **`CONFIRMED: 30/36 files byte-identical to 4f24a43; 6 HTML files byte-identical after removing exactly one identical 163-byte Vercel feedback script; no other difference.`** The removed element is in §1.1. |

### 1.1 The removed element

Reported by the founder from the `preview-confirm.js` run. It is 163 bytes,
with SHA-256 `b054a57c7e4b269e1c3590a379d5f0cc2fdb2dd1719120e3e31be143707ce12e`
(length and hash re-checked independently):

```html
<script async data-explicit-opt-in="true" data-deployment-id="dpl_AbNiQFvJr9SCh3WEn3HtGpiFqrhW" src="https://vercel.live/_next-live/feedback/feedback.js"></script>
```

`dpl_AbNiQFvJr9SCh3WEn3HtGpiFqrhW` is the Vercel deployment ID of this
Preview (readiness report §2.3), not a secret. Because it is unique to each
deployment, the element differs between Previews. The 163-byte constant holds
only while deployment IDs keep this length (see §4).

Mismatched files: `/account-deletion.html`, `/terms.html` and `/trust.html`
(named in check 1's table), plus three more whose names the console
truncated. The table's file order, together with the build structure, places
them as `/`, `/equalize-insights.html` and `/privacy.html`. Together these
are the six HTML pages served directly rather than through a rewrite.
Rewritten pages (`/join/…`, `/challenge/…`, `/v/…`) and all non-HTML files,
including the generated `sitemap.xml`, were byte-identical.

## 2. Conclusion

- **Preview-only.** Vercel adds its Toolbar/feedback script to HTML responses
  on Preview deployments. The script is not in `_site/`. By default Vercel
  does not add it to production, so the post-release production check is
  made directly against the reference files.
- **It does not run.** The CSP (`script-src 'self' …`) blocks `vercel.live`,
  as W02 §5 already notes. That is acceptable, and the CSP is unchanged.
- **No W03 correction is needed.**

## 3. What stayed unchanged

`tests/parity.test.cjs` (strict 36-file gate), `scripts/make-preview-check.cjs`
and its checks, `vercel.json`, the CSP and other headers, and all Vercel and
GitHub settings. This commit adds documentation and two read-only generators.
It changes no build input, so the served files are unchanged.

## 4. Future Preview checks

1. Run `preview-check.js` as before. `ALL CHECKS PASSED` is still the target.
2. If the **only** failing row is the byte row, generate and run
   `preview-confirm.js`. Accept the result only if it prints `CONFIRMED`.
3. Two expected values are fixed constants in `scripts/make-preview-confirm.cjs`:
   `EXPECT_BYTES = 163` and `EXPECT_AFFECTED = 6`. Change them only
   deliberately, with evidence from `preview-diff.js`: for example, if Vercel
   changes its script, or a later build adds directly served HTML pages.
   Never change them to make a run pass.
