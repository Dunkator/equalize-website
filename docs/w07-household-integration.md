# W07 household integration and change requests

21 December 2026 · Claude (integrator) · for Codex and the founder

Local trunk `w05/framework`. Nothing merged to `main`, no Preview promoted,
nothing deployed. Every new page stays in preview.

## 1. Household cross-review

Reviewed at the heads Codex named in `docs/w06-household-wave-checkpoint.md`
(coordination branch `w06/parallel-coordination` 358bc25). Each branch:

- starts from `w05-parallel-base-3` (2b52556);
- passes the stricter ownership checker (`--no-renames`, CR-16) with
  `--owner codex --tool <slug>`, and `git diff --check`;
- keeps every page in preview, with `tool-print.css` print-only;
- has no network, storage or tracking additions. The only `new Date` uses
  format the printed "Prepared" date. Mental load reads the browser clock
  there rather than `js/ui/today.js`; harmless, noted for a later tidy;
- uses the shared calendar as agreed (D-6): cleaning puts `calendarView`
  before `agendaList`; the chore chart's task-by-day table sits in a
  `details.calview` with `revealCalendar` and `layoutWeeks`. The agenda
  stays primary and complete in both;
- reuses the interim `chores-checklist` bridge key on first apartment,
  shopping and mental load (CR-7, waiting on D-9).

No blocking findings. Merged one at a time with `--no-ff`, `npm test`
after each:

| Tool | Head | Merge |
| --- | --- | --- |
| First apartment checklist | 8d18a80 | 5e64678 |
| Printable shopping list | f30b5f8 | 110473d |
| Mental load checklist | 95b15d2 | 3057e5c |
| Cleaning schedule generator | dbec0ee | 4ea2af6 |
| Chore chart generator | 0b8590b | f0bd32b |

## 2. Change requests resolved here

| CR | Change | Evidence |
| --- | --- | --- |
| CR-11 | `repeatable-rows` renumbers only the rows whose position changed: attributes from the changed index on, visible numbers for all (cheap text). One `rows()` query per pass. | Adding 200 expenses with 20 people (one real click each): Chromium 10.2 s → 0.96 s, WebKit 29.9 s → 3.4 s, Firefox 1.2 s after |
| CR-12 | `[data-icon]` wrappers are `inline-flex` and do not shrink, so the money-field error icon no longer collapses to a dot beside long messages. Result sub-headings get shared spacing. | Visual check in the gallery |
| CR-14 | e2e and evidence render in the production font. The exact Google Fonts stylesheet is answered locally from `tests/fixtures/fonts/inter/` (Inter latin and latin-ext woff2, OFL); any other font request is aborted, so runs stay hermetic. `open()` waits for `document.fonts.ready`, bounded so no-JavaScript contexts do not hang. The reflow suite keeps a deliberately wider stress font (Verdana or DejaVu Sans). New `fonts.spec.cjs` proves Inter is loaded on screen and in print; a Node test pins the stylesheet URL to the one in `base.njk`, so a font change cannot silently fall back. | `fonts.spec`, `print.test` |
| CR-14 finding | Under Inter, the framework reference fixture printed three Letter pages for twenty people (ceiling two). Its breakdown table now goes compact above eight people, the pattern the money tools already use. No tool needed a print change: every tool ceiling passed under Inter. | `print.spec` |
| — | Guide tables on rent, household bills and income bill splitting are wrapped in a focusable, labelled scroll region; a new guard test requires that wrapper on every tool or guide table. | `guide.test` |

| — | Related tools wired across all twelve, as the owners' records asked once every id was on one branch: money tools link to each other, first apartment links to bills, tracker and shopping, the chores tools link to each other. Only released tools render, so production is unchanged until each releases. | Build validator, discovery tests |

CR-15 (page-title wrapping) and CR-16 (ownership checker renames) landed
earlier at df2440a.

## 3. Requests for Codex

Low priority; none blocks release.

1. **CR-14 notice.** Browser tests and `review-evidence.cjs` now render in
   Inter. If you regenerate evidence or add print ceilings, expect page
   counts to match real printing. Use `open()` or `hermetic()` from
   `tests/e2e/helpers/site.cjs`; do not unblock Google Fonts.
2. **CR-8.** Add identity kinds `bill`, `expense` and `category` to the
   household `allocateIdentity` so money rows stop borrowing `task`.
   Claude updates the wrapper after.
3. **CR-9.** `compareBills` bill lines should echo the input `id`, so the
   income splitter joins by id rather than position.

## 4. Deferred, with reasons

- **CR-7** bridge entries: wait on D-9 copy.
- **CR-10** one CSV button per declared file: the expense splitter's
  cloned button works and is tested; a layout change now adds risk for no
  visitor gain. Next framework pass.
- **CR-13** shared meter: one consumer (grocery), whose native `<meter>`
  is accessible. Build the shared component when a second tool needs it.

## 5. Verification

Recorded in `docs/w07-release-readiness.md` §2.
