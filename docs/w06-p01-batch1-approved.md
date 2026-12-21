# Equalize Website — W06-P01: Approved Batch 1 Specifications

Status: approved by the founder, subject to the amendments below.
This is a standalone, structured specification record of the approved W06-P01
report. It includes all six tool contracts, shared requirements, acceptance
fixtures and the development plan; it is not an implementation-status claim.

Reference SHA: 9246cb441783abccec3d456e1ef61b6b6dc31ac0
Reference date: 20 December 2026
Reference subject: W02: establish production baseline (SEO host, pricing accuracy, a11y, headers)
Repository: Dunkator/equalize-website
Website: https://equalizeapp.com

## Founder amendments — authoritative

- W05 D3 (21 December 2026) names the five-item checklist group **Food & shopping**.

- Prioritise simple initial user journeys; progressively disclose advanced settings.
- Retain /tools/split-bills-by-income/ as the proposed income tool URL.
- Retain /tools/shared-expense-splitter/ as the proposed settlement tool URL.
- Browser printing, CSV exports and memory-only processing are approved for initial release.
- All tools remain free and ungated.
- New analytics events must NOT be enabled until privacy implications and analytics
  configuration are separately approved.

The two financial URLs below incorporate these amendments. Other proposed URLs
remain subject to future framework integration. W06-P02 authorises only isolated,
framework-independent household logic and tests, not UI or website integration.

## A. Executive summary

Six distinct tools share exact financial allocation or editable household task data.

| Tool | Question | Main result |
| --- | --- | --- |
| Rent split | How should we allocate this rent? | Contributions under an agreed method |
| Income-based bills | How do income proportions change contributions? | Equal versus proportional comparison |
| Expense settlement | Given what everyone paid, who owes whom? | Balances and transfers |
| Checklist | What needs doing? | Personalised household task inventory |
| Cleaning schedule | When should cleaning happen? | Dated cleaning plan |
| Chore chart | Who is responsible? | Named fixed/rotating assignments |

No arrangement or chore allocation is represented as objectively fair.

### Confirmed at the reference commit

- Static marketing HTML/CSS/JavaScript, design tokens, navigation, native FAQ disclosures.
- store-links.js centralises Apple/Google destinations.
- analytics.js has opt-out, GPC/DNT handling, URL scrubbing and restricted store events.
- privacy.html describes existing website analytics, hosting and font requests.
- vercel.json supplies current routing/security headers.
- Node-based regression tests exist.
- docs/w02-production-baseline.md records remediation and says Eleventy had not started.

No Eleventy configuration, shared tool framework or six-tool implementation existed
at that SHA. Website claims about app expenses, balances and chores were inspected,
but app capabilities were not independently verified. Import, sync and recurring
rotation must not be promised. The reference is committed source, not verified
production deployment state.

### Supplied search research

| Search term | UK estimated monthly volume | US estimated monthly volume |
| --- | ---: | ---: |
| Rent split calculator | 170 | 3,600 |
| Chore chart for adults | 170 | 2,400 |
| Household cleaning schedule | 590 | 6,600 |
| Income-based bill splitting calculator | 70 | 110 |
| Household chores checklist | 480 | 2,900 |
| Split expenses calculator | 70 | 320 |

These are estimates, not promised traffic. Related themes below carry no invented
metrics. Keep household tools distinct through what/when/who intent; do not create
near-duplicate adult/couple/roommate or UK/US landing pages at launch.

## B. Shared framework requirements

### Page and architecture contract

The Eleventy migration is planned, not an implemented assumption. Approve build
structure/template language separately. Render public educational content and
metadata statically; use independent client modules for interaction. No SPA,
account system, database or general-purpose rules engine is needed for Batch 1.

Page order: breadcrumb/H1/short explanation; free/no-account statement; inputs and
explicit Calculate/Generate/Build action; result/methodology; print/export; worked
examples/FAQs/related links; secondary Equalize invitation. Keep the first journey
short and disclose advanced choices progressively.

Without JavaScript, educational content/links remain and personalised-generation
requirements are explained. Do not present non-working controls as functioning.

Shared responsibilities: tool template, labelled/error-linked controls, member
editor with stable IDs, money parser/formatter, exact allocation, task catalogue,
date recurrence, eligibility/rotation, result displays, print layouts, CSV/copy
helpers, metadata and generated discovery/sitemap data. Tool-specific metadata
should avoid concurrent hand edits to central lists.

Pure core operations accept explicit inputs and return result/warnings or stable
error codes/field paths. No DOM, storage or network inside algorithms. No partially
successful financial totals. Relevant form changes mark a prior result stale and
disable its export until recalculation; filtering/grouping is presentational.

### Common limits and validation

- Financial members: 2–20; chore members: 1–20.
- Member labels: 40 characters, initially generic and distinguishable.
- Bills: 100; expenses: 200; chore/cleaning selected tasks: 100; checklist: 200.
- Room instances: 20; task title: 100 characters; optional note: 240.
- Estimated duration: whole minutes 1–480, or unknown.
- Individual monetary input: at most 999,999,999 major units.
- Blank differs from zero; trim labels; stable IDs survive renaming/reordering.
- User text is rendered as text, never HTML.
- Resolve references before member/room deletion; never silently drop invalid rows.
- Preserve entries on error; never truncate at limits.
- Confirm destructive reset when substantive work would be lost.

### Money and reconciliation

Proposed currencies: GBP, USD, EUR, CAD, AUD, NZD, INR, SGD, ZAR (two decimals),
JPY (zero), KWD (three). Explicit configuration determines precision. Display ISO
codes with ambiguous symbols. Default GBP for en-GB and USD for en-US; other
locales select explicitly. No IP-derived currency or FX conversion.

One currency per session. Parse decimal strings to integer minor units; use exact
integer arithmetic, including products and remainders. BigInt is suitable.
Accept 1234.50 or correctly grouped 1,234.50; reject 1.234,50, malformed grouping,
scientific notation, NaN, infinity and excess precision. Pad valid decimals for
display; do not silently round invalid input. Currency change clears amounts after
confirmation, preserving members/non-monetary structure.

For amount T and nonnegative integer weights w[i], W=sum(w):
q[i]=floor(T*w[i]/W). Give remaining minor units to descending division remainders;
ties use stable member creation order. Zero weights receive zero; all-zero weights
fail. Equal split uses unit weights. All amounts reconcile exactly.

Allocate each bill/expense separately, then sum rounded line allocations. Explain
differences from allocating the combined total once. Rounded display percentages
are approximate and never drive monetary totals. Explain remainder allocation;
do not promise that deterministic ties balance pennies across sessions.

### Household data and dates

Tasks have stable IDs/optional catalogue lineage, title, category, optional room,
duration and note; recurrence/assignment are optional tool-specific extensions.
Checklist does not require recurrence/assignments. Catalogue suggestions are
editable, not universal obligations or objective fairness measures.

Use Gregorian date-only YYYY-MM-DD values and explicit current-date inputs.
Do not shift dates through local/UTC timezone conversions.

### UX and accessibility — all tools

Mobile single-column labelled cards, desktop tables where useful, no page-level
horizontal scrolling at 320 CSS pixels, 200% text/400% zoom support. Visible focus,
logical keyboard order, no drag-only actions, labels/legends/fieldsets, linked inline
errors and focusable error summary. Announce results briefly, not every keystroke.
Text supplements colour; primary touch targets aim for 44×44 CSS pixels.
Respect reduced motion; use semantic tables; never rely on canvas-only results.
Target WCAG 2.2 AA with manual keyboard/screen-reader and automated checks.

### Print/export/sharing — approved

Browser Print / Save as PDF, accurately labelled, supports A4 and US Letter.
Print result without navigation, ads, form controls or prominent app promotion.
Repeat table headings; sensible page breaks; grayscale readability.
Client-side CSV for all tools; financial plain-text copy summaries.

CSV: explicit ISO currencies, decimals without grouping, ISO dates, correct
quoting and formula-injection protection for text, UTF-8 and generic filenames.
Export approved columns, not full application state.

- Rent: member, method, contribution, currency.
- Bills: bill, member, equal amount, proportional amount, difference, currency.
- Settlement: separate balance and transfer exports.
- Chores: date, task, room/category, assignee, estimated minutes.
- Cleaning: date, task, room, recurrence, estimated minutes.
- Checklist: category, room, task, note, completed.

Share-tool copies only the clean public URL. Defer hosted result links, account
saving, email delivery, calendar integration and direct app import.

### Privacy and analytics

Memory-only personal state; no automatic local/session storage, submission, form
analytics or session replay. No household data in URLs/fragments, titles, metadata,
structured data or error reports. No remote PDF service. Warn that refreshing or
closing can lose work; downloading/clipboard are deliberate user disclosures.

Suggested copy: "Your entries are processed in this browser and are not sent to
Equalize. Download or print your result before closing the page."
Do not claim the whole website sends no data: hosting/fonts/permitted existing
analytics requests still exist.

Potential future events ONLY after separate approval:
tool_started(tool_id), tool_result_generated(tool_id),
tool_print_requested(tool_id), tool_export_requested(tool_id,format),
tool_app_clicked(tool_id,store).
Enums only; no names, amounts, selected tasks, dates, household size or raw errors.
Printing can only be counted as requested, not completed. Extend the existing
adapter and preserve opt-out/GPC/DNT/scrubbing, including its placement allowlist.
Update the analytics explanation before any approved activation.
W06-P02 implements no analytics.

### SEO/educational structure

Unique title/H1/description/canonical; static method/assumptions/example/FAQ content;
crawlable proposed /tools/ hub; relevant complementary links; generated sitemap
after release approval; no indexable personalised results.

Visible breadcrumbs may use matching BreadcrumbList. WebApplication may describe
the tools semantically, with no promised rich result. Do not reuse mobile app
ratings or invent reviews. FAQs are useful content, not a dependency on FAQ rich
results. Structured data must match public content and comply with CSP; do not
weaken script policy for convenience.

## C. Tool specifications

All six inherit the shared UX, accessibility, privacy, print/export, validation
and free/ungated rules. Per-tool refinements follow.

### C1. Rent split calculator — Claude

1. Audience/problem: shared households agreeing a rent allocation.
2. Journey: amount/currency → members → method → required method details →
   calculate → inspect contributions/assumptions → print/export/copy.
3. Inputs: two generic members; positive rent; monthly period default, weekly or
   custom label without conversion; equal default. Income: nonnegative per person,
   shared income period/basis, positive total. Room: size or custom weights,
   positive with at most two decimals, one common unit (m²/ft²); every person in
   exactly one occupied room, shared bedrooms supported. Common-space percentage
   integer 0–100, editable default 50%, explicitly a starting assumption.
   Hidden methods' inputs are not required.
4. Logic: equal unit weights; income weights; room allocation first rounds common
   pool half-up to minor unit, private=T-common, common shared equally per person,
   private shared by room weight, each room shared equally by occupants. Reconcile
   each level with shared remainder algorithm. Room value is an entered agreement.
5. Outputs: contributions, exact total, period/method, proportions/room assumptions,
   separate common/private contributions and rounding explanation.
6. UX: member/room cards on mobile, comparison table desktop; shared-bedroom help.
7. Print/CSV/copy: contributions/method/period/assumptions; raw incomes omitted by
   default; clean URL only when sharing tool.
8. Accessibility: method radios and room/member contextual labels; textual tables.
9. Privacy: no address, landlord, bank or account details.
10. SEO: title "Rent Split Calculator: Equal, Income & Room Size | Equalize";
    URL /tools/rent-split-calculator/; primary "rent split calculator"; themes
    income-based rent, room size, roommates, shared bedrooms. Description:
    "Calculate rent contributions equally, by income or by room size, with a clear
    breakdown and free printable results."
11. Education: worked example for each method/common-space assumptions.
    FAQs: no universally fairest method; shared rooms supported; zero income can
    receive zero contribution; a result does not change tenancy obligations.
12. Links: income tool for bills; settlement for already-paid costs; /tools/,
    /#features, /privacy.html.
13. CTA after result: explore ongoing shared-expense tracking in Equalize; no
    rent-import claim.
14. Errors: zero rent/all-zero incomes/nonpositive room weights/empty or unresolved
    rooms fail. Switching method retains inputs but invalidates prior result.
15. Acceptance: all three methods independent, shared rooms supported, exact total,
    assumptions retained in exports, no valid result from invalid inputs.
16. Tests: R1–R7 in D.

### C2. Income-based bill splitter — Claude

1. Audience/problem: compare equal and proportional bill contributions.
2. Journey: members → income entry mode → income and bills → comparison → export.
3. Inputs: two members; individual incomes default. Combined mode takes total H
   and first n−1 incomes, derives last; combined total alone is insufficient.
   Monthly shared income period; take-home default/gross option, one basis.
   Nonnegative incomes and positive sum; residual cannot be negative.
   One blank bill row; positive included bills and optional labels; monthly bill
   period default, one common period label, no automatic mixed-period conversion.
   All members participate in every bill.
4. Logic: allocate each bill equally and by income, then sum. Difference =
   proportional−equal; positive means more than equal. Income and bill period
   labels need not match for ratios; no affordability ratios in Batch 1.
5. Outputs: total bills, proportions, both contributions/difference, per-bill
   breakdown and rounding explanation.
6. UX: comparison cards mobile/table desktop; exact text amounts, not chart-only.
7. Print/CSV/copy: both methods/differences; raw income omitted by default.
8. Accessibility: derived income clearly read-only; words explain signed changes.
9. Privacy: no employer, payslip, bank or tax data.
10. SEO: title "Income-Based Bill Splitting Calculator | Equalize";
    approved URL /tools/split-bills-by-income/; primary
    "income-based bill splitting calculator"; themes proportional bills, couples,
    salary-based contributions. Description: "Compare equal and income-based
    contributions to shared bills using individual or combined household income."
11. Education: formula, consistent income basis, two-income example.
    FAQs: agree gross/take-home basis; use agreed representative variable income;
    zero income supported; combined total needs individual information.
12. Links: rent for room arrangements; settlement for paid costs; tools/features/privacy.
13. CTA: record spending/contributions in Equalize; no unverified automatic
    income-allocation claim.
14. Errors: incomplete/all-zero income, negative residual, invalid bills fail;
    no bills is empty state; no silently excluded members.
15. Acceptance: equivalent income modes give equivalent results; each bill
    reconciles under both methods; differences sum to zero; colour not required.
16. Tests: I1–I7.

### C3. Shared expense settlement calculator — Claude

1. Audience/problem: reconcile expenses paid by different people/subsets.
2. Journey: members → expenses/payers/participants → ledger → balances → transfers/export.
3. Inputs: two generic members; no expenses initially; positive amount, one payer
   per expense, optional label default "Expense 1"; all participants default with
   editable subset of at least one; payer may be outside subset. Equal participant
   shares and single currency. Joint payments use separate paid portions whose
   amounts sum to purchase; allocation rounds each row separately.
4. Logic: allocate each expense; balance=paid−allocated share. Positive receives,
   negative pays. Repeatedly match largest debtor with largest creditor and
   transfer min(debt,credit); ties use stable member creation order. Produces at
   most n−1 transfers for n nonzero members, without claiming minimum transfers.
   Net payment may be to someone other than a particular expense's original payer.
5. Outputs: total expenses, paid/share/balance, explicit "B pays A ..." instructions,
   expense allocations and "Already balanced" when appropriate.
6. UX: expandable mobile ledger cards; desktop table; clear textual transfers.
7. Print/export: balances/transfers, optional detailed print ledger, separate CSVs,
   copy settlement text; no payment execution.
8. Accessibility: participant legends; explicit owes/receives; predictable focus.
9. Privacy: no bank/contact/payment-link details.
10. SEO: title "Split Expenses Calculator: Settle Shared Costs | Equalize";
    approved URL /tools/shared-expense-splitter/; primary "split expenses calculator";
    themes who owes whom, roommate settlement, selected participants. Description:
    "Add shared expenses and payers to calculate balances and clear instructions
    for settling up."
11. Education/FAQs: payer need not participate; netting explains different recipient;
    no payments sent; refunds/repayments unsupported—enter outstanding expenses only.
12. Links: rent/income tools for future allocation; app expenses/balances.
13. CTA: ongoing household expense tracking, no ledger-save/import promise.
14. Errors: negative/refund amounts, missing payer or participants fail; resolve
    member references before deletion; single participant allowed; no dropped rows.
15. Acceptance: expenses reconcile, paid=allocated, balances sum zero, applying
    transfers clears balances, positive transfers only, deterministic output.
16. Tests: S1–S8.

### C4. Chore chart generator — Codex

1. Audience/problem: adults, couples, families and roommates assigning responsibility;
   primary focus ownership, not a duplicate room-led cleaning setup.
2. Journey: members → tasks/days/eligibility → fixed/rotating → generate → review/export.
3. Inputs: two generic members (one supported); current week start supplied by UI,
   Monday UK/Sunday US with explicit setting; 1/2/4 weeks, default 4. Starters:
   dishes daily/10 minutes, vacuum Saturday/20, rubbish Tuesday/10. Tasks require
   weekdays; optional duration; eligibility defaults all; rotating default with
   fixed global option and named fixed overrides. At least one task/member;
   every task has an eligible member. Show any start-date adjustment.
4. Logic: stable zero-based task index j, week offset w, ordered eligible members E:
   rotating E[(j+w)%length], automatic fixed uses w=0, named fixed overrides.
   Every occurrence of one task in a week has that week's owner. Display reordering
   does not alter indices. Counts/minutes are not fairness scores. Roster/start
   changes require regeneration; no cross-session rotation history.
5. Outputs: dated weekly chart, task/assignee/category/room/time, print checkboxes,
   per-member occurrence/known-time totals, fixed-versus-rotating labels.
6. UX: mobile week selector/cards/member filter; desktop table; accessible list.
7. Print/CSV: weekly sections; one row per occurrence; optional generic person labels.
8. Accessibility: text beyond colours; keyboard assignment/eligibility; no drag requirement.
9. Privacy: no ages, birthdays, relationship labels; users choose eligibility;
   family-task suitability reviewed by users, no automatic hazardous assignment.
10. SEO: title "Chore Chart for Adults: Free Generator | Equalize";
    URL /tools/chore-chart-generator/; primary "chore chart for adults"; themes
    roommate/couple/family/rotating printable charts. Description: "Create a
    personalised chore chart with household members, fixed assignments and weekly rotation."
11. Education/FAQs: task ownership/planning work; rotation need not mean equal effort;
    fixed owners and exclusions supported; one-person use supported.
12. Links: checklist "Choose what needs doing"; cleaning "Plan cleaning dates";
    existing chore feature description.
13. CTA: assign and track completion with Equalize; no unverified rotation/import claim.
14. Errors: empty eligibility/invalid fixed owner/orphan references fail; same task
    in different rooms valid; missing durations produce partial estimates.
15. Acceptance: exactly one eligible owner per occurrence; fixed stays fixed;
    deterministic rotation/correct dates; filters do not modify assignment.
16. Tests: H1–H8.

### C5. Cleaning schedule generator — Codex

1. Audience/problem: organise room cleaning by daily/weekly/monthly recurrence.
   Named ownership belongs to chore chart.
2. Journey: month → rooms/suggestions → recurrence → preferred days → generate/review/export.
3. Inputs: current month, selectable years 2000–2100; kitchen/bathroom/living initially,
   editable room instances; preferred weekdays all initially; optional daily time
   guide default30, editable/disabled. Daily, weekly automatic/explicit weekdays,
   monthly target1–31 default1. Explicit weekly days must be preferred. Optional
   duration1–480; optional pet suggestions off. At least one room/task/preferred day.
   Suggested defaults (frequency/time are editable, not hygiene requirements):
   kitchen worktops daily5, hob weekly15, cupboard fronts monthly20;
   bathroom basin daily3, clean bathroom weekly20, cabinet monthly15;
   living tidy daily5, vacuum weekly20, dust shelves monthly15.
4. Logic: daily each date; explicit weekly chosen weekdays; automatic weekly cycles
   stable task order across preferred Monday–Sunday. Monthly clamp to month end,
   then next preferred day in month or closest preceding if none later.
   No out-of-month output; deduplicate task/date; sum known minutes. Time guide
   only warns, never drops/moves tasks. Daily ignores preferred days with explanation.
   Not a capacity optimiser.
5. Outputs: dated agenda/calendar, frequency labels, rooms, known daily/monthly
   time, overload warnings and monthly adjustment summary.
6. UX: mobile agenda; desktop calendar plus equivalent list; filters don't alter data.
7. Print/export: weekly agenda, optional calendar print, ISO occurrence CSV.
8. Accessibility: list equivalent; month-name dates avoid numeric ambiguity.
9. Privacy: no address, medical conditions or reasons for workload choices.
10. SEO: title "Household Cleaning Schedule Generator | Equalize";
    URL /tools/cleaning-schedule-generator/; primary "household cleaning schedule";
    themes daily/weekly/monthly, room-based and printable cleaning routine.
    Description: "Build a printable cleaning schedule by room, with editable daily,
    weekly and monthly tasks."
11. Education/FAQs: frequencies editable, not mandatory; day31 clamps then adjusts;
    over-guide days can be edited; chore chart handles people.
12. Links: checklist for broader responsibilities; chore chart for ownership.
13. CTA: turn plan into shared responsibilities with Equalize; no automatic sync.
14. Errors/edges: leap years, boundaries, repeated room types, empty weekday sets;
    resolve room tasks before deletion; unknown durations remain partial.
15. Acceptance: correct deterministic recurrence/adjustments; daily stays daily;
    overload never removes work; all occurrences inside month.
16. Tests: L1–L8.

### C6. Household chores checklist builder — Codex

1. Audience/problem: inventory cleaning, food, laundry, administration and other
   household work, without requiring a date or person.
2. Journey: starter → browse/search → select/edit/custom tasks → grouping →
   build → tick or print/export.
3. Inputs: no names/dates required; essentials starter; category grouping default,
   room option; editable task/category/room/note; custom groups/rooms; selected
   count1–200. Reapplying preset unions stable IDs.
   Essentials: dishes, worktops, clean bathroom, bedding, vacuum, wash laundry,
   dry laundry, put laundry away, meal plan, shopping list, rubbish, review bills.
4. Logic: validate selected/custom records and group. Preserve edits/ticks when
   sorting/filtering; catalogue deduplication by identity; flag normalised custom
   duplicate titles within same room, allow different rooms. No duplicate on
   regroup. Temporary completion; Reset ticks only clears ticks; Start over
   confirms a full reset.
5. Outputs: personalised grouped list/notes, total/completed counts, selected versus
   catalogue distinction; no automatic dates/assignments.
6. UX: mobile categories/counts/search; desktop catalogue/preview; hidden filtered
   selections stay selected.
7. Print/export: empty boxes default; option current ticks; CSV current completion;
   optional blank handwritten lines.
8. Accessibility: native checkboxes/labels/count announcements; category selection
   and completion controls remain distinct.
9. Privacy: notes may be sensitive; local only, no metadata/analytics.
10. SEO: title "Household Chores Checklist Builder | Equalize";
    URL /tools/household-chores-checklist/; primary "household chores checklist";
    themes editable/printable/complete task lists and household administration.
    Description: "Build a personalised household chores checklist from editable
    tasks, room groupings and your own additions."
11. Education/FAQs: recurring/occasional/planning work without obligatory exhaustive
    list; broader than cleaning; custom tasks supported; use other tools to
    schedule/assign; save work by print/export before leaving.
12. Links: cleaning "Schedule cleaning tasks"; chore "Assign responsibilities";
    app features, not the Insights policy as an article hub.
13. CTA: share responsibilities with Equalize after result.
14. Errors: zero selections, duplicates, renamed rooms, long labels; filter doesn't
    deselect; confirm category deletion if selected tasks affected.
15. Acceptance: editable catalogue/custom tasks, stable count/ticks through grouping,
    no duplicate presets, selected-state export, no calendar/person requirement.
16. Tests: K1–K8.

### Shared catalogue — the approved 49 suggestions

| Category | Suggestions |
| --- | --- |
| Kitchen (6) | Wash dishes; wipe worktops; clean hob; clean sink; clear expired food; wipe cupboard fronts |
| Bathroom (6) | Wipe basin; clean toilet; clean shower/bath; clean mirror; clean bathroom floor; clean bathroom cabinet |
| Bedrooms (5) | Change bedding; make bed; tidy bedroom; dust bedroom surfaces; organise clothes |
| Living/shared spaces (5) | Tidy living area; vacuum floors; mop hard floors; dust shelves; tidy shared storage |
| Laundry (5) | Sort laundry; wash laundry; dry laundry; fold laundry; put laundry away |
| Food & shopping (5) | Plan meals; check food supplies; write shopping list; buy groceries; put groceries away |
| Household administration (6) | Review household bills; track shared expenses; organise household paperwork; plan appointments; arrange repairs; review household supplies |
| Waste/outdoor (4) | Take rubbish out; sort recycling; put collection bins out; sweep entrance/outdoor area |
| Pets (3) | Clean pet bowls; clean pet resting area; organise pet supplies |
| Household coordination (4) | Plan the coming week; review shared responsibilities; coordinate visitors; organise household events |

Focused cleaning templates may add separate suggestions such as "Clean bathroom".
Do not silently combine selected narrower tasks into a broad bundled task.

## D. Acceptance matrix

These are expected results, not statements that all website tools are implemented.
Financial fixtures use GBP and creation order A/B/C unless noted.

### Shared

| ID | Fixture | Expected |
| --- | --- | --- |
| F1 | £10/3 equally | £3.34/£3.33/£3.33, exact total |
| F2 | JPY1000/3 | 334/333/333 |
| F3 | KWD1.000/3 | .334/.333/.333 |
| F4 | GBP 1,234.50; 1.234,50; 1e3; 12.345 | Only first accepted, as123450 minor units |
| F5 | Edit relevant input after calculation | Stale result, export blocked until regenerate |
| F6 | Rename/reorder members | Stable identities and ties unchanged |
| F7 | HTML-like labels/formula-like CSV text | Literal display, no execution; safe export |
| F8 | Inspect requests/storage during generation/export | No household payload persisted/transmitted; existing opt-out pref allowed |
| F9 | GPC/DNT/opt-out | No tool events; tools work (new events disabled until approved) |
| F10 | Keyboard/screen reader/mobile/400% | Operable and understandable |
| F11 | Long A4/Letter print | No clipped values, sensible breaks/headings, no CTA/nav |
| F12 | Clipboard/download failure | Clear fallback, inputs/result retained |
| F13 | No JavaScript | Education/links available; generation requirement explained |
| F14 | Released-page source/crawl | Unique metadata, valid links, no personal metadata |
| F15 | Exceeded limit | Error, no silent truncation/overflow/partial financial result |

### Rent

| ID | Fixture | Expected |
| --- | --- | --- |
| R1 | £1200, two equal | £600 each |
| R2 | £1200, incomes2000/1000 | £800/£400 |
| R3 | £1200, incomes0/3000 | £0/£1200 |
| R4 | £1200, rooms10/20, one each, common50% | Common300 each; private200/400; totals500/700 |
| R5 | £1200, A room12, B/C room18, common50% | A440/B380/C380 |
| R6 | £1200, weights1:2, common0 then100% | 400/800 then600/600 |
| R7 | Zero rent/all-zero income/zero size/unassigned member | Validation failure |

### Income-based bills

| ID | Fixture | Expected |
| --- | --- | --- |
| I1 | Incomes3000/2000, bill1000 | Equal500/500; proportional600/400; deltas+100/−100 |
| I2 | Combined5000, A3000, B derived | B2000, same asI1 |
| I3 | Combined5000, A5001 | Reject negative residual |
| I4 | Incomes0/2000, bill300 | Equal150/150; proportional0/300 |
| I5 | Three equal incomes, two£0.01 bills | Each penny to A; totals.02/0/0, explain per-line rounding |
| I6 | Incomes2000/1000 monthly vs24000/12000 annually, bill900 | Both600/300 |
| I7 | Combined-only/all-zero/missing income/no bills | No completed result, targeted error/empty state |

### Settlement

| ID | Fixture | Expected |
| --- | --- | --- |
| S1 | A pays90 forABC; C pays30 forAB | Shares45/45/30; balances+45/−45/0; B→A45 |
| S2 | A pays30 forBC | +30/−15/−15; B→A15 then C→A15 |
| S3 | A pays10 forABC | Shares3.34/3.33/3.33; B/C each→A3.33 |
| S4 | A pays20 forAB; B pays20 forAB | Balanced; no transfers |
| S5 | A pays10 forA | Paid/share10; no transfers |
| S6 | Empty participants/missing payer/negative expense | Block, retain row |
| S7 | Remove referenced member | Resolve references, no silent reassignment |
| S8 | Apply valid generated transfers | Every balance exactly zero; positive/deterministic transfers |

### Chore chart

Start Monday4 January2027 unless stated.

| ID | Fixture | Expected |
| --- | --- | --- |
| H1 | ABC; T1 index0 Monday/T2 index1 Tuesday; two rotating weeks | Week1 A/B; week2 B/C |
| H2 | H1 withT1 fixedC | T1 C both; T2 B thenC |
| H3 | T1 index0 eligibleA/C; inspect three weeks | A/C/A (first three of four-week chart) |
| H4 | Daily task,A/B,two weeks | SevenA then sevenB |
| H5 | One member,three tasks,four weeks | All assigned to sole member |
| H6 | No eligible members/ineligible fixed owner | Block, identify task |
| H7 | Sort display after generation | Assignments/dates unchanged |
| H8 | Daily10min,one week | Seven occurrences,70min for assignee |

### Cleaning

| ID | Fixture | Expected |
| --- | --- | --- |
| L1 | Jan2027,daily+Monday+monthly31,all days | 31 daily; Mondays4/11/18/25; monthly31 |
| L2 | Feb2027,monthly31 | February28 |
| L3 | Feb2028,monthly31 | February29 |
| L4 | Jan2027,monthly31,weekdays only | FridayJanuary29 |
| L5 | Jan2027,preferredMon/Thu,three automatic weekly tasks | Mon/Thu/Mon; four occurrences each |
| L6 | PreferredMonday,daily task | Every date; setting explanation |
| L7 | Two20min tasks,date guide30 | Both retained,total40,10-over warning |
| L8 | No weekdays/missing title/invalid duration | Error,no completed schedule |

### Checklist

| ID | Fixture | Expected |
| --- | --- | --- |
| K1 | Apply12 essential preset twice | Exactly12 items |
| K2 | Two catalogue+one custom | Three items |
| K3 | Clean mirror twice,same room | Duplicate warning,no accidental duplicate |
| K4 | Clean mirror,two distinct bathrooms | Two distinct items |
| K5 | Search hides selected task | Selection/count unchanged |
| K6 | Tick one ofthree,regroup | Three items,one completed |
| K7 | PrintK6 default/current ticks | Three empty vs one checked/two empty |
| K8 | Empty selection/reset ticks | Empty cannot build; reset retains tasks |

Additional requirements: independent unit fixtures; invariants for exact money and
settlement, date/assignment correctness; edit/error/regenerate/export journeys;
approved header/build tests; manual print/mobile/keyboard/screen-reader checks;
cross-review written rules rather than duplicating implementation as test oracle.

## E. Parallel development/dependencies

Original full-tool foundation gate: approved architecture/routes/template/tokens,
accessible controls/member identity, money allocation, task/date contracts, result
validity/print/export interfaces, privacy allowlists and test/integration commands.

W06-P02 amendment to sequencing: household pure logic can be built in an isolated
worktree now, ahead of the framework; full UI integration still waits for approval.

Exclusive ownership:
- Framework maintainer (recommend Claude): build/dependencies/lockfile/global routes,
  templates/tokens/navigation/SEO, shared controls/export/analytics adapter.
- Claude: financial modules and three tools/tests.
- Codex: household catalogue/date/recurrence/assignment and three household tools/tests.
- Designated integrator: cross-tool/release checks.
Review is shared, but shared-file edits have one owner. Interface changes use a
reviewed foundation change; no copied parallel implementations.

For eventual full-tool development, branch separate worktrees from the same
approved framework SHA, not automatically the older reference above. Leave
remediation worktree untouched; independent dependencies/preview ports; small
commits/PRs; no force-pushing shared branches or unrelated formatting sweeps.

Integration order: remediation/migration → contracts/framework → money/task
utilities → checklist/rent → cleaning/income → chores/settlement → complete
privacy/accessibility/print/regressions → founder release approval.

Claude cross-reviews dates, recurrence, assignment, lost/duplicate tasks, distinct
intent and household print/mobile. Codex cross-reviews financial parsing/rounding,
subsets, signs/transfers and neutral wording. Both review privacy/accessibility/
exports. Preserve baseline/campaign/launch regressions after source-path migration;
do not bypass existing pricing/release gates.

## F. Decisions, risks and exclusions

Approved product defaults: editable50% room common pool; combined income with n−1
known members; settlement equal subsets/one payer per row/no refunds or previous
settlements; deterministic weekly rotation with no fairness score; editable
cleaning suggestions/soft guide; listed currencies/single currency; memory-only;
browser Print/Save as PDF and CSV; free/ungated.

Still requires separate approval/verification:
- Eleventy architecture/module paths, framework ownership and production integration.
- New analytics privacy/configuration and any activation.
- Specific app claims, import/sync promises (omit unless verified).
- Content/print/accessibility/release verification.
- Production baseline, routes and CSP remain separate integration gates.

Deferred: cross-tool state transfer, persistent saving/JSON import, hosted results,
FX, custom unequal settlement shares, refunds/repayments, workload optimisation,
calendar sync, app import and separate UK/US page variants.

Risk controls: explicit assumptions, distinct what/when/who intent, limited
complexity, stable contracts, exact financial reconciliation, no personal data in
analytics, deliberate local exports and no unverified app promises.

## G. Suggested implementation sequence

1. Approve scope/architecture and founder amendments.
2. Shared shell/controls/money (Claude), task schema/catalogue/dates (Codex).
   W06-P02 now implements only the isolated Codex core.
3. Rent + checklist.
4. Income bills + cleaning schedule.
5. Settlement + chore chart/rotation.
6. Cross-review and combined regression/privacy/print/accessibility checks.
7. Joint content/technical release verification and founder release approval.

No push, merge, deployment or website integration is authorised by W06-P02.

## Reference sources checked for W06-P01

- https://www.11ty.dev/docs/ — static framework direction.
- https://www.w3.org/TR/WCAG22/ — accessibility target.
- https://developers.google.com/search/docs/appearance/structured-data/breadcrumb
- https://schema.org/WebApplication
- https://developers.google.com/search/docs/appearance/structured-data/software-app
- https://developers.google.com/search/updates — FAQ rich results are not a dependency.
- https://git-scm.com/docs/git-worktree — isolated working directories.
