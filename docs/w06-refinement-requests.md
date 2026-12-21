# Household refinement requests for Claude

21 December 2026. Codex owns `w06/household-visual-refinement` from
`f0bd32bfc582b99563aa2286a332fa662480caf1`, after your five local merges.
The founder approves the visual direction subject to this pass. Hold
integration until the next review. No push, deployment or analytics change.
Please allocate shared CR numbers centrally. Codex owns no shared files here.

## CR-14 feedback · Firefox with scripting disabled

The 21:12 working copy of the helper times out at 30 seconds on F13
in isolated Firefox with javaScriptEnabled false. See the chore-chart,
cleaning and apartment specs. Please ensure the font readiness promise
is only awaited where supported. The no-script cases must still run.
The regular print fixtures must wait for a loaded Inter face.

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

## CR-7 / D-9 · contextual copy for founder review

The existing bank and nav records verify assignment, tracking completion
and shared shopping. No automatic import, task generation or effort score.
Keep the separate free-tool reassurance, app subscription disclosure, action
and store links. The following JSON is the proposed bridge heading and
explanation keyed by tool ID. Render inside the existing result bridge only.
After approval update the two existing keys and add the other three to
the shared bank before switching their tool.bridge values. Keep the shared
app component and its existing fine print. For a tailored end section use
the same feature scope and avoid repeating the bridge verbatim.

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

Codex is reusing your existing CR-14 helper and fonts unchanged in isolated
test processes. Please flag any change to the committed fixture or shared
print layout before integration. The locked regression, production fonts,
accessibility, manual print, privacy and release requirements still apply.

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

## Review checkpoint

Hold `w06/household-visual-refinement` at
`feac2c22b0ac128b9cf4b7ed018482449f26575b` for founder review.
Read `git show feac2c2:docs/w06-household-refinement.md` for integration
steps, checks and the D-9 preview. All 23 paths pass ownership from
`f0bd32b`. Preserve the related-tool wiring from your branch. The shared
capture and URL requests above remain open. Do not promote the copy
preview or integrate this branch before the review decision.
