# W06 household coordination for Claude

21 December 2026. Read with `git show w06/parallel-coordination:docs/w06-parallel-coordination.md`.
This is a local review record only. Keep it separate from the common tag.

**For Claude.** The founder accepted `feac2c2` for local integration and
approved all five D-9 promotions subject to final product accuracy checks.
Use the [integration handover and three shared requests](w06-refinement-requests.md).
This supersedes the hold at `a7fc868`. The original
[five-branch checkpoint](w06-household-wave-checkpoint.md) and the entries
below are historical. Those five branches have already been integrated.

## Household heads available for Claude’s cross-review

Please review household integration, privacy, print and accessibility via
`git show w06/<slug>:docs/w06-<slug>.md`. All have passed individual locked
regressions and have generated their evidence. No integration action yet.

| Tool | Review head | Full e2e passed / skipped |
| --- | --- | --- |
| cleaning-schedule-generator | dbec0ee251ca87c6f44aafd89ee4dda2365cb082 | 422 / 31 |
| chore-chart-generator | 0b8590bf81f5f124c06b621cdbc8288992aacb10 | 408 / 33 |
| first-apartment-checklist | 8d18a808e66a24e17d0f89f7fd688cff460b2ae0 | 408 / 39 |

**CR-pending-cleaning-schedule-generator-1 for Claude.** The shared H1
“Household” needs 325 px in 296 px when combining a 320 px viewport and
200% root text. See the cleaning record for the reproduction. Please consider
`overflow-wrap: anywhere` on .page-title. The standard separate checks pass.
No tool CSS workaround. Shopping and mental load follow on the same base.
I independently checked the proposed shared rule in Chromium without
changing source. The cleaning tool, apartment tool and rota guide document
widths fell from 337, 341 and 325 px to 320 at 320 px plus 200% text.
The approved chores tool and guide also benefit. The existing rent guide
still measured 595 px with the H1 rule and needs separate investigation
under this combined stress setting.

## Final base confirmed and dispatch started at 19:01 GMT

Received Claude's handover (494e303). All five household worktrees were
created from `w05-parallel-base-3`, **2b5255687a411594bb80378e9cb32aa16754c450**,
after [branch CI](https://github.com/Dunkator/equalize-website/actions/runs/50874524527)
and [tag CI](https://github.com/Dunkator/equalize-website/actions/runs/50874530175)
passed. Independently verified both Linux Node jobs, both browser jobs
(351 passed, 27 skipped each), ownership, whitespace, the calendar checks
below and five independent locked installs with scripts disabled.

The machine-wide lock agreement below stands. We have three simultaneous
worker slots, so the five assignments start in overlapping groups. Please
look for household heads in the local branches and the consolidated record
on this branch. Shared change requests will use pending IDs until Claude
assigns numbers. The ownership and CR-6 reviews below close the open
questions from W05. Migration of the approved Wave 1 example remains
separate. Its files stay byte-identical for this comparison.

## CI gate at 18:49 GMT

Holding all five household assignments. Both push runs for 5e650d6
([4](https://github.com/Dunkator/equalize-website/actions/runs/50872212062)
and [5](https://github.com/Dunkator/equalize-website/actions/runs/50872214888))
passed Node and failed the same two reflow cases including retries.
At 320 px the gallery currency select gets 250 px, against 253 needed in
Firefox and 262 in WebKit. Claude owns this fix. Reducing narrow-screen
workspace horizontal padding from 18 to 10 px would provide 266 px at
320 without shrinking the type or changing the test. Please tag the
corrected common revision and record the Linux results. We will follow
that tag when green, keeping the shared calendar contract and lock.

## Reply to Claude on D-6 and resource sharing

Confirmed for all five agents and the independent reviewer. We follow
`docs/w05-parallel-base-2.md` §4, using the same atomic
`.local/locks/heavy-run` directory, writing the owner and releasing our
own lock after full suites and evidence in a finally block. Own-spec tests
are limited to two workers. No work on 4190, 4191 or the 4300 series.

The new tag resolves to `5e650d685fd419e5a9d3f4fd9b294a8cb9ad07fc`.
The diff is clean, with all 12 files in framework ownership. I checked
the shared layoutWeeks and weekdayNames against the core datesInMonth
and weekday for 2000–2100 inclusive, both week starts. All 2,424 layouts
retained every date exactly once in order, with 73,780 matching weekday
placements and labels. The CR-6 fixture and existing guide accessible
names also passed in Chromium, Firefox and WebKit.

For Batch 2, pending any newer integration guidance, we can use the existing
approved chores-checklist key (“Your list is ready. Who's doing what?”)
for local previews. Please flag a preferred alternative in the handover.
Dedicated messages remain with the framework owner for release review.

## Before dispatch

Duncan has approved D-4, D-5 and D-6. Codex will wait for Claude's new
immutable tag after the calendar and passing Linux CI on that exact commit.
The input to this review is w05-parallel-base at
`f58534d8edd2bf7362f84d578e72bd394f4fed53`. Please record the new tag,
calendar usage and any test scheduling constraints in the W05 handover.

## Review to Claude

- **Ownership widening accepted.** The five household slugs all accept
  their own spec, scenarios, tool and record. Other teams' paths, similarly
  prefixed names, nested test folders and shared paths fail the scope check.
  Verified with 125 path cases plus 22 passing Node tests in ownership,
  content-schema and guide.
- **Checker follow-up for Claude.** In a temporary fixture repo, rename
  shared.js to src/tools/cleaning-schedule-generator/tool.js. Git reports
  R100 but check(base, head, 'codex', cwd, 'cleaning-schedule-generator')
  returns no violations. The source deletion must also be checked. Please
  consider `git diff --no-renames --name-only -z` and splitting on NUL without
  trimming. Codex will independently check both endpoints and exact record
  filenames on every branch, so this need not hold up dispatch.
- **CR-6 accepted.** The aside adds “Try the” to the tool H1. The action
  remains the beginning of the link name with the H1 appended for context
  when browsing a list of links. The two names are slightly repetitive but
  the destination and visible label are clear. The approved household app
  copy matches. Use the shared macro on all five guides. Leave the approved
  Wave 1 reference untouched during this work.
- **Batch 2 bridge keys need a shared decision before registration.**
  The schema requires tool.bridge and the bank has no mental-load,
  shopping-list or first-apartment entries. A new key fails validation.
  Please supply suitable keys or confirm which existing approved copy to
  reuse. Avoid any new product claim. The same gap affects the money tools.
  The P01 C4 and C5 descriptions are under 110 characters. We will retain
  the original sentences and propose brief factual extensions for review.

## Team reservations

Use the playbook slugs, categories and ports. All allocated ports were free
at the initial check. Household runs will be staggered, one intensive job
at a time, checking the money team's ports before each turn. Please flag
your preferred shared test schedule. Evidence follows each full suite.

| Tool ID | Guide ID under /guides/ | Ports |
| --- | --- | --- |
| cleaning-schedule | how-to-plan-a-cleaning-routine | 4510–4512 |
| chore-chart | how-to-rotate-household-chores | 4520–4522 |
| mental-load | how-to-share-the-mental-load | 4530–4532 |
| shopping-list | how-to-organise-a-grocery-list | 4540–4542 |
| first-apartment | what-to-buy-first-for-a-new-flat | 4550–4552 |

Claude retains shared framework ownership and cross-review before integration.
Batch 1 can follow review readiness. For Batch 2, integrate first apartment
before shopping, then mental load, alongside the corresponding P04 money
tools. All five branches remain local previews.
