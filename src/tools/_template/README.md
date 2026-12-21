# Tool template

A copy-me folder for a new tool page. It is never built or copied (`eleventy.config.cjs` ignores `src/tools/_template/**`, and the passthrough skips folders starting with `_`).

The working reference is the fixture tool at `src/dev/tools/fixture-split/`. Run `EQUALIZE_DEV=1 npm run dev` and open `/dev/` for the gallery of every component and state.

## Adding a tool

1. Copy this folder to `src/tools/<slug>/`. The slug is the URL: keep it short, lowercase and hyphenated.
2. Fill in every front matter field in `index.njk`. The build checks them against `src/_data/contentSchema.js` and names any field it rejects. Leave `release.status: draft` until the page is ready for review.
3. Build the form from the macros in `src/_includes/components/form.njk`. Give each field the id `f-` + its core input path, with `[i]` written as `-i-` (for example `members[0].name` → `f-members-0-name`), so core errors land on the right field.
4. In `tool.js`, call the core through `runCore` (never do the maths in the page), map the result to a model, and render it with `h()` and text only.
5. Write `messages.js` only for codes where the shared bank (`src/js/adapters/core-messages.js`) is not clear enough for this tool.
6. Write `print-model.js` from the primitives in `src/js/ui/print.js` (only if `print` is a capability).
7. Write the method, worked example and FAQs. A released tool needs all three, plus a guide.
8. Run `npm test`. The shared tests check metadata, regions, links, privacy budgets and accessibility structure.

## Files

| File | Purpose |
| --- | --- |
| `index.njk` | Front matter (registration) and the page blocks: workspace, result, breakdown, method, example, FAQs |
| `tool.js` | Read the form → client checks → core → issues or a model → render, CSV, copy, print |
| `messages.js` | Tool-specific copy for core and client codes |
| `print-model.js` | The model → print primitives |
| `tool-print.css` | Optional. Only for a print layout the shared primitives cannot express |

## Rules that the tests enforce

- No `innerHTML` with user text, no inline scripts, and no network requests beyond the page's own files.
- Every export (print, CSV, copy) works only in the result state, and is disabled when the result is stale.
- The CSV filename is lowercase words and hyphens, ending in `.csv`. Columns are typed; text is guarded against spreadsheet formulas.
- The page stays within its script budget (`tests/framework/privacy-budgets.test.cjs`).
