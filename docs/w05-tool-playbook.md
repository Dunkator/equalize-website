# W05 — Tool playbook for parallel teams

21 December 2026. Written from Wave 1: Claude's rent split calculator (the
reference money tool) and Codex's household chores checklist (the reference
household tool). Both are founder-approved. **Finalised at the Wave 2
readiness checkpoint** (`docs/w05-wave2-readiness.md`), after the combined
integration, D-2 minification, CR-5, CR-6 and the currency-select fix. Read
this before building any of the remaining ten tools. It does not authorise
building them.

Team assignments, ports and the dispatch steps are in
`docs/w07-financial-team-briefs.md` (five money teams, Claude side) and
`docs/w06-household-agent-briefs.md` (five household teams, Codex side).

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
| `docs/w07-<slug>.md` (money teams) or `docs/w06-<slug>.md` (household teams) | The team's checkpoint record. | |

Ownership: every `tests/e2e/tools/<slug>.*` file belongs to the tool team.
Before each checkpoint, run the ownership check **with your slug**:

```
node scripts/check-ownership.cjs <base-tag> HEAD --owner <claude|codex> --tool <slug>
```

It fails if any changed file is outside your tool folder, your e2e files and
a docs record naming your slug. That includes shared files your owner could
otherwise edit.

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
- **App section (CR-6):** money tools and guides get the money copy, and every other
  category gets the approved household copy, automatically. Set
  `tool.appVariant` or `guide.appVariant` (`money`, `household` or `general`)
  only to override the default. The validator rejects anything else. Never add a
  `<slug>.11tydata.cjs` data file for copy. The chores data file predates CR-6
  and is not a pattern.
- **Inline tool card (CR-6):** tie the card to the example above it with
  `{{ inlineToolCard(toolsReleased | toolById("<id>"), { title: "…", text: "…", action: "…" }) }}`.
  Every key is optional and plain text. Never hand-write the card markup.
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

## 7. Budgets: measured minified, as served

The JS budget is 40 KB gzip excluding cores (70 KB including them). Since D-2
the build minifies every served module (esbuild `transform`, no bundling), and
budgets measure the minified files. **Keep your comments**: source files are
the next team's documentation and cost visitors nothing.

| Page (rehearsal build, gzip) | Excluding cores | Including cores |
| --- | --- | --- |
| Rent (largest tool so far; its own modules 9,596 B) | 25,640 / 40,960 | 41,083 / 71,680 |
| Household chores checklist | 18,281 / 40,960 | 27,798 / 71,680 |
| Representative Batch 2 money page (C-3 test) | 14,557 | 35,238 (line 59,392) |

So there is about 15 KB of headroom for a money tool's own code. Still import
the opt-in modules (`print-blocks.js`, `shares.js`) only when used. The
rehearsal test measures preview pages, so a team learns early.

**Batch 2 imports (CR-5):** money tools get the Batch 2 factory through
`js/adapters/batch2.js`, which loads only `core/batch2/calculations.mjs`.
Catalogue tools import only their own entry (`shopping.mjs`, `mental-load.mjs`
or `apartment.mjs`). No page imports `core/batch2/index.mjs`, the
compatibility aggregate that would load every catalogue.

**Debugging:** `EQUALIZE_NO_MINIFY=1` builds readable modules locally (ignored
on Vercel). Never record a test run or evidence with it, because the budgets
assume minified files.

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
- **Several worktrees on one machine:** set `EQUALIZE_E2E_PORT` to your
  assigned port (the dev server uses the next one) and
  `EQUALIZE_EVIDENCE_PORT` to your evidence port. Both must be free. Check
  before you start, and never stop a process you did not start.
- **Worker load:** long axe journeys in Firefox can pass alone and time
  out at 10 workers. With up to ten teams on one machine:
  - develop against your own spec only
    (`npx playwright test tests/e2e/tools/<slug>.spec.cjs` after
    `node scripts/build-e2e.cjs`);
  - run the full suite once, at your checkpoint, with `--workers=2`.

  The integrator runs combined suites at `--workers=4`. Keep any single test
  well inside 60 s.
- **Money grid:** amount, currency and period go in `<div class="fgrid
  fgrid--money">`. The currency column sizes itself to the longest label at
  every width (the reflow spec fails on any truncated select). Never override
  the grid columns in tool CSS.

## 9. Before asking for review

1. `npm test` and `npm run test:e2e` green.
2. `node scripts/check-ownership.cjs <base-tag> HEAD --owner <claude|codex> --tool <slug>` clean.
3. **Release rehearsal** (automatic in `npm test`: `tests/framework/rehearsal.test.cjs`).
   Every preview tool and guide must build as released, appear on its hub and in the
   sitemap, and fit the budgets. To look at it yourself:
   `EQUALIZE_DEV=1 EQUALIZE_PREVIEW=1 EQUALIZE_REHEARSE=1` (local only; ignored on Vercel).
4. **Evidence for the founder:** `node scripts/review-evidence.cjs <slug>`, with
   `EQUALIZE_EVIDENCE_PORT` set to your evidence port.
   It needs an `EVIDENCE` export in the scenarios file. It writes screenshots at 1280 and
   375 px, all PDFs (A4/Letter × colour/ink) and print-view PNGs to
   `.local/review/<slug>/` (git-ignored), with an index and page counts.
5. A checkpoint record (`docs/w07-<slug>.md` or `docs/w06-<slug>.md`). Change
   requests are numbered by the coordinator, **after the highest CR in
   either agent's records** (CR-7 is next at the readiness checkpoint). Wave 1
   produced a clash: both agents used CR-2. A team never edits a shared file to
   work around a missing feature. It records the request, keeps working and
   takes the fix from the next common update.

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

- Minify at build time, not by hand: D-2 recovered 37% of rent's JS budget
  without touching a source comment.
- A narrow entry beats a bigger budget: CR-5 kept catalogue data off money
  pages entirely.
- Measure UI in every engine at every width: the currency select was cut
  short at all ten widths checked, and a single screenshot width had hidden it.
