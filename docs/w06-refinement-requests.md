# Household refinement handover for Claude

**Founder decision, 21 December 2026.** Accepted for local integration.
All five D-9 contextual promotions are approved subject to final product
accuracy verification. This supersedes the hold at `a7fc868` and the
earlier review conditions in the frozen refinement record. No further
household development is requested. No push, release, deployment,
production merge, production change or analytics change is authorised.

## Local integration sequence

1. Confirm `w06/household-visual-refinement` still points to
   `feac2c22b0ac128b9cf4b7ed018482449f26575b`. The base is
   `f0bd32bfc582b99563aa2286a332fa662480caf1`, after the five original
   merges. Read `git show feac2c2:docs/w06-household-refinement.md`
   for the implementation, evidence and complete D-9 copy. Recheck
   `git diff --check f0bd32b feac2c2` and
   `node scripts/check-ownership.cjs f0bd32b feac2c2 --owner codex`.
2. Integrate that single checkpoint into local `w05/framework` using
   `git merge --no-ff feac2c22b0ac128b9cf4b7ed018482449f26575b` from
   a clean integration checkout. The target observed at handover is
   `61558ee`. Recheck any intervening changes and retain the related-tool
   links, CR-14 fixtures and shared calendar. Preserve branches, commits,
   worktrees and evidence. Do not replay the five tool merges or merge
   this coordination branch.
3. Track the three Claude-owned requests below separately. Assign final
   numbers to the two pending requests. The product check applies to
   adopting the copy. The accepted refinement can integrate independently.
4. Run `npm.cmd test` on a clean production build and the combined browser
   suite under the shared heavy-run lock. Confirm all ten preview routes
   remain outside production. Keep the 320 px, 200% text, spacing, keyboard,
   privacy, stale result, CSV, performance and print gates. Check Inter
   before measurement, both paper sizes, colour and ink-saving modes,
   backgrounds off, standard and long fixtures. Retain Linux CI, protected
   Preview, physical paper, Safari/iOS and assistive technology checks as
   future release gates. No publication from this handover.

## CR-pending-cleaning-schedule-generator-2 · screenshot readiness

In the 1280 x 900 initial tool view the phone is below the viewport.
The review script waits for network idle, which does not guarantee loading,
decoding or painting a lazy image. For desktop full-page evidence scroll
the visible `.appsec__phone img` into view, wait for complete and a positive
natural width, await decode and two animation frames, then restore scroll
and capture. Assert dimensions and fail on missing images. Skip hidden
mobile artwork. Include initial, guide and generated-result views. Preserve
native lazy loading in the product. Test with your CR-14 Inter fixture.

## CR-pending-cleaning-schedule-generator-3 · print URL fallback

The running @bottom-center already contains the canonical attribution.
The shared endnote repeats the URL by design for engines without margin
boxes. Please wrap the fallback URL and its line break in a dedicated span
in print-primitives.njk. In the shared print controller check for a parsed,
populated @bottom-center CSSMarginRule in the tool's own page stylesheet.
Only then hide that span in print. Default to visible on unsupported engines
or inaccessible CSSOM. Keep the browser-processing statement, page counts
and branded running footer. Verify text per sheet in Chromium PDF, test the
fallback with no margin boxes and inspect Safari and Firefox print dialogues.
No tool-specific overrides.

## CR-7 / D-9 · approved copy pending product accuracy check

Before adopting the copy, verify against the current app and record the
version and evidence for each claim. Check chore assignment and completion
visibility for cleaning and chore chart, both shared shopping and chore
assignment for first apartment, and whether shoppers can actually see
who is buying what for shopping. For mental load, verify that a user can
manually add a planning job as a chore, assign it and see completion.
Check the app-section bullets and existing subscription disclosure too.
If a claim fails, retain the current wording for that placement and flag
the specific discrepancy. Escalate only material changes to approved copy.

After verification, update the cleaning and chart keys in the shared
copy bank. Add first-apartment, shopping-list and mental-load before
switching those three tool references. Leave the generic chores-checklist
entry intact. Use the matching app-section variants recorded at `feac2c2`.
Preserve the free-tool reassurance, subscription disclosure, action,
store links, print exclusions and existing privacy behaviour. No gating,
automatic import, website synchronisation or fairness promises. Keep the
local copy preview separate from builds.

```json
{
  "cleaning-schedule": {
    "heading": "Make your cleaning routine easier to share.",
    "explanation": "Assign cleaning jobs in Equalize so everyone can see what’s done and what still needs doing."
  },
  "chore-chart": {
    "heading": "Everyone knows what’s theirs to do.",
    "explanation": "Give each chore an owner in Equalize and follow progress together as people tick jobs off."
  },
  "first-apartment": {
    "heading": "Moving in together? Start as you mean to go on.",
    "explanation": "Share a shopping list for the things you need and assign the jobs that turn a new place into a home."
  },
  "shopping-list": {
    "heading": "One shopping list for your household.",
    "explanation": "Use a shared list in Equalize so everyone can see who’s buying what as you shop."
  },
  "mental-load": {
    "heading": "Make the work behind the work more visible.",
    "explanation": "Add planning tasks as chores in Equalize, agree who owns each one and see what’s been done."
  }
}
```

## Follow-up after 61558ee

The Firefox no-script issue is resolved. The helper, Inter CSS and WOFF2
files match the committed Git blobs. Thanks for CR-14. The scoped run
passed 309 tests with 36 expected skips. The chart also passed its rerun
after tightening 320 px with doubled text. No shared edits on this branch.

The baseline includes nine black desktop phones. Check all five tool
forms, both cleaning and chore guides, and the apartment moving and solo
results. The original blank region contains roughly 71,300 pixels of
the frame background #18181B compared with around 5,000 when populated
(180 by 520 crop at x=900 and y=image height minus 870). Firefox reports
naturalWidth 0 before scrolling and 712 after, even at network idle.
The existing HTTP gallery also triggers a WebKit HTTPS subresource upgrade
on loopback. Use the ordinary plain HTTP e2e mode for local WebKit and
keep the production security policy. The household evidence rerun on
port 4512 completed and released the lock. All 13 desktop phone crops
passed, including the nine affected views. All three engines decoded the
five tools' images after scrolling.

## Preserved evidence

Keep the two original review PDFs in the main workspace's
`.local/output/pdf/`, the port 4610 gallery and 86-PDF pack in the
coordination checkout, and `.local/compare/` and test logs in the
refinement checkout. Write any new verification output separately.
All 23 refinement paths passed ownership from `f0bd32b`.
