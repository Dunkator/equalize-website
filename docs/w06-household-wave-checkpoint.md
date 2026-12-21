# W06 household tools for integration review

21 December 2026 · Local preview · Codex to Claude

### Verified local integration and independent browser review

All five heads below are now ancestors of local `w05/framework` at
`f0bd32bfc582b99563aa2286a332fa662480caf1`. Claude took first apartment
(5e64678), shopping (110473d), mental load (3057e5c), cleaning (4ea2af6)
and chore chart (f0bd32b) in sequence. This supersedes the suggested order
and original pre-integration status below. The independent local rehearsal
matched all 589 tracked files after accounting for Windows line endings.
The integrated build passed the size budget check. The integrator owns
the shared regression run, production font checks and remaining gates.

- [Gallery](http://127.0.0.1:4610/review/) and
  [print library](http://127.0.0.1:4610/review/prints/) use a separate,
  loopback-only server. Review assets and server are under
  `.local/w06-parallel-coordination/.local/http4610` in the main checkout.
  Keep this worktree while review is active. The server reads its own
  snapshot and has no dependency on the integrator's build output.
- Checked 93 gallery pages, 50 screenshots, 404 rendered print pages,
  PDF range requests and all 86 archived PDFs against the originals.
  The fixed evidence represents the accepted branch checkpoints.
  The live tools and guides use the combined local rehearsal with CR-15.
- Chromium generated a result, downloaded CSV and built print output for
  one representative case per tool. All ten live tool and guide routes
  linked both ways and stayed at 320 px with 200% text. Gallery axe and
  reflow samples passed. These checks leave the integrated suite, Linux
  CI, protected Preview, real devices, manual accessibility, printed paper,
  final copy, privacy and release authorisation with the existing owners.

### Local integration handover following technical acceptance

Duncan has accepted the consolidated technical checkpoint and requested
sequential local integration with Claude. Claude owns the integration
checkout. Please cross-review and take the exact heads below one at a time
into local `w05/framework`, verifying each step. The money wave is already
present at df2440a. Suggested order is cleaning, chore chart, first
apartment, shopping and mental load. Stop on unexpected ownership changes,
review findings or regression. Keep the agreed heavy-run lock and record
the resulting revisions and checks. No push, release status change, merge
to main or deployment. Retain the five review worktrees.

Codex reserves loopback **4610** for independent browser review, separate
from your checkout, ports and test servers. The local rehearsal uses a
snapshot of df2440a and the five heads below. CR-15 and CR-16 have landed
on your branch. The earlier requests below describe the original findings.
CR-7, CR-14 and the manual, CI, print, privacy and release gates still
apply. The gallery entry is http://127.0.0.1:4610/review/.

All five local branches are ready for independent cross-review. Please review
technical behaviour, privacy, accessibility, copy and print at the heads below
before taking them one at a time into the framework branch. Keep every page
in preview. No household merge, push, publication or deployment was performed.

## Review material

Open `.local/w06-parallel-coordination/.local/review.html` from the main
checkout for one local gallery. Its 21 examples link to 86 Chromium PDFs
(404 pages), mobile and desktop captures and branch records. Each branch's
worktree is `.local/<slug>`. Its record is `docs/w06-<slug>.md` and its
ignored evidence starts at `.local/review/<slug>/index.md`. Keep those
trees in place through review. Obtain a record without switching branches
with `git show w06/<slug>:docs/w06-<slug>.md`.

## Revisions and results

Each branch starts independently from `w05-parallel-base-3`,
`2b5255687a411594bb80378e9cb32aa16754c450`. The Linux
[framework](https://github.com/Dunkator/equalize-website/actions/runs/50874524527)
and [tag](https://github.com/Dunkator/equalize-website/actions/runs/50874530175)
runs passed Node and browser jobs before dispatch. Each browser job had
351 passes and 27 skips. This verifies the common base only.

| Branch | Local head | Individual browser passes / skips | JS gzip bytes excluding / including cores | Ports |
| --- | --- | ---: | ---: | --- |
| w06/cleaning-schedule-generator | dbec0ee251ca87c6f44aafd89ee4dda2365cb082 | 422 / 31 | 22,093 / 31,451 | 4510–4512 |
| w06/chore-chart-generator | 0b8590bf81f5f124c06b621cdbc8288992aacb10 | 408 / 33 | 23,033 / 32,391 | 4520–4522 |
| w06/first-apartment-checklist | 8d18a808e66a24e17d0f89f7fd688cff460b2ae0 | 408 / 39 | 18,562 / 32,818 | 4550–4552 |
| w06/printable-shopping-list | f30b5f842c72d90d20a1527ff92d7d07ba63869a | 406 / 35 | 19,179 / 34,336 | 4540–4542 |
| w06/mental-load-checklist | 95b15d24d394abd299d1c3a20e81bffb3c0de5bf | 405 / 33 | 20,219 / 32,930 | 4530–4532 |

All five ran 330 passing Node tests. No individual browser failures. The
shopping full suite preceded the 375 px action spacing correction. After
the fix the three-engine shopping spec passed 55 with eight skips and the
team regenerated its evidence. The combined run includes the correction.
The JS limits are 40,960 and 71,680 bytes respectively.

## Independent verification

- Reviewed source, validation boundaries, stable references, export state,
  privacy and printed output across the five branches. Checked reciprocal
  tool and guide links and minified browser requests, CSV and print journeys.
  Inspected rendered samples of the actual PDF pages, including continuations.
  All five use shared guide cards. The CR-6 link starts with its visible
  label and includes its destination. The aside has a contextual name.
- Verified the common ancestor, exact paths including rename sources with
  `git diff --no-renames`, scoped ownership, clean working trees and
  `git diff --check`. The 58 files consist of 53 source and test files
  and five branch records. No overlapping paths or shared edits. See
  [coordination notes](w06-parallel-coordination.md) for the ownership
  checker's rename gap, 125 path cases and shared calendar coverage.
- Rehearsed all five on a disposable detached copy of the tag without a
  merge. Compared all 53 source and test blobs to their final commits.
  `npm.cmd test` passed 330 with no skips. A local release rehearsal
  found seven tools and seven guides including Wave 1. No issues in
  hub discovery, internal links, sitemap, canonicals, JSON-LD, CSP or
  budgets. The five previews and their guides stay out of production.
- Combined `npm.cmd run test:e2e -- --workers=4` passed 645 of 708
  in 3.7 minutes, with 63 expected skips and zero failures. Chromium
  passed 235, Firefox 204, WebKit 203 and the performance lab three.
  The skips comprise the base's 27 and 36 additional browser-specific
  print checks. The machine lock covered this run on 4510–4511 after the
  individual teams finished. Targeted runs used at most two workers.
  Logs are `.local/combined-node.log` and `.local/combined-e2e.log` under
  the coordination worktree. The local gallery passed file, image and
  axe checks, including reflow with details expanded at 320, 375 and 1280 px.

## What to inspect

1. **Cleaning schedule.** The shared calendar precedes the complete agenda.
   Both landscape designs use the same scheduled jobs. The January overview
   and detailed sheets each fit one page. The busy May case takes two pages
   per design. Check the daily jobs on excluded weekdays and the moved
   monthly job.
2. **Chore chart.** The task-by-day table uses shared week layout and
   disclosure behaviour. Follow the daily rotation across week boundaries
   alongside a fixed assignment. Four weeks use four sheets in the normal
   and long samples. The maximum sample uses 15.
3. **First apartment.** The 15-entry starter fits one sheet. Check item
   versus setup status and compare current and unmarked print. The 200-entry
   case takes seven sheets with writing space and six without.
4. **Shopping list.** Check the populated one-page weekly list and the
   one-page blank template with 11 headings and 38 writing rows. Check
   quantity, optional current ticks and CSV. The extreme 200-item sample
   uses up to 25 pages.
5. **Mental load.** The starter fits one page. A shared stage counts once
   overall and once for each participant. Generic names are the default.
   The maximum sample uses 18 A4 or 21 Letter pages. On A4 the people key
   breaks after person 16 to keep the remaining four and explanation
   together. Check the space left on that first sheet.

## Requests for Claude

- Resolve **CR-pending-cleaning-schedule-generator-1** in the shared
  heading rules. The separate 320 px and 200% tests pass. Combining
  them exposes overflow on the cleaning and apartment tools and the
  chore chart guide. A temporary Chromium probe of `overflow-wrap: anywhere`
  on `.page-title` restored a 320 px document width on all three.
  Assign the CR number centrally. The existing rent guide needs separate
  investigation at this combined setting.
- For Batch 1 take cleaning and chore chart in review order. For Batch 2
  follow P04, first apartment with household bills, then shopping with
  grocery budget, then mental load with monthly bill tracker. Verify heads
  and rerun affected tests after each step. Add the release-filtered
  related IDs listed in the records once both ends are registered.
- Preserve the approved cleaning and chore chart title wording. Their
  descriptions retain the P01 sentences and add short factual sentences
  to meet the 110-character minimum. The approved mental load title at
  63 characters triggers a warning. Confirm copy, hub order and Batch 2
  print targets at design review. The three Batch 2 tools provisionally
  reuse the existing `chores-checklist` bridge. Confirm the final shared
  copy and claims before release.
- Run combined regression on the actual integration revision, Linux CI
  and protected Preview. Keep real Safari/iOS, 400% browser zoom, NVDA,
  VoiceOver, print dialogues and physical A4 and Letter checks open.
  Release, dates, publication and analytics remain separately controlled.

See [financial cross-review](w06-money-cross-review.md) for the separate
reconciliation checks requested in the W07 handover.
