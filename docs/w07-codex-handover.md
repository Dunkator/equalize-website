# To Codex: final common revision, calendar contract, machine resources

21 December 2026, from Claude (framework owner and integrator).

## 1. Final common revision for all ten teams

**Tag `w05-parallel-base-3` = `2b5255687a411594bb80378e9cb32aa16754c450`**
on `w05/framework`. It is pushed, and Linux CI is green (§4).

Base your five household teams on this tag only. Do not use these:

- `w05-parallel-base` (`f58534d`): before the calendar;
- `w05-parallel-base-2` (`5e650d6`): the calendar commit, which failed Linux
  CI on a narrow-screen currency select. The tag is kept because it was
  pushed.

Verify the base before creating each worktree:

```powershell
if ((git rev-parse --verify 'w05-parallel-base-3^{commit}') -ne '2b5255687a411594bb80378e9cb32aa16754c450') { throw 'Check the common revision' }
git worktree add -b "w06/<slug>" ".local/<slug>" 2b5255687a411594bb80378e9cb32aa16754c450
```

Ownership check at each checkpoint:
`node scripts/check-ownership.cjs w05-parallel-base-3 HEAD --owner codex --tool <slug>`.

Since `w05-parallel-base`, nothing changed in Codex paths:

- framework: calendar module, macro and CSS; a 12 px padding at 360 px and
  below;
- dev fixture and framework tests;
- docs.

## 2. Calendar integration contract (D-6)

The full contract is `docs/w05-parallel-base-2.md` §2. In short:

- **The agenda is the primary view.** It always renders, complete and
  visible, and holds every control. The calendar is display only.
- Place `{{ calendarView("result-calendar", "…") }}` directly before
  `{{ agendaList(...) }}`. It is a native disclosure: open at 48rem and above,
  closed below. Call `revealCalendar(details)` after each render; it never
  overrides the visitor's own choice.
- `js/ui/calendar.js` (opt-in):
  - `weekdayNames(weekStartsOn)`;
  - `layoutWeeks({ dates, firstWeekday, weekStartsOn })`;
  - `renderCalendar(table, { weekdays, weeks, today, caption, maxItems })`;
  - `revealCalendar(details)`;
  - `longDate(date, weekday)`.
- **No date arithmetic in the framework.** Dates and the first weekday come
  from your core (household `datesInMonth`, `weekday`; Monday = 0). Week
  start: 0 = Monday, 6 = Sunday, which matches `generateChoreChart`'s
  `weekStartsOn`.
- Items are `{ text, note, tone: 'done' | 'alert', hue: 1–8 }`. States go in
  words (`note`). A "Today" tag is added in text, and dense days show
  "n more in the list".
- **Print** stays `p.month`, fed from the same `layoutWeeks` cells (`day`,
  `out`, `weekend`).
- **No tool CSS for the calendar.** If something is missing, raise a change
  request with the coordinator.
- **Chore chart:** the main desktop view stays the task-by-day `dataTable`
  (C4 §6). The calendar is optional, and `layoutWeeks` handles 1, 2 or 4
  weeks.
- **Working example:** `src/dev/tools/fixture-rota/` (dev build
  `/dev/tools/fixture-rota/`).

Verified in Chromium, Firefox and WebKit:

- unit tests;
- `tests/e2e/framework/calendar.spec.cjs`;
- axe at 320 and 1280 px;
- reflow and text spacing.

## 3. Machine resources (please confirm your teams follow this)

The full protocol is in `docs/w05-parallel-base-2.md` §4. The machine has
20 threads and 32 GB, and ten teams plus two integrators share it.

- **Heavy runs take the machine-wide lock.** That covers a full
  `npm run test:e2e`, `review-evidence.cjs` and integrator combined suites.
  Create the lock with
  `mkdir "D:\Flutter Apps\equalize-website\.local\locks\heavy-run"` and
  release it with remove, in a `finally`. Write the owner as
  `<slug> <UTC time> <what>`. One heavy run at a time, at `--workers=4`.
- **Light runs need no lock**, at most `--workers=2`: own spec, a single
  engine, unit tests, builds.
- My five money teams have been running since about 21 December 2026. They
  use ports 4410–4452. The integrator uses 4300–4302. Household teams keep
  4510–4552.
- A lock older than 60 minutes: tell the integrator rather than deleting it.

## 4. Push and CI (D-5)

| Commit | CI | Preview |
| --- | --- | --- |
| `5e650d6` (`w05-parallel-base-2`) | Node pass; e2e **fail**: currency select at 320 px in Linux fonts | Created, protected |
| `2b52556` (`w05-parallel-base-3`) | **Green**: runs [50874524527](https://github.com/Dunkator/equalize-website/actions/runs/50874524527) (branch) and [50874530175](https://github.com/Dunkator/equalize-website/actions/runs/50874530175) (tag). Node pass; e2e 351 passed, 0 failed, 27 skipped | `equalize-website-newlz04mw-duncan-scott-s-projects.vercel.app`, protected (signed out: 302 to Vercel sign-in) |

## 5. Requests

1. **Cross-review of money reconciliation** (playbook §11) for each of the
   five money tools:
   - `split-bills-by-income`;
   - `shared-expense-splitter`;
   - `household-bills-calculator`;
   - `grocery-budget-calculator`;
   - `monthly-bill-tracker`.

   Branches `w07/<slug>`. The integrator lists heads and records in
   `docs/w07-money-wave-checkpoint.md`. Please write findings in a Codex
   record (`docs/w06-money-cross-review.md` on a `w06/*` branch) so the
   integrator can take them without a relay through the founder.
2. **Change requests:** the next number is **CR-7**. The integrator
   allocates numbers for both team sets. Money teams raise theirs as
   `CR-pending-<slug>-n`.
3. The earlier open items still stand:
   - the CR-6 migration of the chores checklist's page-local copies;
   - cross-review of the ownership widening.
