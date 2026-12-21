# W05 — Tool playbook for parallel teams

21 December 2026. Written from Wave 1: Claude's rent split calculator (the
reference money tool) and Codex's household chores checklist (the reference
household tool). Read this before building any of the remaining ten tools.
It does not authorise building them.

It sits on top of, and does not replace:

- `docs/w05-parallel-development-contract.md`: ownership, change requests,
  merging, and the definition of done (§8);
- `docs/w05-phase1-framework-plan.md`: the framework itself;
- the tool's approved spec (`docs/w06-p01-*`, `docs/w06-p04-*`).

## 1. What a tool is made of

Everything a tool team writes lives in its own paths. There are no shared
files, so parallel teams cannot conflict.

| Path | Purpose | Reference |
| --- | --- | --- |
| `src/tools/<slug>/index.njk` | Front matter (registration, SEO, print options) and the page: steps, result blocks, education. | rent, chores |
| `src/tools/<slug>/guide.njk` | The supporting guide, with an explicit `/guides/<id>/` permalink. Kept beside its tool so the tool team owns it. | both |
| `src/tools/<slug>/tool.js` | Entry module: reads the form, client checks, calls the core, maps the result to a display model, renders, wires the exports. | rent `tool.js` |
| `src/tools/<slug>/messages.js` | Copy for every error code the page can show (core codes and client codes). | rent `messages.js` |
| `src/tools/<slug>/text.js` | Pure display text (labels, phrases, explanations). No DOM. | rent `text.js` |
| `src/tools/<slug>/csv.js` | Typed CSV columns and rows from the display model. | rent `csv.js` |
| `src/tools/<slug>/print-model.js` | `buildPrint(model, choices)`, made from `p.*` primitives and optional `pb.*` blocks. | rent, chores |
| `src/tools/<slug>/tool-print.css` | Optional. Only what the shared print CSS cannot do. | chores |
| `tests/e2e/tools/<slug>.spec.cjs` | Integration fixtures and the definition-of-done checks. | rent, chores |
| `tests/e2e/tools/<slug>.scenarios.cjs` | Named inputs and expected outputs. Shared by the spec and the review-evidence script. | rent |

Ownership: `scripts/ownership.json` gives Codex only `tests/e2e/tools/<slug>.spec.cjs`.
Before Wave 2 its patterns should become `tests/e2e/tools/<slug>.*`, so a
scenarios file belongs to the tool team too (integration item I-6).

## 2. Front matter rules that bite

- Start at `release: { status: preview }`. Only the integrator's release
  commit, approved by the founder, sets `released`.
- `tool.related` and `guide.related` may list **only registered ids**. The
  validator fails the build otherwise. Leave `[]` with a comment naming the
  future ids, as rent does. Never add placeholders.
- SEO title, H1, description and URL are the approved copy, verbatim. The
  validator requires descriptions of 110–165 characters. If approved copy is
  shorter, propose an extension in your checkpoint for founder approval
  (precedent: CR-2, the chores description, approved 21 December 2026).
- `tool.kind` drives wording elsewhere. For example, the guide card says "Try it with your
  numbers" only for `calculator`.
- Page-specific copy for shared sections (the app section, an inline card's
  wording) currently lives in a page-local data file
  (`<slug>.11tydata.cjs`, never copied to the site). Front-matter options
  for both are requested as CR-6 (framework). Use them once they land, and
  don't copy the chores data file into a new tool.
- Print options (`print.options`) are front matter. They appear as
  checkboxes and reach `buildPrint` as `choices`.

## 3. Calculation: the core decides, the page displays

- Call the core's public API through `runCore(fn, [input], { version })`.
  Never recompute an amount, share or grouping in the page.
- `toModel(input, value)` joins the core's output to display names **by
  stable id** (`createIdentity`), never by position or label.
- Add a **reconciliation guard** in `toModel` for money tools: if the shares
  do not add up to the total, throw. That is a check, not a calculation.
- Explanations may *infer* from core output (rent's `leftoverText` finds who
  received a leftover penny by comparing amounts). They must not re-derive
  amounts.
- Percentages are display only (`adapters/shares.js`, opt-in): BigInt,
  rounded half up, never fed back into amounts.

## 4. Validation and messages

- **Client checks** cover what only the page knows: blank fields, parsing
  (always with the core's `parseMoney`), duplicate names, cross-row rules
  the form makes possible. The core checks the rest. Client checks run first,
  and the core's checks are the final authority.
- Put every message **on the field where the fix is**. A household-wide rule
  ("someone needs an income above zero") goes on the first relevant field,
  not on a list. Otherwise the summary link lands on a field with no message.
- **R3: name who or what is affected.** Use `issuesFrom(result, messages,
  { mapPath, subjectFor })`:
  - `mapPath` moves a core path to the field the person edits (rent:
    `rooms[0].occupantIds` → the bedroom's name field);
  - `subjectFor(path)` returns the person's or room's name, which
    `messages.js` uses ("Enter Alex's income.").
- `messages.js` covers every core code the tool can trigger, plus client
  codes. The shared bank is the fallback, not the plan.

## 5. Form patterns

- **R1, editable default names:** `createRows(..., { defaults: { field,
  pattern: 'Person {n}' } })`. A new row takes the first unused name, and a
  default is selected on focus, in Safari too. `isDefault(input)` lets
  `hasWork` ignore untouched defaults, so Start over asks nothing.
- **Fields that depend on the method:** wrap them in
  `<div class="field-slot" data-method-only="…" hidden>`. Hidden fields are
  not read, not validated and not focusable. Renumber the visible step
  numbers when the method changes (rent `applyMethod`).
- **R2, alignment:** fields in `.fgrid` or `.row-card__fields` line up
  automatically (CSS subgrid). Labels share a row, then hints, then errors,
  then controls. Do not add `gap` or `margin` rules to these containers in
  tool CSS. A later `gap` silently breaks the alignment (it happened in
  Wave 1).
- Units beside an input: the `unitField` macro (`m²`, `%`, and so on), with the
  unit announced through `aria-describedby`.
- Removing something others depend on (a bedroom with occupants) asks first,
  through the shared confirm dialog, naming who is affected.
- Every input that changes the result carries `data-affects-result`. The
  macros add it by default.

## 6. Exports and print

- CSV: typed columns (`decimal`, `enum`, `text`). Never export inputs the
  spec treats as private (rent never exports incomes). Formula guarding, BOM
  and CRLF are handled by the framework.
- Print: build from `p.mast`, `p.summary`, `p.section`, `p.person`,
  `p.table`, `p.endnote`. Import `pb` (`ui/print-blocks.js`) only for its
  extra blocks: the share bar, the two-box row, bullets, write-in lines and
  signatures. Use `section(..., { breakBefore })` to start a long
  breakdown on a new page.
- The W04 approved PNGs in `prototypes/w04-print-v2/png/` are the visual
  reference. Compare the print view with them.

## 7. Budgets: the shared framework takes most of the JS

The JS budget excluding cores is 40 KB gzip. A tool's page pays for every
module it imports:

| | Gzip bytes |
| --- | --- |
| Framework modules a money tool needs | ~27,700 |
| Rent tool's own modules (largest tool so far) | ~12,900 (about 1,900 of it comments) |
| Rent total / budget | 40,604 / 40,960 |

So keep tool code under about 12 KB. The Wave 1 review fixes alone took rent 140 B over; the rehearsal test caught it, and shorter file headers paid it back. Import the opt-in modules
(`print-blocks.js`, `shares.js`) only when used. The rehearsal test measures
preview pages now, so a team learns early. A build-time minify step would
restore about a third of the budget (decision D-2 in the Wave 1 checkpoint).

## 8. Testing

- **Scenarios first.** Put each fixture from the spec's acceptance matrix in
  `<slug>.scenarios.cjs` as data: the inputs and the amounts expected.
  `fill(page, scenario)` drives the real form. The spec loops over them, and
  the evidence script reuses them.
- The definition of done (contract §8) as rent covers it:
  - fixtures through the page;
  - named errors;
  - F4 strict parsing;
  - F5 stale state and disabled exports;
  - F6 identity through renames;
  - F7 hostile text and CSV guarding;
  - F8 the privacy recorder (requests and storage);
  - F13 no JavaScript;
  - F15 limits;
  - axe in empty, error and result states at 320 and 1280 px;
  - reflow;
  - keyboard;
  - print page ceilings in A4 and Letter, colour and ink;
  - print options.
- **Cross-engine traps found in Wave 1:**
  - Safari clears a selection made on focus when the click ends; the framework handles
    this now.
  - `innerText` whitespace around screen-reader-only text differs in WebKit, so
    normalise it.
  - Firefox requests the favicon during a test, so allow static images in privacy
    recorders.
  - The confirm dialog is in-page (`#confirm-dialog [data-confirm=yes|no]`),
    not a browser dialog.
- **Playwright PDFs:** after `page.emulateMedia({ media: 'print' })`, reset
  with `media: null`, not `'screen'`. With `'screen'`, later PDFs are
  rendered in screen CSS (7 pages instead of 1).
- **Two worktrees on one machine:** set `EQUALIZE_E2E_PORT` (default 4174;
  the dev server uses the next port) so suites do not fight over ports.
- **Worker load:** long axe journeys in Firefox can pass alone and time
  out at 10 workers. Record runs with `--workers=4` (both agents' protocol),
  and keep any single test well inside 60 s.

## 9. Before asking for review

1. `npm test` and `npm run test:e2e` green.
2. `node scripts/check-ownership.cjs <base> HEAD --owner <claude|codex>` clean.
3. **Release rehearsal** (automatic in `npm test`: `tests/framework/rehearsal.test.cjs`).
   Every preview tool and guide must build as released, appear on its hub and in the
   sitemap, and fit the budgets. To look at it yourself:
   `EQUALIZE_DEV=1 EQUALIZE_PREVIEW=1 EQUALIZE_REHEARSE=1` (local only; ignored on Vercel).
4. **Evidence for the founder:** `node scripts/review-evidence.cjs <slug>`.
   It needs an `EVIDENCE` export in the scenarios file. It writes screenshots at 1280 and
   375 px, all PDFs (A4/Letter × colour/ink) and print-view PNGs to
   `.local/review/<slug>/` (git-ignored), with an index and page counts.
5. A checkpoint record in `docs/`, with change requests numbered **after
   the highest CR in either agent's records**. Wave 1 produced a clash:
   both agents used CR-2.

## 10. Lessons from Wave 1

- A preview page is invisible to production tests, so budgets and discovery need
  the rehearsal build. Before Wave 1 no preview page was budget-checked,
  and every tool folder's JS was copied to production whatever its status.
  Both are fixed now.
- Hidden tracks: review alignment with an error showing, not only the
  happy path. The first R2 attempt looked right until a message appeared.
- Shared copy can mislead in another tool's context ("Try it with your
  numbers" on a checklist). Grep shared components for wording that assumes
  a tool kind.
- Measure, then trim: moving rarely used helpers into opt-in modules cut
  2.5 KB from every other page. Trimming comments is a last resort, because
  these files are also the documentation.
