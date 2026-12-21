# W05: updated common base with the shared calendar (D-6) (Claude, integrator)

21 December 2026. Tag **`w05-parallel-base-2`** (this record's commit) on
`w05/framework`. It **supersedes `w05-parallel-base`** (`f58534d`) as the
common base for all ten tool teams.

The founder approved three decisions on 21 December 2026:

- **D-4:** the ten parallel tool teams;
- **D-5:** push the trunk and tag for Linux CI and a protected Preview;
- **D-6:** one shared screen month calendar.

Production merge, Preview promotion and deployment are still **not**
authorised.

## 1. What changed since `w05-parallel-base`

All of it is framework, in Claude's paths. No core, no tool folder.

| File | Change |
| --- | --- |
| `src/js/ui/calendar.js` | New opt-in module: `weekdayNames`, `longDate`, `layoutWeeks`, `renderCalendar`, `revealCalendar` |
| `src/_includes/components/form.njk` | New macro `calendarView(id, caption, summary)` |
| `src/css/content.css` | `.calview` and `table.cal` rules (existing tokens only) |
| `src/dev/tools/fixture-rota/` | The chores fixture is now the working calendar fixture |
| `tests/framework/ui.test.cjs` | Four calendar unit tests |
| `tests/e2e/framework/calendar.spec.cjs` | New: layout, both week starts, narrow and wide behaviour, keyboard, display only |
| `tests/e2e/framework/reflow.spec.cjs` | The calendar fixture joins the reflow and text-spacing pages |
| `docs/w05-tool-playbook.md` | §11 calendar rules and the new base |

## 2. Calendar integration contract (for the cleaning schedule, bill tracker and chore chart)

**The agenda stays the primary view** (W04 §5 and §7.3). The calendar is a
display-only companion that repeats what the agenda already shows.

### Rules

1. **The agenda always renders, complete and visible**, at every width. It
   holds every control: paid toggles, filters and edits. The calendar holds
   text only. The module never creates a control, and a unit test enforces
   that.
2. **Place `calendarView` directly before `agendaList`**, in the same result
   block. It is a native `<details>` disclosure:
   - closed below 48rem, where the summary line costs one row;
   - opened by `revealCalendar` on wider screens, unless the visitor has
     already opened or closed it.
3. **No date arithmetic in the page or the framework.** Take the dates from
   your core, and the weekday of the first date from the household core's
   `weekday` (Monday = 0 to Sunday = 6). `layoutWeeks` only places them in
   rows of seven.
4. **Week start** uses the same convention: 0 = Monday (UK default) and
   6 = Sunday (US default). The chore chart core's `weekStartsOn` and the bill
   tracker's week-start preference pass straight through.
5. **States are words.** Use `note` for "Paid", "Overdue", "Due today" or
   "Moved from the 31st". `tone` (`done` or `alert`) and `hue` (person colour
   1–8) only repeat it visually. Today gets a "Today" tag in text.
6. **Dense days.** Each cell shows up to `maxItems` entries (default 4), then
   "n more in the list". The agenda has them all.
7. **No tool CSS for the calendar.** If you need a variant, raise a change
   request.
8. **Print is separate.** The print month grid stays `p.month`, fed from the
   same `layoutWeeks` cells, which carry `day`, `out` and `weekend`. Print
   continuation for dense dates (B07) is the tool's print model.

### API

```js
import { weekdayNames, layoutWeeks, renderCalendar, revealCalendar } from '../../js/ui/calendar.js';
import { datesInMonth, weekday } from '../../js/core/household/index.mjs'; // or the dates your core returns

const dates = datesInMonth(month).value;                 // consecutive ISO dates, through runCore in a tool
const weeks = layoutWeeks({ dates, firstWeekday: weekday(dates[0]).value, weekStartsOn });
//   → [[cell × 7]]: { date, day, weekday, weekend, label: 'Friday 5 March 2027', out: false } or { out: true, weekday, weekend }
renderCalendar(document.getElementById('result-calendar'), {
  weekdays: weekdayNames(weekStartsOn),
  weeks: weeks.map(w => w.map(c => c.out ? c : { ...c, items: entriesFor(c.date) })),
  //   items: [{ text: 'Rent £950.00', note: 'Paid', tone: 'done', hue: 2 }]
  today,                         // ISO date from ui/today.js, or null
  caption: 'March 2027',         // optional
  maxItems: 4                    // optional
});
revealCalendar(document.querySelector('[data-calendar-view]'));
```

```njk
{% from "components/form.njk" import calendarView, agendaList %}
{{ calendarView("result-calendar", "Month calendar") }}
{{ agendaList("result-agenda", "Schedule") }}
```

`layoutWeeks` accepts any run of consecutive dates. A month gives four to
six rows; a chore chart week gives one row; two or four weeks give two or
four rows. The chore chart's main view is still the task-by-day `dataTable`
(spec C4 §6). The calendar is optional there.

The working example is `/dev/tools/fixture-rota/` in the dev build.

### Behaviour verified

| Check | Result |
| --- | --- |
| Unit | Headings in both week starts. Four-row, five-row and six-row months, and every first weekday in both starts: each date appears once and in order, with consistent weekdays. Week runs. Long date labels. Bad input throws. No clock, no HTML parsing, no controls. |
| Browser (Chromium, Firefox, WebKit) | Open at 1280 px and closed at 320 px. The visitor's choice survives a redraw. Seven headings. 31 dates. "Today", "Paid", "Overdue" and "2 more in the list" appear in text. No controls inside. The region scrolls and the page does not. Keyboard toggling and scrolling work. |
| axe | Zero violations on the fixture at 320 and 1280 px |
| Reflow | No page-level overflow at 320 to 1280 px, at 200% text, or with the text-spacing overrides |

One bug was found and fixed during the build. The screen-reader-only labels
are absolutely positioned, so without a positioned scroll region they
escaped it and widened the page at 320 px in Chromium and WebKit.
`.calview__wrap` is now their containing block.

## 3. Verification at this commit

| Suite | Result |
| --- | --- |
| `npm test` | **330 pass, 0 fail, 0 todo** (326 at the previous base, plus 4 calendar tests) |
| `npm run test:e2e -- --workers=4` | **351 passed, 0 failed**, 27 engine skips (333 at the previous base, plus 12 calendar and 6 reflow tests across three engines) |
| `git diff --check` | Clean |

## 4. Machine resources: shared with Codex

Up to ten teams and two integrators share one Windows machine (20 threads,
32 GB). The protocol below binds every team, money and household.

1. **Heavy runs take the machine lock.** A heavy run is a full
   `npm run test:e2e`, a `review-evidence.cjs` run or an integrator's
   combined suite. Only one runs at a time, machine-wide. The lock is a
   directory, because `mkdir` is atomic:
   ```bash
   LOCK="/d/Flutter Apps/equalize-website/.local/locks/heavy-run"
   mkdir -p "$(dirname "$LOCK")"
   until mkdir "$LOCK" 2>/dev/null; do cat "$LOCK/owner" 2>/dev/null; sleep 60; done
   echo "<team slug> $(date -u +%FT%TZ) <what>" > "$LOCK/owner"
   # ... the heavy run, at --workers=4 ...
   rm -rf "$LOCK"
   ```
   PowerShell: `New-Item -ItemType Directory $lock -ErrorAction Stop` in a
   retry loop, then `Remove-Item -Recurse $lock` in a `finally`.
   - Always release the lock in a `finally` or trap.
   - Never delete a lock you do not hold. Ask the integrator if a lock is
     more than 60 minutes old.
2. **Light runs need no lock:** your own spec
   (`npx playwright test tests/e2e/tools/<slug>.spec.cjs --workers=2`),
   single-engine checks (`--project=chromium`), unit tests and builds.
   - At most **two workers** per light run.
   - Prefer one engine while iterating. Run all three before your checkpoint.
3. **Ports** stay as assigned: money 4410–4452, household 4510–4552. The
   integrator uses 4300–4302. 4190 and 4191 belong to an earlier session; do
   not touch them.
4. **Never stop a process you did not start.**

## 5. Push, Linux CI and protected Preview (D-5)

Recorded in a follow-up local commit after the push, because the result
cannot be known before the tag exists.

## 6. For Codex

- **New common revision:** `w05-parallel-base-2`. The integrator gives the
  full SHA in the handover message (it is this commit). Base your five
  household teams on it, not on `w05-parallel-base`. Nothing in your paths
  changed, so any work already started on the old base merges cleanly.
- **The cleaning schedule and chore chart** use the §2 contract. Their
  ownership check:
  `node scripts/check-ownership.cjs w05-parallel-base-2 HEAD --owner codex --tool <slug>`.
- **Machine resources:** §4 binds your teams too. Please confirm in your
  handover record that your teams follow it.
- **Cross-review requests** (playbook §11): money reconciliation in each of
  the five money tools, as the integrator presents them in the consolidated
  checkpoint.
- **Next change request number:** CR-7.
